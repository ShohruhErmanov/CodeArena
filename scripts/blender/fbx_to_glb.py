"""Convert a third-party FBX original into a self-contained GLB for the external-asset pipeline (headless).

    blender --background --factory-startup --python fbx_to_glb.py -- <in.fbx> <out.glb> [--materials <map.json>]

FBX carries Phong-era materials that Blender's importer turns into guesses (metallic 0.5 everywhere, alpha wired
to textures without a real alpha, empty normal-map nodes, glass at alpha 0). The optional JSON map restates each
named material in PBR terms; every value it sets is listed in that file next to the original, so the repair is
reviewable. Geometry, UVs, texture images and object names are not changed: scale, origin, orientation and
decimation stay with import_external.py. Prints one CODEARENA_CONVERT_REPORT line. Never writes over its input.

Map format: {"<material>": {"base": [r, g, b], "metallic": m, "roughness": r, "alpha": a, "blend": "OPAQUE|BLEND|CLIP",
             "keep_alpha_texture": false, "emission": [r, g, b], "emission_strength": s, "atlas": "<group>"}}
Missing keys keep the imported value; "metallic" defaults to 0 for every material the map does not name either.

"atlas": materials without textures that differ only in colour, metallic and roughness are merged into one material
per group (one draw call instead of one each). Each gets an 8x8-pixel cell of a palette texture (base colour with
alpha, and metallic/roughness), sampled with Closest filtering; its faces' UVs move to the cell centre. A group is
blended when any member is. Normal maps of merged materials are dropped (the map lists which ones).
"""
import math
import json
import sys
from pathlib import Path

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 2:
    raise SystemExit("usage: fbx_to_glb.py -- <in.fbx> <out.glb> [--materials map.json]")
src, out = Path(argv[0]).resolve(), Path(argv[1]).resolve()
if not bpy.app.background:
    raise SystemExit("Use an isolated Blender background process.")
if out.exists() or src == out or out.suffix.lower() != ".glb":
    raise SystemExit("Refusing to write over an existing file or the original")
material_map = {}
if "--materials" in argv:
    material_map = json.loads(Path(argv[argv.index("--materials") + 1]).read_text(encoding="utf-8"))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(src))

missing = [img.name for img in bpy.data.images if img.source == "FILE" and not img.has_data and img.size[0] == 0]
repaired = {}
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        continue
    spec = material_map.get(mat.name, {})
    changes = {}

    # Normal-map nodes without an image only add noise to the export.
    for n in list(nodes):
        if n.type == "NORMAL_MAP" and not n.inputs["Color"].is_linked:
            nodes.remove(n)
            changes["empty_normal_map"] = "removed"

    alpha = bsdf.inputs["Alpha"]
    if alpha.is_linked and not spec.get("keep_alpha_texture", False):
        links.remove(alpha.links[0])
        alpha.default_value = 1.0
        changes["alpha_texture"] = "unlinked"

    def put(name, value):
        socket = bsdf.inputs[name]
        if socket.is_linked:
            return
        socket.default_value = value
        changes[name] = value

    put("Metallic", float(spec.get("metallic", 0.0)))
    if "roughness" in spec:
        put("Roughness", float(spec["roughness"]))
    if "base" in spec:
        put("Base Color", (*spec["base"], 1.0))
    if "alpha" in spec:
        put("Alpha", float(spec["alpha"]))
    if "emission" in spec:
        put("Emission Color", (*spec["emission"], 1.0))
        put("Emission Strength", float(spec.get("emission_strength", 1.0)))

    blend = spec.get("blend")
    if blend is None:
        transparent = bsdf.inputs["Alpha"].is_linked or bsdf.inputs["Alpha"].default_value < 0.999
        blend = "BLEND" if transparent else "OPAQUE"
    # glTF export reads the material's blend settings (Blender 4.2+: surface render method).
    if hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "DITHERED" if blend in {"CLIP", "OPAQUE"} else "BLENDED"
    if hasattr(mat, "blend_method"):
        try:
            mat.blend_method = {"OPAQUE": "OPAQUE", "BLEND": "BLEND", "CLIP": "CLIP"}[blend]
        except TypeError:
            pass
    if blend == "CLIP" and bsdf.inputs["Alpha"].is_linked:
        # The glTF exporter writes alphaMode MASK (cutoff 0.5) for alpha that passes through a Round node.
        source = bsdf.inputs["Alpha"].links[0].from_socket
        links.remove(bsdf.inputs["Alpha"].links[0])
        cut = nodes.new("ShaderNodeMath")
        cut.operation = "ROUND"
        links.new(source, cut.inputs[0])
        links.new(cut.outputs[0], bsdf.inputs["Alpha"])
    changes["blend"] = blend
    repaired[mat.name] = changes

unknown = sorted(set(material_map) - {m.name for m in bpy.data.materials})
if unknown:
    raise SystemExit("Material map names materials the model does not have: " + ", ".join(unknown))


def socket_value(bsdf, name):
    value = bsdf.inputs[name].default_value
    return list(value) if hasattr(value, "__len__") else value


atlas_groups = {}
for name, spec in material_map.items():
    if isinstance(spec, dict) and spec.get("atlas"):
        atlas_groups.setdefault(spec["atlas"], []).append(name)

CELL = 8
merged = {}


def to_srgb(c):
    """Base Color sockets hold linear values; the palette image is sRGB like any colour texture."""
    c = min(max(c, 0.0), 1.0)
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

for group, names in sorted(atlas_groups.items()):
    members = [bpy.data.materials[n] for n in sorted(names)]
    side = max(1, math.ceil(math.sqrt(len(members))))
    size = side * CELL
    color = bpy.data.images.new(f"{group}_palette", size, size, alpha=True)
    mr = bpy.data.images.new(f"{group}_palette_mr", size, size, alpha=False)
    mr.colorspace_settings.name = "Non-Color"
    color_px = [0.0] * (size * size * 4)
    mr_px = [0.0] * (size * size * 4)
    cells = {}
    blended = False
    for k, mat in enumerate(members):
        bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        for socket in ("Base Color", "Metallic", "Roughness", "Alpha"):
            if bsdf.inputs[socket].is_linked:
                raise SystemExit(f"{mat.name}: textured materials cannot join the {group} atlas")
        base = socket_value(bsdf, "Base Color")
        alpha = socket_value(bsdf, "Alpha")
        blended = blended or alpha < 0.999
        cx, cy = k % side, k // side
        for y in range(cy * CELL, (cy + 1) * CELL):
            for x in range(cx * CELL, (cx + 1) * CELL):
                i = (y * size + x) * 4
                color_px[i:i + 4] = [to_srgb(base[0]), to_srgb(base[1]), to_srgb(base[2]), alpha]
                mr_px[i:i + 4] = [0.0, socket_value(bsdf, "Roughness"), socket_value(bsdf, "Metallic"), 1.0]
        cells[mat.name] = ((cx + 0.5) / side, (cy + 0.5) / side)
    color.pixels = color_px
    mr.pixels = mr_px
    color.pack()
    mr.pack()

    target = bpy.data.materials.new(f"{group}_atlas")
    target.use_nodes = True
    target.use_backface_culling = False
    nodes, links = target.node_tree.nodes, target.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    tex = nodes.new("ShaderNodeTexImage")
    tex.image, tex.interpolation = color, "Closest"
    tex_mr = nodes.new("ShaderNodeTexImage")
    tex_mr.image, tex_mr.interpolation = mr, "Closest"
    split = nodes.new("ShaderNodeSeparateColor")
    links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(tex_mr.outputs["Color"], split.inputs["Color"])
    links.new(split.outputs["Green"], bsdf.inputs["Roughness"])
    links.new(split.outputs["Blue"], bsdf.inputs["Metallic"])
    if blended:
        links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        if hasattr(target, "surface_render_method"):
            target.surface_render_method = "BLENDED"

    # Move every face of a member to its cell and onto the merged material.
    done = set()
    for obj in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        slots = {i: s.material.name for i, s in enumerate(obj.material_slots) if s.material and s.material.name in cells}
        if not slots:
            continue
        mesh = obj.data
        if mesh.name not in done:
            uv = mesh.uv_layers.active or mesh.uv_layers.new(name="UVMap")
            for poly in mesh.polygons:
                if poly.material_index in slots:
                    u, v = cells[slots[poly.material_index]]
                    for li in poly.loop_indices:
                        uv.data[li].uv = (u, v)
            done.add(mesh.name)
        for i in slots:
            obj.material_slots[i].material = target
    merged[group] = {"material": target.name, "members": sorted(cells), "blended": blended, "palette": [size, size]}

out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_image_format="AUTO",
                          export_cameras=False, export_lights=False, export_animations=False,
                          export_texcoords=True, export_normals=True)

meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
used = {s.material.name for o in meshes for s in o.material_slots if s.material}
print("CODEARENA_CONVERT_REPORT " + json.dumps({"glb": out.name, "bytes": out.stat().st_size, "meshes": len(meshes),
                                                 "materials_before": len(repaired), "materials_after": len(used),
                                                 "atlas": merged, "missing_images": missing, "repaired": repaired}))
