"""
CodeArena Tech District buildings.

Run headless (see scripts/blender/run-blender.mjs):
    blender --background --factory-startup --python tech_district.py -- <out.glb> [<out.blend>]

Layout (ids, footprints, heights, signs) comes from
src/features/world/config/tech-district.layout.json, the same file the app uses for
collision and interaction, so geometry and gameplay cannot drift apart.

Conventions: metres; each building is one object named Tech_<id> whose origin sits at
its footprint centre on the ground; signs face +Z in three.js (-Y in Blender); shared
CA_* materials (same names and values as the Developer Tower) so the GPU programs are reused.
"""

import bmesh
import bpy
import json
import math
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit("usage: blender --background --python tech_district.py -- <out.glb> [<out.blend>]")
OUT_GLB = os.path.abspath(argv[0])
OUT_BLEND = os.path.abspath(argv[1]) if len(argv) > 1 else None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LAYOUT_PATH = os.path.join(ROOT, "src", "features", "world", "config", "tech-district.layout.json")
with open(LAYOUT_PATH, encoding="utf-8") as handle:
    LAYOUT = json.load(handle)

bpy.ops.wm.read_factory_settings(use_empty=True)
collection = bpy.context.scene.collection


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgba(hex_color):
    h = hex_color.lstrip("#")
    return tuple(srgb_to_linear(int(h[i : i + 2], 16) / 255.0) for i in (0, 2, 4)) + (1.0,)


def make_material(name, base, metallic, roughness, emission=None, strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = rgba(base)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        bsdf.inputs["Emission Color"].default_value = rgba(emission)
        bsdf.inputs["Emission Strength"].default_value = strength
    return mat


MAT = {
    "glass": make_material("CA_Glass", "#1c4580", 0.45, 0.08),
    "metal": make_material("CA_Metal", "#2a3140", 1.0, 0.32),
    "metal_dark": make_material("CA_MetalDark", "#161b26", 0.9, 0.5),
    "accent_blue": make_material("CA_AccentBlue", "#3d8bff", 0.0, 0.4, "#3d8bff", 4.0),
    "accent_violet": make_material("CA_AccentViolet", "#8b5cf6", 0.0, 0.4, "#8b5cf6", 3.5),
    "signage": make_material("CA_Signage", "#cfe0ff", 0.0, 0.5, "#cfe0ff", 3.0),
}


class Builder:
    """Collects parts in building-local coordinates (origin = footprint centre, Blender axes)."""

    def __init__(self, name):
        self.name = name
        self.parts = []

    def box(self, size, centre, mat, bevel=0.0):
        sx, sy, sz = size
        cx, cy, cz = centre
        mesh = bpy.data.meshes.new(f"{self.name}_part")
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts[:])
        bmesh.ops.translate(bm, verts=bm.verts[:], vec=(cx, cy, cz))
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, affect="EDGES")
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(mesh.name, mesh)
        collection.objects.link(obj)
        obj.data.materials.append(MAT[mat])
        self.parts.append(obj)
        return obj

    def sign(self, text, size, location, rotation_z=0.0, mat="signage"):
        curve = bpy.data.curves.new(f"{self.name}_sign", type="FONT")
        curve.body = text
        curve.size = size
        curve.extrude = 0.04
        curve.align_x = "CENTER"
        curve.align_y = "CENTER"
        curve.space_character = 1.1
        obj = bpy.data.objects.new(curve.name, curve)
        collection.objects.link(obj)
        obj.location = location
        obj.rotation_euler = (math.radians(90), 0.0, rotation_z)
        obj.data.materials.append(MAT[mat])
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.convert(target="MESH")
        self.parts.append(bpy.context.active_object)

    def finish(self, world_x, world_z):
        bpy.ops.object.select_all(action="DESELECT")
        for obj in self.parts:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = self.parts[0]
        bpy.ops.object.join()
        obj = bpy.context.active_object
        obj.name = self.name
        obj.data.name = self.name
        face_mats = [obj.material_slots[p.material_index].material for p in obj.data.polygons]
        unique = []
        for m in face_mats:
            if m not in unique:
                unique.append(m)
        obj.data.materials.clear()
        for m in unique:
            obj.data.materials.append(m)
        for poly, m in zip(obj.data.polygons, face_mats):
            poly.material_index = unique.index(m)
            poly.use_smooth = False
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.remove_doubles(threshold=0.0005)
        bpy.ops.object.mode_set(mode="OBJECT")
        # three.js (x, z) → Blender (x, -z): place the building at its world footprint centre.
        obj.location = (world_x, -world_z, 0.0)
        obj["codearena_building"] = self.name.removeprefix("Tech_")
        return obj


def stepped(b, w, d, h, sign):
    """Innovation Hub: three glass tiers with metal floor plates and blue light fins."""
    b.box((w, d, 0.6), (0, 0, 0.3), "metal_dark", bevel=0.1)
    tiers = [(w - 1.0, d - 1.0, 0.6, 7.0), (w * 0.78, d * 0.8, 7.0, 15.0), (w * 0.56, d * 0.62, 15.0, h - 1.5)]
    for tw, td, z0, z1 in tiers:
        b.box((tw, td, z1 - z0), (0, 0, (z0 + z1) / 2), "glass")
        b.box((tw + 0.5, td + 0.5, 0.4), (0, 0, z1 - 0.2), "metal", bevel=0.05)
        z = z0 + 3.0
        while z < z1 - 1.0:
            b.box((tw + 0.2, td + 0.2, 0.18), (0, 0, z), "metal")
            z += 3.0
        for sx in (-1, 1):  # light fins on the front face
            b.box((0.18, 0.25, z1 - z0 - 1.0), (sx * tw * 0.3, -td / 2 - 0.1, (z0 + z1) / 2), "accent_blue")
    top_w, top_d = tiers[-1][0], tiers[-1][1]
    b.box((top_w + 0.6, top_d + 0.6, 0.5), (0, 0, h - 1.3), "accent_violet")
    b.box((top_w * 0.7, top_d * 0.7, 1.0), (0, 0, h - 0.5), "metal", bevel=0.08)
    b.box((w * 0.5, 0.25, 3.2), (0, -(d - 1.0) / 2 - 0.13, 2.2), "metal_dark")  # entrance canopy
    b.sign(sign, 0.9, (0, -(d - 1.0) / 2 - 0.3, 4.6))


def datacenter(b, w, d, h, sign):
    """Cloud Data Center: solid metal mass, louvre bands, blue status lines, rooftop chillers."""
    b.box((w, d, h), (0, 0, h / 2), "metal_dark", bevel=0.15)
    z = 2.0
    while z < h - 1.0:
        b.box((w + 0.3, d + 0.3, 0.35), (0, 0, z), "metal")
        b.box((w + 0.32, 0.08, 0.08), (0, -(d + 0.3) / 2, z + 0.45), "accent_blue")
        z += 2.4
    for i in range(3):
        for j in range(2):
            b.box((3.2, 3.2, 1.6), (-w / 2 + 3.0 + i * 5.0, -d / 4 + j * (d / 2), h + 0.8), "metal", bevel=0.1)
    b.box((w * 0.6, 0.3, 3.0), (0, -d / 2 - 0.15, 1.5), "glass")  # entrance
    b.sign(sign, 0.85, (0, -d / 2 - 0.35, 3.6))


def lab(b, w, d, h, sign):
    """Open Source Lab: glass cube in an exposed steel frame, violet crown."""
    b.box((w, d, 0.5), (0, 0, 0.25), "metal_dark")
    b.box((w - 1.6, d - 1.6, h - 1.0), (0, 0, (h - 1.0) / 2 + 0.5), "glass")
    for sx in (-1, 0, 1):
        for sy in (-1, 1):
            b.box((0.5, 0.5, h), (sx * (w / 2 - 0.4), sy * (d / 2 - 0.4), h / 2), "metal")
    for sy in (-1, 0, 1):
        for sx in (-1, 1):
            if sy == 0:
                b.box((0.5, 0.5, h), (sx * (w / 2 - 0.4), 0, h / 2), "metal")
    for z in (h / 3, 2 * h / 3):
        b.box((w, d, 0.3), (0, 0, z), "metal")
    b.box((w + 0.2, d + 0.2, 0.6), (0, 0, h - 0.3), "accent_violet")
    b.box((w * 0.4, 0.3, 2.8), (0, -d / 2 + 0.6, 1.9), "metal_dark")
    b.sign(sign, 0.85, (0, -d / 2 - 0.05, h / 3 + 0.9))


STYLES = {"stepped": stepped, "datacenter": datacenter, "lab": lab}
objects = []
for spec in LAYOUT["buildings"]:
    builder = Builder(f"Tech_{spec['id']}")
    w, d = spec["size"]
    STYLES[spec["style"]](builder, w, d, spec["height"], spec["sign"])
    objects.append(builder.finish(spec["center"][0], spec["center"][1]))

root = bpy.data.objects.new("CodeArena_Tech_District", None)
collection.objects.link(root)
for obj in objects:
    obj.parent = root

os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_texcoords=False,
    export_normals=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_extras=True,
    export_animations=False,
)
if OUT_BLEND:
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, compress=True)

depsgraph = bpy.context.evaluated_depsgraph_get()
report = {"glb": OUT_GLB, "glb_bytes": os.path.getsize(OUT_GLB), "blend": OUT_BLEND, "buildings": []}
for obj in objects:
    mesh = obj.evaluated_get(depsgraph).to_mesh()
    mesh.calc_loop_triangles()
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    report["buildings"].append({
        "name": obj.name,
        "triangles": len(mesh.loop_triangles),
        "materials": [m.name for m in obj.data.materials],
        "local_bounds": [[round(min(xs), 2), round(max(xs), 2)], [round(min(ys), 2), round(max(ys), 2)], [round(min(zs), 2), round(max(zs), 2)]],
    })
print("CODEARENA_EXPORT_REPORT " + json.dumps(report))
