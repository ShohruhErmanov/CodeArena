"""Prepare a third-party car for driving (headless): separate parts with real pivots, normalise, export.

    blender --background --factory-startup --python prepare_vehicle.py -- <in.glb> <out.glb> --rig <rig.json>
            [--blend <out.blend>] [--preview <out.png>]

The rig file names the parts and where to find them. Coordinates are metres in the normalised car frame used by
import_external.py: X across (the driver's side is +X), front toward -Y, Z up, origin at the bottom centre.
That frame is three.js x = X, y = Z, z = -Y, so the car faces +Z there.

    {
      "height": 1.477,             # scale the whole car so it is this tall
      "yaw": 0,                    # degrees about Z before measuring, to make the front face -Y
      "decimate": {"body": 0.35},  # optional per part: share of triangles kept (collapse; never below 0.35 for the body)
      "parts": {
        "wheel_fl": {"objects": ["Mesh98", ...]},                         # whole objects
        "steering": {"islands": {"objects": ["malibu:Mesh4"], "center": [0.38, -0.63, 0.89], "radius": 0.2,
                                 "max_size": 0.42, "exclude_behind": -0.66}},  # loose parts inside a sphere
        "wheel_fr": {"region": {"cylinder_x": {"center": [-0.78, -1.44, 0.35], "radius": 0.33, "x": [-1.0, -0.55]}}},
        "door": {"region": {"prism_x": {"outline_yz": [[y, z], ...], "x": [0.5, 1.1]}}, "hinge": [x, y, z]}
      },
      "probes": {"seat": [x, y], "floor": [x, y]},  # report the first surface below z = 1.0 at these points
      "wheel_liners": {"radius": 0.37, "depth": 0.22}  # optional: dark arch liners behind wheels cut from a shell
    }

Parts become separate nodes named Body, Wheel_FL, Wheel_FR, Wheel_RL, Wheel_RR, Door_Driver, Steering_Wheel.
Wheels pivot at their bounding-box centre; the door at its hinge; the steering wheel at its hub, with its spin axis
fitted to the rim. Everything else is joined into Body. Materials, UVs and textures are kept. Prints one
CODEARENA_EXPORT_REPORT line (same fields as import_external.py plus "parts" and "probes"). Never writes over its input.
"""
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 2 or "--rig" not in argv:
    raise SystemExit("usage: prepare_vehicle.py -- <in.glb> <out.glb> --rig <rig.json> [--blend b] [--preview p]")
src, out = Path(argv[0]).resolve(), Path(argv[1]).resolve()
if not bpy.app.background:
    raise SystemExit("Use an isolated Blender background process.")
if out.exists() or src == out:
    raise SystemExit("Refusing to write over the downloaded original")
rig = json.loads(Path(argv[argv.index("--rig") + 1]).read_text(encoding="utf-8"))

NODE_NAMES = {"wheel_fl": "Wheel_FL", "wheel_fr": "Wheel_FR", "wheel_rl": "Wheel_RL", "wheel_rr": "Wheel_RR",
              "door": "Door_Driver", "steering": "Steering_Wheel"}


def option(name):
    return Path(argv[argv.index(name) + 1]).resolve() if name in argv else None


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
scene = bpy.context.scene
for o in list(scene.objects):
    if o.type in {"CAMERA", "LIGHT"}:
        bpy.data.objects.remove(o, do_unlink=True)


def meshes():
    return [o for o in scene.objects if o.type == "MESH"]


def triangles(objs):
    total = 0
    for o in objs:
        o.data.calc_loop_triangles()
        total += len(o.data.loop_triangles)
    return total


def bounds(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    return (Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)]))


before = {"triangles": triangles(meshes()), "objects": len(scene.objects), "meshes": len(meshes()),
          "materials": len({m for o in meshes() for m in o.data.materials if m})}

# 1. Bake parents and transforms into the meshes; make every mesh single-user so parts can be edited alone.
bpy.ops.object.select_all(action="DESELECT")
for o in meshes():
    o.select_set(True)
    if o.data.users > 1:
        o.data = o.data.copy()
bpy.context.view_layer.objects.active = meshes()[0]
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(scene.objects):
    if o.type == "EMPTY":
        bpy.data.objects.remove(o, do_unlink=True)

# 2. Normalise: yaw, scale to height, origin at the bottom centre (same frame as import_external.py).
yaw = math.radians(float(rig.get("yaw", 0)))
for o in meshes():
    if yaw:
        o.data.transform(Matrix.Rotation(yaw, 4, "Z"))
lo, hi = bounds(meshes())
scale = float(rig["height"]) / (hi.z - lo.z)
shift = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
for o in meshes():
    o.data.transform(Matrix.Scale(scale, 4) @ Matrix.Translation(-shift))
    o.data.update()


# 3. Collect each part.
def separate(obj, face_test):
    """Moves the faces of obj that pass face_test(centre, island_bounds) into a new object; returns it or None."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    picked = [f for f in bm.faces if face_test(f)]
    if not picked:
        bm.free()
        return None
    for f in bm.faces:
        f.select_set(False)
    for f in picked:
        f.select_set(True)
    bm.to_mesh(obj.data)
    bm.free()
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.separate(type="SELECTED")
    bpy.ops.object.mode_set(mode="OBJECT")
    new = [o for o in bpy.context.selected_objects if o is not obj]
    return new[0] if new else None


def islands_of(obj):
    """Loose parts of obj (faces joined by shared vertex positions, so UV seams do not split a part), with bounds."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    parent = list(range(len(bm.faces)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    first = {}
    for f in bm.faces:
        for v in f.verts:
            key = (round(v.co.x, 5), round(v.co.y, 5), round(v.co.z, 5))
            other = first.setdefault(key, f.index)
            a, b = find(other), find(f.index)
            if a != b:
                parent[a] = b
    groups = {}
    for f in bm.faces:
        groups.setdefault(find(f.index), []).append(f.index)
    result = []
    for comp in groups.values():
        pts = [v.co.copy() for i in comp for v in bm.faces[i].verts]
        lo_ = Vector([min(p[k] for p in pts) for k in range(3)])
        hi_ = Vector([max(p[k] for p in pts) for k in range(3)])
        result.append((set(comp), lo_, hi_))
    bm.free()
    return result


def by_name(names):
    found = []
    for name in names:
        obj = bpy.data.objects.get(name)
        if obj is None or obj.type != "MESH":
            raise SystemExit(f"rig: no mesh named {name!r}")
        found.append(obj)
    return found


parts = {}
for key, spec in rig["parts"].items():
    if key not in NODE_NAMES:
        raise SystemExit(f"rig: unknown part {key!r}")
    pieces = []
    if "objects" in spec:
        pieces += by_name(spec["objects"])
    if "islands" in spec:
        s = spec["islands"]
        centre, radius, max_size = Vector(s["center"]), float(s["radius"]), float(s["max_size"])
        behind = s.get("exclude_behind")
        for obj in by_name(s["objects"]):
            chosen = set()
            for faces, lo_, hi_ in islands_of(obj):
                mid = (lo_ + hi_) / 2
                if (mid - centre).length <= radius and max(hi_ - lo_) <= max_size and (behind is None or mid.y > behind):
                    chosen |= faces
            if chosen:
                piece = separate(obj, lambda f, chosen=chosen: f.index in chosen)
                if piece:
                    pieces.append(piece)
    if "region" in spec:
        r = spec["region"]
        sources = by_name(r["objects"]) if "objects" in r else [o for o in meshes() if o.name not in {p.name for p in pieces}]
        if "cylinder_x" in r:
            c = r["cylinder_x"]
            cy, cz = c["center"][1], c["center"][2]
            rad, (x0, x1) = float(c["radius"]), c["x"]
            test = lambda f, cy=cy, cz=cz, rad=rad, x0=x0, x1=x1: (  # noqa: E731
                x0 <= f.calc_center_median().x <= x1
                and (f.calc_center_median().y - cy) ** 2 + (f.calc_center_median().z - cz) ** 2 <= rad * rad)
        elif "prism_x" in r:
            pr = r["prism_x"]
            poly, (x0, x1) = [tuple(p) for p in pr["outline_yz"]], pr["x"]

            def inside(y, z, poly=poly):
                hit = False
                for (ay, az), (by, bz) in zip(poly, poly[1:] + poly[:1]):
                    if (az > z) != (bz > z) and y < ay + (z - az) * (by - ay) / (bz - az):
                        hit = not hit
                return hit

            test = lambda f, x0=x0, x1=x1, inside=inside: (  # noqa: E731
                x0 <= f.calc_center_median().x <= x1 and inside(f.calc_center_median().y, f.calc_center_median().z))
        elif "box" in r:
            b0, b1 = Vector(r["box"]["min"]), Vector(r["box"]["max"])
            test = lambda f, b0=b0, b1=b1: all(b0[k] <= f.calc_center_median()[k] <= b1[k] for k in range(3))  # noqa: E731
        else:
            raise SystemExit(f"rig: {key} region needs cylinder_x, prism_x or box")
        for obj in sources:
            if obj.name.startswith(tuple(NODE_NAMES.values())):
                continue
            piece = separate(obj, test)
            if piece:
                pieces.append(piece)
    if not pieces:
        raise SystemExit(f"rig: part {key!r} matched nothing")
    bpy.ops.object.select_all(action="DESELECT")
    for p in pieces:
        p.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    if len(pieces) > 1:
        bpy.ops.object.join()
    part = bpy.context.view_layer.objects.active
    part.name = NODE_NAMES[key]
    parts[key] = part

# 3b. A wheel cut out of a single-shell model leaves the arch open to the other side. A dark liner (a tube with
#     its inboard end closed) sits behind each wheel so a turned wheel shows a wheel well, not the sky.
liners = rig.get("wheel_liners")
if liners:
    liner_material = bpy.data.materials.new("wheel_liner")
    liner_material.use_nodes = True
    bsdf = next(n for n in liner_material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (0.012, 0.012, 0.014, 1)
    bsdf.inputs["Roughness"].default_value = 0.9
    for key in [k for k in parts if k.startswith("wheel")]:
        lo_, hi_ = bounds([parts[key]])
        centre = (lo_ + hi_) / 2
        side = 1 if centre.x > 0 else -1
        inner = (lo_.x if side > 0 else hi_.x)
        depth = float(liners.get("depth", 0.22))
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=float(liners.get("radius", 0.37)), depth=depth,
                                            end_fill_type="NGON", location=(inner - side * depth / 2 + side * 0.02, centre.y, max(centre.z, float(liners.get("radius", 0.37)) + 0.002)),
                                            rotation=(0, math.radians(90), 0))
        liner = bpy.context.view_layer.objects.active
        liner.data.materials.append(liner_material)
        bm = bmesh.new()
        bm.from_mesh(liner.data)
        world = liner.matrix_world
        outboard = [f for f in bm.faces if len(f.verts) > 4 and (world @ f.calc_center_median()).x * side > inner * side - 0.03]
        bmesh.ops.delete(bm, geom=outboard, context="FACES")
        bm.to_mesh(liner.data)
        bm.free()
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        liner.name = f"Liner_{key}"

# 4. Everything else is the body.
rest = [o for o in meshes() if o not in parts.values()]
bpy.ops.object.select_all(action="DESELECT")
for o in rest:
    o.select_set(True)
bpy.context.view_layer.objects.active = rest[0]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
body.name = "Body"


# 5. Pivots.
def set_origin(obj, point):
    obj.data.transform(Matrix.Translation(-point))
    obj.location = point


def rim_points(pts, middle, sectors=48):
    """The outermost point of each sector seen from the driver's seat, without those off the rim's plane: paddles,
    stalks and a deep hub would otherwise tilt the fitted axis ("fit": "rim" in rig.json)."""
    outer = {}
    for p in pts:
        across, up = p.x - middle.x, p.z - middle.z
        key = int((math.atan2(up, across) + math.pi) / (2 * math.pi) * sectors) % sectors
        reach = math.hypot(across, up)
        if key not in outer or reach > outer[key][0]:
            outer[key] = (reach, p)
    ring = [p for _, p in outer.values()]
    # The rim leans only fore and aft, so depth is a straight line of height; its median slope ignores the outliers.
    slopes = sorted((a.y - b.y) / (a.z - b.z) for i, a in enumerate(ring) for b in ring[i + 1:] if abs(a.z - b.z) > 0.08)
    slope = slopes[len(slopes) // 2]
    offsets = sorted(p.y - slope * p.z for p in ring)
    offset = offsets[len(offsets) // 2]
    # Points put back on that plane, spaced evenly: their mean is the rim's centre.
    return [Vector((p.x, slope * p.z + offset, p.z)) for p in ring]


report = {}
for key, part in parts.items():
    lo_, hi_ = bounds([part])
    if key.startswith("wheel"):
        centre = (lo_ + hi_) / 2
        set_origin(part, centre)
        report[key] = {"pivot": list(centre), "radius": round((hi_.z - lo_.z) / 2, 4), "width": round(hi_.x - lo_.x, 4)}
    elif key == "door":
        hinge = Vector(rig["parts"]["door"]["hinge"])
        set_origin(part, hinge)
        report[key] = {"pivot": list(hinge), "min": list(lo_), "max": list(hi_)}
    elif key == "steering":
        pts = [part.matrix_world @ v.co for v in part.data.vertices]
        if rig["parts"]["steering"].get("fit") == "rim":
            pts = rim_points(pts, (lo_ + hi_) / 2)
        centre = sum(pts, Vector()) / len(pts)
        # Spin axis: the direction of least spread of the rim (smallest eigenvector of the covariance).
        cov = [[sum((p[i] - centre[i]) * (p[j] - centre[j]) for p in pts) / len(pts) for j in range(3)] for i in range(3)]
        m = Matrix(cov)
        axis = Vector((0.0, 1.0, 0.0))
        inv = m.inverted_safe()
        for _ in range(50):  # inverse iteration converges to the smallest eigenvector
            axis = (inv @ axis).normalized()
        if axis.y < 0:
            axis = -axis  # toward the driver (+Y, the rear): a positive turn about it is the wheel turned left
        set_origin(part, centre)
        report[key] = {"pivot": list(centre), "axis": list(axis), "diameter": round(max(hi_ - lo_), 4)}
    part.parent = None

# 6. Optional decimation per part (collapse, keeps UVs).
decimated = {}
for key, ratio in rig.get("decimate", {}).items():
    obj = body if key == "body" else parts.get(key)
    if obj is None or ratio >= 1:
        continue
    if key == "body":
        ratio = max(0.35, ratio)
    mod = obj.modifiers.new("Budget", "DECIMATE")
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    decimated[key] = ratio

for obj in [body, *parts.values()]:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.material_slot_remove_unused()

# 7. Probes: the first surface below z = 1.0 at the given (x, y), e.g. the seat cushion and the cabin floor.
probes = {}
if rig.get("probes"):
    graph = bpy.context.evaluated_depsgraph_get()
    trees = [(o, BVHTree.FromObject(o, graph)) for o in [body, *parts.values()]]
    for name, (x, y) in rig["probes"].items():
        best = None
        for o, tree in trees:
            origin = o.matrix_world.inverted() @ Vector((x, y, 1.0))
            hit, _normal, _index, distance = tree.ray_cast(origin, Vector((0, 0, -1)))
            if hit is not None and (best is None or distance < best[1]):
                best = (o.name, distance)
        probes[name] = None if best is None else {"z": round(1.0 - best[1], 4), "hit": best[0]}

out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_apply=True,
                          export_image_format="AUTO", export_cameras=False, export_lights=False,
                          export_animations=False, export_texcoords=True, export_normals=True)


def three(v):
    """Blender (x, y, z) in this frame -> three.js (x, z, -y)."""
    return [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]


lo, hi = bounds([body, *parts.values()])
after = {"triangles": triangles([body, *parts.values()]), "meshes": 1 + len(parts),
         "materials": len({m for o in [body, *parts.values()] for m in o.data.materials if m}),
         "size": {"width": round(hi.x - lo.x, 3), "depth": round(hi.y - lo.y, 3), "height": round(hi.z - lo.z, 3)}}
summary = {}
for key, value in report.items():
    entry = {"node": NODE_NAMES[key], "pivot": three(value["pivot"]), "triangles": triangles([parts[key]])}
    if "radius" in value:
        entry.update(radius=value["radius"], width=value["width"])
    if "axis" in value:
        entry.update(axis=three(value["axis"]), diameter=value["diameter"])
    if "min" in value:
        a, b = three(value["min"]), three(value["max"])
        entry.update(min=[min(a[i], b[i]) for i in range(3)], max=[max(a[i], b[i]) for i in range(3)])
    summary[key] = entry
probe_report = {k: v for k, v in probes.items()}

blend, preview = option("--blend"), option("--preview")
for dest, suffix in ((blend, ".blend"), (preview, ".png")):
    if dest and (dest.parent != out.parent or dest.suffix != suffix or dest.exists()):
        raise SystemExit("Unsafe or existing deliverable")
if blend:
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), copy=True, compress=True)
if preview:
    sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
    import ca_lib as ca
    centre = (lo + hi) / 2
    radius = max((hi - lo).length / 2, 0.01)
    camera = ca.studio(centre, centre + Vector((1.9, -3.2, 1.65)) * radius, 38, (720, 540))
    camera.data.clip_start = radius / 100
    camera.data.clip_end = radius * 10
    scene.eevee.taa_render_samples = 8
    scene.eevee.use_raytracing = False
    scene.render.resolution_percentage = 100
    # Show the rig: door open 60 degrees, front wheels turned.
    door = parts.get("door")
    if door:
        door.rotation_euler.z = math.radians(rig.get("preview_door_degrees", -60))
    ca.render(str(preview))

print("CODEARENA_EXPORT_REPORT " + json.dumps({"glb": out.name, "bytes": out.stat().st_size, "rigged": False,
                                                "decimated": decimated.get("body"), "before": before, "after": after,
                                                "parts": summary, "probes": probe_report}))
