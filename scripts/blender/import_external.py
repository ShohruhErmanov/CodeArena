"""Normalise a downloaded third-party model for CodeArena (headless).

    blender --background --factory-startup --python import_external.py -- <in.glb> <out.glb> [options]

Options:
    --height <m>       scale so the model is this tall (default: keep the author's scale)
    --max-faces <n>    decimate only when the model has more triangles; never below --min-ratio
    --min-ratio <r>    the strongest decimation allowed (default 0.35): quality beats the budget
    --yaw <deg>        turn the model about the vertical axis first, so its front faces -Y (three.js +Z)

What it does, in order: imports the glTF, removes cameras, lights and empty helpers, applies every
transform, joins static meshes into one object (rigged or animated models are left as they are),
removes unused material slots, scales, puts the origin at the bottom centre with the front facing -Y
(three.js +Z, as the author modelled it), optionally decimates, and exports a GLB with its textures.
Prints one CODEARENA_EXPORT_REPORT line with the numbers before and after. Never writes over its input.
"""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 2:
    raise SystemExit("usage: import_external.py -- <in.glb> <out.glb> [--height m] [--max-faces n] [--min-ratio r]")
src, out = Path(argv[0]).resolve(), Path(argv[1]).resolve()
if not bpy.app.background:
    raise SystemExit("Use an isolated Blender background process.")
if out.exists() or src == out:
    raise SystemExit("Refusing to write over the downloaded original")


def option(name, cast, default=None):
    return cast(argv[argv.index(name) + 1]) if name in argv else default


height = option("--height", float)
max_faces = option("--max-faces", int)
min_ratio = option("--min-ratio", float, 0.35)
yaw = option("--yaw", float, 0.0)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
scene = bpy.context.scene


def triangles(objs):
    total = 0
    graph = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        if o.type == "MESH":
            ev = o.evaluated_get(graph)
            mesh = ev.to_mesh()
            mesh.calc_loop_triangles()
            total += len(mesh.loop_triangles)
            ev.to_mesh_clear()
    return total


def images():
    result = []
    for img in bpy.data.images:
        if img.users and img.size[0]:
            result.append({"name": img.name, "width": img.size[0], "height": img.size[1]})
    return result


meshes = lambda: [o for o in scene.objects if o.type == "MESH"]  # noqa: E731
before = {"triangles": triangles(meshes()), "objects": len(scene.objects), "meshes": len(meshes()),
          "materials": len({m for o in meshes() for m in o.data.materials if m}), "images": images()}

# Helpers that do not render.
for o in list(scene.objects):
    if o.type in {"CAMERA", "LIGHT"}:
        bpy.data.objects.remove(o, do_unlink=True)

rigged = any(o.type == "ARMATURE" for o in scene.objects) or any(o.animation_data and o.animation_data.action for o in scene.objects)

if not rigged:
    # Apply parents and transforms, then join: one object, one primitive per material.
    for o in scene.objects:
        o.select_set(o.type == "MESH")
    bpy.context.view_layer.objects.active = meshes()[0] if meshes() else None
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in list(scene.objects):
        if o.type == "EMPTY":
            bpy.data.objects.remove(o, do_unlink=True)
    if len(meshes()) > 1:
        bpy.ops.object.join()
    obj = meshes()[0]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.material_slot_remove_unused()
    if yaw:
        obj.data.transform(__import__("mathutils").Matrix.Rotation(__import__("math").radians(yaw), 4, "Z"))

    box = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    lo = Vector((min(v.x for v in box), min(v.y for v in box), min(v.z for v in box)))
    hi = Vector((max(v.x for v in box), max(v.y for v in box), max(v.z for v in box)))
    size = hi - lo
    if height and size.z > 0:
        obj.scale = (height / size.z,) * 3
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        box = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        lo = Vector((min(v.x for v in box), min(v.y for v in box), min(v.z for v in box)))
        hi = Vector((max(v.x for v in box), max(v.y for v in box), max(v.z for v in box)))
    # Origin at the bottom centre.
    shift = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    obj.data.transform(__import__("mathutils").Matrix.Translation(-shift))
    obj.location = (0, 0, 0)

    faces = triangles([obj])
    decimated = None
    if max_faces and faces > max_faces:
        ratio = max(min_ratio, max_faces / faces)
        mod = obj.modifiers.new("Budget", "DECIMATE")
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
        decimated = round(ratio, 3)

out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_apply=True,
                          export_image_format="AUTO", export_cameras=False, export_lights=False,
                          export_animations=rigged, export_texcoords=True, export_normals=True)

final = meshes()
box = [o.matrix_world @ Vector(c) for o in final for c in o.bound_box]
dims = [round(max(v[i] for v in box) - min(v[i] for v in box), 3) for i in range(3)] if box else [0, 0, 0]
after = {"triangles": triangles(final), "meshes": len(final),
         "materials": len({m for o in final for m in o.data.materials if m}), "images": images(),
         # Blender (x, y, z) -> three.js width, depth, height
         "size": {"width": dims[0], "depth": dims[1], "height": dims[2]}}
def deliverable(flag, suffix):
    value = option(flag, str)
    if value is None:
        return None
    dest = Path(value).resolve()
    if dest.parent != out.parent or dest.suffix != suffix or dest.exists():
        raise SystemExit("Unsafe or existing deliverable")
    return dest


blend = deliverable("--blend", ".blend")
preview = deliverable("--preview", ".png")
if not final or not after["triangles"]:
    raise SystemExit("Empty model")
if blend:
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), copy=True, compress=True)
if preview:
    # Render only the isolated normalized model. Do not persist review lights in its source.
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
    import ca_lib as ca
    lo = Vector(tuple(min(p[i] for p in box) for i in range(3)))
    hi = Vector(tuple(max(p[i] for p in box) for i in range(3)))
    center = (lo + hi) / 2
    radius = max((hi - lo).length / 2, 0.01)
    camera = ca.studio(center, center + Vector((1.9, -3.2, 1.65)) * radius, 38, (720, 540))
    camera.data.clip_start = radius / 100
    camera.data.clip_end = radius * 10
    scene.eevee.taa_render_samples = 8
    scene.eevee.use_raytracing = False
    scene.render.resolution_percentage = 100
    ca.render(preview)

print("CODEARENA_EXPORT_REPORT " + json.dumps({"glb": out.name, "bytes": out.stat().st_size, "rigged": rigged,
                                                "decimated": decimated if not rigged else None,
                                                "before": before, "after": after}))
