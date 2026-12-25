"""Turn an author's full-detail car into the light, clearly named source.glb the vehicle rig works from (headless).

    blender --background --factory-startup --python condense_vehicle.py -- <original.glb|fbx|obj> <source.glb>
            --spec <condense.json> --rig <rig.json> [--blend <out.blend>]

The CC BY cars added on 2026-12-24 have up to 2.1 million triangles, 2,591 objects and 295 materials. This script reads
the untouched original and, following the car's condense.json (reviewable, in git):
  1. moves it into the car frame (lib/car_parts.py) and splits every mesh into its loose parts,
  2. removes exact duplicates (trim variants stacked in one file) and the parts the spec lists as never visible,
  3. sorts each loose part into a node: Body, Door_Driver, Steering_Wheel, Wheel_FL/FR/RL/RR,
  4. restates every material as a named role (paint, glass, seat, tyre…). Untextured roles share one palette texture, so
     a whole car needs only a few draw calls; lamps keep their own materials (lamp_head, lamp_tail, lamp_reverse,
     lamp_turn_l, lamp_turn_r) so the game can light them,
  5. mirrors an existing part where the author modelled one side only (the spec says which and why),
  6. simplifies each piece (collapse) toward the node's triangle budget, spending more on large visible surfaces,
  7. writes the GLB and the rig.json that prepare_vehicle.py uses.

A rule selects loose parts: {"re": regex on "<parent>/<object>|<material>", "box": [[x,y,z],[x,y,z]] around the part's
centre, "max": longest side, "max_tris"/"min_tris", "sym": true (box applies to |x|)}. First match wins.
"charts" name the materials whose texture is a colour chart: their parts get "#rrggbb" added to the material name, per face
("face": a part with two chart colours is sorted as two parts) or by the part's main colour ("part").
Nothing is invented: shapes come from the author's file, except pieces listed under "mirror". Never overwrites.
"""
import json
import math
import re
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import car_parts as cp  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def option(name):
    return Path(argv[argv.index(name) + 1]).resolve() if name in argv else None


if len(argv) < 2 or not option("--spec") or not option("--rig"):
    raise SystemExit("usage: condense_vehicle.py -- <original> <source.glb> --spec <condense.json> --rig <rig.json>")
if not bpy.app.background:
    raise SystemExit("Use an isolated Blender background process.")
src, out = Path(argv[0]).resolve(), Path(argv[1]).resolve()
spec = json.loads(option("--spec").read_text(encoding="utf-8"))
rig_file, blend = option("--rig"), option("--blend")
for target in (out, rig_file, blend):
    if target and (target.exists() or target == src):
        raise SystemExit(f"Refusing to overwrite {target}")

# Role -> sRGB colour, metallic, roughness, alpha. A car's spec may restate any of them ("palette").
PALETTE = {
    "paint": ("#c9ccd0", 0.55, 0.28, 1), "chrome": ("#d3d5d8", 1, 0.14, 1), "rim": ("#94989e", 1, 0.32, 1),
    "gloss": ("#08090a", 0, 0.12, 1), "plastic": ("#17181a", 0, 0.62, 1), "rubber": ("#0d0d0e", 0, 0.85, 1),
    "tyre": ("#141415", 0, 0.88, 1), "under": ("#0b0b0c", 0, 0.92, 1), "brake": ("#3a3c3f", 0.8, 0.6, 1),
    "dash": ("#1d1e21", 0, 0.7, 1), "trim": ("#4a4c50", 0.3, 0.45, 1), "seat": ("#2b2c30", 0, 0.62, 1),
    "seat2": ("#54565b", 0, 0.7, 1), "wheel_grip": ("#121214", 0, 0.5, 1), "carpet": ("#131315", 0, 0.95, 1),
    "liner": ("#a7a49d", 0, 0.92, 1), "screen": ("#05080c", 0, 0.08, 1), "reflector": ("#b9bdc2", 0.9, 0.22, 1),
    "mirror": ("#8f999f", 1, 0.06, 1), "plate": ("#e6e6e1", 0, 0.5, 1), "red": ("#a3060c", 0, 0.25, 1),
    "gold": ("#b98a2c", 0.9, 0.3, 1), "stitch": ("#8d1a1c", 0, 0.7, 1),
    "glass": ("#0b1114", 0, 0.05, 0.38), "glass_clear": ("#dfe7ec", 0, 0.05, 0.16),
    "glass_red": ("#8a0810", 0, 0.06, 0.62),
}
LAMPS = {  # own materials; the colours differ so that later optimisation never merges two of them
    "lamp_head": ("#eef3f7", 0, 0.12), "lamp_tail": ("#7a060a", 0, 0.16), "lamp_reverse": ("#e4e6e8", 0, 0.2),
    "lamp_turn_l": ("#d06a08", 0, 0.18), "lamp_turn_r": ("#cf6909", 0, 0.19),
}
PALETTE.update({k: tuple(v) for k, v in spec.get("palette", {}).items()})
GLASS = {k for k, v in PALETTE.items() if v[3] < 1}
WHEELS = ("Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR")
NODES = ("Body", "Door_Driver", "Steering_Wheel", *WHEELS)


def linear(hex_colour):
    c = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]


def matcher(rule):
    if isinstance(rule, str):
        rule = {"re": rule}
    expr = re.compile(rule.get("re", "."), re.I)
    box = rule.get("box")

    def test(label, lo, hi, tris):
        if not expr.search(label):
            return False
        if tris > rule.get("max_tris", 1e9) or tris < rule.get("min_tris", 0):
            return False
        if "max" in rule and float((hi - lo).max()) > rule["max"]:
            return False
        if box:
            mid = (lo + hi) / 2
            if rule.get("sym"):
                mid = np.array([abs(mid[0]), mid[1], mid[2]])
            return bool(all(box[0][k] <= mid[k] <= box[1][k] for k in range(3)))
        return True

    return test


removes = [matcher(r) for r in spec.get("remove", [])]
wheel_rules = [matcher(r) for r in spec["wheels"]]
door_rules = [matcher(r) for r in spec.get("door", [])]
steering_rules = [matcher(r) for r in spec["steering"]]
role_rules = [(matcher(rule), role) for rule, role in spec["roles"]]
fallback = spec.get("default_role", "plastic")
for _, role in role_rules:
    if role != "keep" and role not in PALETTE and role not in LAMPS and role != "lamp_turn":
        raise SystemExit(f"Unknown role {role!r}")

cp.load(src)
before = {"triangles": 0, "objects": len(bpy.context.scene.objects), "meshes": len(cp.meshes()),
          "materials": len({m for o in cp.meshes() for m in o.data.materials if m})}
cp.normalise(float(spec["height"]), float(spec.get("yaw", 0)))


# ── Cuts: some authors joined front and rear doors, or the door card and the cabin, in one shell. ──
def cut(rule):
    """Splits faces along the planes of a box ("box") so whole faces fall inside it, and marks them for a node."""
    lo, hi = Vector(rule["box"][0]), Vector(rule["box"][1])
    expr = re.compile(rule["re"], re.I)
    for o in cp.meshes():
        if not expr.search(o["path"]) or not o.data.polygons:
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        layer = bm.faces.layers.int.get("node") or bm.faces.layers.int.new("node")
        for axis, value in rule["planes"]:
            k = "xyz".index(axis)
            normal = Vector([1.0 if i == k else 0.0 for i in range(3)])
            near = [f for f in bm.faces if min(v.co[k] for v in f.verts) < value < max(v.co[k] for v in f.verts)
                    and all(max(v.co[i] for v in f.verts) >= lo[i] and min(v.co[i] for v in f.verts) <= hi[i] for i in range(3))]
            geom = list({e for f in near for e in f.edges} | {v for f in near for v in f.verts}) + near
            if geom:
                bmesh.ops.bisect_plane(bm, geom=geom, plane_co=normal * value, plane_no=normal, dist=1e-5)
        for f in bm.faces:
            middle = f.calc_center_median()
            if all(lo[i] - 1e-4 <= middle[i] <= hi[i] + 1e-4 for i in range(3)):
                f[layer] = NODES.index(rule["node"]) + 1
        bm.to_mesh(o.data)
        bm.free()


for rule in spec.get("cuts", []):
    cut(rule)

# ── Colour charts ──
def colour_image(socket):
    """The image behind a colour socket, also through the mix nodes the importer adds."""
    for link in socket.links:
        if link.from_node.type == "TEX_IMAGE":
            return link.from_node.image
        for upstream in link.from_node.inputs:
            found = colour_image(upstream) if upstream.type == "RGBA" else None
            if found:
                return found
    return None


def base_image(material):
    bsdf = next((n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if material and material.use_nodes else None
    return colour_image(bsdf.inputs["Base Color"]) if bsdf else None


charts = [(re.compile(expr, re.I), mode) for expr, mode in spec.get("charts", {}).items()]
chart_pixels = {}


def chart_colours(mesh, mats):
    """Per face 0xRRGGBB (steps of 8) read from the chart at the face's middle, or -1; and whether each face splits its part."""
    colour = np.full(len(mesh.polygons), -1, np.int64)
    splits = np.zeros(len(mesh.polygons), bool)
    layer = mesh.uv_layers.active
    if not layer:
        return colour, splits
    uv = np.empty(len(mesh.loops) * 2, np.float32)
    layer.data.foreach_get("uv", uv)
    start, total = np.empty(len(mesh.polygons), np.int64), np.empty(len(mesh.polygons), np.int64)
    mesh.polygons.foreach_get("loop_start", start)
    mesh.polygons.foreach_get("loop_total", total)
    middle = np.add.reduceat(uv.reshape(-1, 2), start) / total[:, None]
    for slot, material in enumerate(mesh.materials):
        mode = next((m for expr, m in charts if material and expr.search(material.name)), None)
        image = base_image(material) if mode else None
        if image is None:
            continue
        if image.name not in chart_pixels:
            px = np.empty(image.size[0] * image.size[1] * image.channels, np.float32)
            image.pixels.foreach_get(px)
            chart_pixels[image.name] = px.reshape(image.size[1], image.size[0], -1)[..., :3]
        px = chart_pixels[image.name]
        here = mats == slot
        x, y = (((middle[here, k] % 1) * size).astype(np.int64).clip(0, size - 1) for k, size in ((0, px.shape[1]), (1, px.shape[0])))
        rgb = (px[y, x] * 255).round().astype(np.int64) // 8 * 8
        colour[here] = rgb[:, 0] * 65536 + rgb[:, 1] * 256 + rgb[:, 2]
        splits[here] = mode == "face"
    return colour, splits


# ── Sort loose parts ──
# "regions" give the faces inside a box another role, for authors who made a whole cabin in one material.
regions = [(re.compile(r["re"], re.I), np.array(r["box"], np.float32), r["role"]) for r in spec.get("regions", [])]
keep_materials, pieces, seen = {}, [], set()
dropped = {"duplicates": 0, "listed": 0}
for o in cp.meshes():
    mesh = o.data
    if not mesh.polygons:
        continue
    table = cp.face_table(mesh)
    before["triangles"] += int(table["tris"].sum())
    slots = [m.name if m else "" for m in mesh.materials] or [""]
    mats = np.empty(len(mesh.polygons), np.int64)
    mesh.polygons.foreach_get("material_index", mats)
    marked = np.zeros(len(mesh.polygons), np.int64)
    if "node" in mesh.attributes:
        mesh.attributes["node"].data.foreach_get("value", marked)
    # A part cut out by a box, or painted with two materials, is sorted as separate parts.
    zone = np.zeros(len(mesh.polygons), np.int64)
    for i, (expr, box, _role) in enumerate(regions):
        if expr.search(o["path"]):
            hit = ((table["centre"] >= box[0]) & (table["centre"] <= box[1])).all(1)
            zone[hit & (zone == 0)] = i + 1
    table["part"] = ((table["part"] * 512 + mats) * 16 + marked) * 32 + zone
    chart = None
    if charts:
        chart, splits = chart_colours(mesh, mats)
        areas = np.empty(len(mesh.polygons), np.float32)
        mesh.polygons.foreach_get("area", areas)
        table["part"] = np.unique(np.stack([table["part"], np.where(splits, chart, -1)]), axis=1, return_inverse=True)[1].reshape(-1)
    groups = {}
    for faces, lo, hi, tris in cp.islands(table):
        label = o["path"] + "|" + slots[min(mats[faces[0]], len(slots) - 1)]
        if chart is not None and chart[faces[0]] >= 0:
            shades, where = np.unique(chart[faces], return_inverse=True)
            label += f"#{shades[np.bincount(where.reshape(-1), areas[faces]).argmax()]:06x}"
        key = (tris, *np.round(np.concatenate([lo, hi]), 3).tolist())
        if any(t(label, lo, hi, tris) for t in removes):
            dropped["listed"] += tris
            continue
        if tris > 11 and key in seen:
            dropped["duplicates"] += tris
            continue
        seen.add(key)
        mid = (lo + hi) / 2
        node = "Body"
        if marked[faces[0]]:
            node = NODES[marked[faces[0]] - 1]
        elif any(t(label, lo, hi, tris) for t in steering_rules):
            node = "Steering_Wheel"
        elif any(t(label, lo, hi, tris) for t in wheel_rules):
            node = "Wheel_" + ("F" if mid[1] < 0 else "R") + ("L" if mid[0] > 0 else "R")
        elif any(t(label, lo, hi, tris) for t in door_rules):
            node = "Door_Driver"
        role = next((r for t, r in role_rules if t(label, lo, hi, tris)), fallback)
        if zone[faces[0]]:
            role = regions[zone[faces[0]] - 1][2]
        if role == "lamp_turn":
            role = "lamp_turn_l" if mid[0] > 0 else "lamp_turn_r"
        if role == "keep":
            role = "keep:" + slots[mats[faces[0]]]
            keep_materials[role] = mesh.materials[int(mats[faces[0]])]
        groups.setdefault((node, role), []).append(faces)
    for (node, role), faces in groups.items():
        pieces.append((o, node, role, np.concatenate(faces)))


def extract(o, faces):
    """A new object with only these faces (positions and the active UV map), welded and consistently wound."""
    mesh = o.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    wanted = set(faces.tolist())
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in wanted], context="FACES")
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0002)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.0001)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    new = bpy.data.meshes.new(o.name)
    bm.to_mesh(new)
    bm.free()
    for layer in [u.name for u in new.uv_layers if not u.active_render]:
        new.uv_layers.remove(new.uv_layers[layer])
    if new.uv_layers:
        new.uv_layers[0].name = "UVMap"
    else:
        new.uv_layers.new(name="UVMap")
    for name in [a.name for a in new.attributes if a.name in {"node", "custom_normal"} or a.name.startswith("Col")]:
        new.attributes.remove(new.attributes[name])
    new.materials.clear()
    return new


built = []  # [object, node, role, source label]
for o, node, role, faces in pieces:
    mesh = extract(o, faces)
    if not mesh.polygons:
        continue
    obj = bpy.data.objects.new(f"{node}__{role}", mesh)
    built.append([obj, node, role, o["path"]])

# ── Mirrored pieces: a side the author did not model, or did not separate ──
mirrored = []
for rule in spec.get("mirror", []):
    expr = re.compile(rule["re"], re.I)
    copies = []
    for obj, node, role, label in list(built):
        if not expr.search(label):
            continue
        mesh = obj.data.copy()
        if rule.get("skip_box"):  # lettering would read backwards in the copy
            a, b = (Vector(p) for p in rule["skip_box"])
            bm = bmesh.new()
            bm.from_mesh(mesh)
            text = [f for f in bm.faces if all(a[i] <= f.calc_center_median()[i] <= b[i] for i in range(3))]
            bmesh.ops.delete(bm, geom=text, context="FACES")
            bm.to_mesh(mesh)
            bm.free()
        mesh.transform(Matrix.Scale(-1, 4, Vector((1, 0, 0))))
        mesh.flip_normals()
        copies.append([bpy.data.objects.new(obj.name, mesh), rule["node"], role, "mirror:" + label])
    if not copies:
        raise SystemExit(f"mirror rule matched nothing: {rule['re']}")
    if rule.get("replaces"):
        # The same shape already exists on the other side, fused with the body: take it away where the copy goes.
        merged = bmesh.new()
        for c in copies:
            merged.from_mesh(c[0].data)
        tree = BVHTree.FromBMesh(merged, epsilon=0.0)
        gap = float(rule.get("tolerance", 0.012))
        clean = re.compile(rule["replaces"], re.I)
        removed = 0
        for entry in built:
            if not clean.search(entry[3]) or entry[1] != "Body":
                continue
            bm = bmesh.new()
            bm.from_mesh(entry[0].data)
            gone = [f for f in bm.faces if f.calc_center_median().x > 0.5
                    and tree.find_nearest(f.calc_center_median(), gap)[0] is not None
                    and all(tree.find_nearest(v.co, gap)[0] is not None for v in f.verts)]
            removed += len(gone)
            if gone:
                bmesh.ops.delete(bm, geom=gone, context="FACES")
                bm.to_mesh(entry[0].data)
            bm.free()
        merged.free()
        mirrored.append({"re": rule["re"], "node": rule["node"], "replaced_faces": removed})
    else:
        mirrored.append({"re": rule["re"], "node": rule["node"]})
    built += copies
built = [b for b in built if len(b[0].data.polygons)]

for o in cp.meshes():
    bpy.data.objects.remove(o, do_unlink=True)

# Small pieces of one node and role are simplified together; thousands of tiny objects would each cost a scene update.
grouped, small = [], {}
for entry in built:
    if len(entry[0].data.polygons) < 1500:
        small.setdefault((entry[1], entry[2]), []).append(entry[0])
    else:
        grouped.append(entry)
for (node, role), objs in small.items():
    bm = bmesh.new()
    for o in objs:
        bm.from_mesh(o.data)
    together = bpy.data.meshes.new(f"{node}__{role}")
    bm.to_mesh(together)
    bm.free()
    grouped.append([bpy.data.objects.new(together.name, together), node, role, "small parts"])
built = grouped


# ── Triangle budgets ──
def tri_count(mesh):
    total = np.empty(len(mesh.polygons), np.int64)
    mesh.polygons.foreach_get("loop_total", total)
    return int((total - 2).sum())


def area(mesh):
    a = np.empty(len(mesh.polygons), np.float32)
    mesh.polygons.foreach_get("area", a)
    return float(a.sum())


WEIGHT = {"paint": 1.6, "glass": 0.8, "under": 0.25, "carpet": 0.4, "liner": 0.5, "brake": 0.5, "tyre": 1.0, **spec.get("weights", {})}
budgets = {"Body": 78_000, "Door_Driver": 9_000, "Steering_Wheel": 2_600, "Wheel": 3_600, **spec.get("budgets", {})}
simplified = {}
for node in NODES:
    members = [b for b in built if b[1] == node]
    if not members:
        raise SystemExit(f"No geometry was sorted into {node}")
    budget = budgets["Wheel" if node.startswith("Wheel") else node]
    have = [tri_count(b[0].data) for b in members]
    wish = [WEIGHT.get(b[2], 1.0) * max(area(b[0].data), 1e-5) ** 0.55 * t ** 0.35 for b, t in zip(members, have)]
    low, high = 0.0, 1e9
    for _ in range(80):
        k = (low + high) / 2
        total = sum(min(t, max(24, k * w)) for t, w in zip(have, wish))
        low, high = (k, high) if total < budget else (low, k)
    for (obj, _n, _r, _l), t, w in zip(members, have, wish):
        goal = min(t, max(24, low * w))
        if goal < t * 0.97:
            mod = obj.modifiers.new("Budget", "DECIMATE")
            mod.ratio = goal / t
            mod.use_collapse_triangulate = True
            # Only the piece being simplified is in the scene, so the cost does not grow with the number of pieces.
            bpy.context.scene.collection.objects.link(obj)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=mod.name)
            bpy.context.scene.collection.objects.unlink(obj)
    simplified[node] = [sum(have), sum(tri_count(b[0].data) for b in members)]


# ── Materials ──
def principled(name, colour=None, metallic=0.0, roughness=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = False
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if colour:
        bsdf.inputs["Base Color"].default_value = (*linear(colour), 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return m, bsdf


CELL = 8


def palette(name, roles):
    """One material whose small texture holds a flat cell per role; faces point at their role's cell."""
    side = max(1, math.ceil(math.sqrt(len(roles))))
    size = side * CELL
    rgba = np.zeros((size, size, 4), np.float32)
    mr = np.zeros((size, size, 4), np.float32)
    mr[..., 3] = 1
    cells = {}
    for i, role in enumerate(roles):
        hex_colour, metallic, roughness, alpha = PALETTE[role]
        cx, cy = i % side, i // side
        block = (slice(cy * CELL, (cy + 1) * CELL), slice(cx * CELL, (cx + 1) * CELL))
        rgba[block] = [*(int(hex_colour[k:k + 2], 16) / 255 for k in (1, 3, 5)), alpha]
        mr[block] = [0, roughness, metallic, 1]
        cells[role] = ((cx + 0.5) / side, (cy + 0.5) / side)
    m, bsdf = principled(name)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    images = []
    for suffix, px, space in (("", rgba, "sRGB"), ("_mr", mr, "Non-Color")):
        image = bpy.data.images.new(name + suffix, size, size, alpha=suffix == "")
        image.colorspace_settings.name = space
        image.pixels = px.ravel().tolist()
        image.pack()
        node = nodes.new("ShaderNodeTexImage")
        node.image, node.interpolation = image, "Closest"
        images.append(node)
    split = nodes.new("ShaderNodeSeparateColor")
    links.new(images[0].outputs["Color"], bsdf.inputs["Base Color"])
    links.new(images[1].outputs["Color"], split.inputs["Color"])
    links.new(split.outputs["Green"], bsdf.inputs["Roughness"])
    links.new(split.outputs["Blue"], bsdf.inputs["Metallic"])
    if any(PALETTE[r][3] < 1 for r in roles):
        links.new(images[0].outputs["Alpha"], bsdf.inputs["Alpha"])
        m.surface_render_method = "BLENDED"
    return m, cells


used = sorted({b[2] for b in built})
opaque = [r for r in used if r in PALETTE and r not in GLASS]
clear = [r for r in used if r in GLASS]
materials, cells = {}, {}
for name, roles in (("body_palette", opaque), ("glass_palette", clear)):
    if roles:
        material, where = palette(name, roles)
        for r in roles:
            materials[r], cells[r] = material, where[r]
for r in used:
    if r in LAMPS:
        materials[r] = principled(r, *LAMPS[r])[0]
    elif r.startswith("keep:"):
        original = keep_materials[r]
        image = base_image(original)
        if image is None:
            raise SystemExit(f"{original.name} has no colour texture to keep")
        found = next((m for m in materials.values() if m.get("image") == image.name), None)
        if found is None:  # one material per texture: the author split some textures over several materials
            roughness = spec.get("keep_roughness", {}).get(image.name, 0.6)
            found, bsdf = principled("tex_" + re.sub(r"\W+", "_", image.name.rsplit(".", 1)[0]), None, 0.0, roughness)
            found["image"] = image.name
            node = found.node_tree.nodes.new("ShaderNodeTexImage")
            node.image = image
            found.node_tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
        materials[r] = found

for obj, node, role, _ in built:
    mesh = obj.data
    mesh.materials.append(materials[role])
    if role in cells:
        mesh.uv_layers[0].data.foreach_set("uv", np.tile(np.array(cells[role], np.float32), len(mesh.loops)))
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(float(spec.get("smooth_angle", 38))))

# ── Join per node, centre on the ground, export ──
for obj, *_ in built:
    bpy.context.scene.collection.objects.link(obj)
finished = []
for node in NODES:
    members = [b[0] for b in built if b[1] == node]
    bpy.ops.object.select_all(action="DESELECT")
    for m in members:
        m.select_set(True)
    bpy.context.view_layer.objects.active = members[0]
    if len(members) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = node
    finished.append(obj)
lo = np.min([cp.coords(o.data).min(0) for o in finished], 0)
hi = np.max([cp.coords(o.data).max(0) for o in finished], 0)
shift = Vector((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
for o in finished:
    o.data.transform(Matrix.Translation(shift))

for image in list(bpy.data.images):
    if image.source == "FILE" and not image.packed_file and image.has_data:
        image.pack()
bpy.ops.outliner.orphans_purge(do_recursive=True)
out.parent.mkdir(parents=True, exist_ok=True)
if blend:
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), copy=True, compress=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_image_format="AUTO",
                          export_cameras=False, export_lights=False, export_animations=False,
                          export_texcoords=True, export_normals=True)

moved = lambda p: [round(p[k] + shift[k], 4) for k in range(len(p))]  # noqa: E731
keys = {"Wheel_FL": "wheel_fl", "Wheel_FR": "wheel_fr", "Wheel_RL": "wheel_rl", "Wheel_RR": "wheel_rr",
        "Door_Driver": "door", "Steering_Wheel": "steering"}
rig = {"$comment": "Written by scripts/blender/condense_vehicle.py from condense.json; metres in the car frame (driver +X, front -Y, Z up).",
       "height": round(float(hi[2] - lo[2]), 4), "yaw": 0,
       "parts": {k: {"objects": [n]} for n, k in keys.items()}, "probes": {k: moved(v) for k, v in spec["probes"].items()}}
rig["parts"]["door"]["hinge"] = moved(spec["hinge"])
if spec.get("steering_fit"):
    rig["parts"]["steering"]["fit"] = spec["steering_fit"]
rig_file.write_text(json.dumps(rig, indent=2) + "\n", encoding="utf-8")
after = {n: v[1] for n, v in simplified.items()}
print("CODEARENA_CONDENSE_REPORT " + json.dumps({
    "source": src.name, "bytes": out.stat().st_size, "before": before, "triangles": sum(after.values()), "nodes": after,
    "removed": dropped, "mirrored": mirrored, "roles": used, "materials": len({m.name for m in materials.values()}),
    "size": [round(float(v), 3) for v in hi - lo]}))
