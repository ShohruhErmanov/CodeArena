"""
CodeArena_Developer_Tower — procedural prototype asset.

Run headless (see scripts/blender/run-blender.mjs):
    blender --background --factory-startup --python developer_tower.py -- <out.glb> [<out.blend>]

Conventions
- Units: metres. Origin: centre of the footprint at ground level (z = 0 in Blender, y = 0 in glTF).
- One object, one mesh, one primitive per material (6 materials -> 6 draw calls in three.js).
- No textures: colour comes from shared PBR materials + emissive accents, so the GLB stays small.
- Colours mirror src/three/materials/palette.ts.
"""

import bmesh
import bpy
import json
import math
import os
import sys

# ---------------------------------------------------------------- arguments
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit("usage: blender --background --python developer_tower.py -- <out.glb> [<out.blend>]")
OUT_GLB = os.path.abspath(argv[0])
OUT_BLEND = os.path.abspath(argv[1]) if len(argv) > 1 else None

# ---------------------------------------------------------------- dimensions (metres)
PODIUM = 19.0          # podium cap footprint
PLINTH = 20.0
LOBBY = 17.0
SHAFT_BASE = 11.0      # shaft width at the podium
SHAFT_TAPER = 0.82     # top width / base width
Z_PODIUM_TOP = 6.0
Z_SHAFT_TOP = 50.0
SPIRE_TOP = 63.0


def shaft_width(z: float) -> float:
    t = (z - Z_PODIUM_TOP) / (Z_SHAFT_TOP - Z_PODIUM_TOP)
    return SHAFT_BASE * (1.0 + (SHAFT_TAPER - 1.0) * max(0.0, min(1.0, t)))


# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
collection = scene.collection


# ---------------------------------------------------------------- materials
def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgba(hex_color: str):
    h = hex_color.lstrip("#")
    return tuple(srgb_to_linear(int(h[i : i + 2], 16) / 255.0) for i in (0, 2, 4)) + (1.0,)


def make_material(name, base, metallic, roughness, emission=None, strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(base)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        bsdf.inputs["Emission Color"].default_value = hex_rgba(emission)
        bsdf.inputs["Emission Strength"].default_value = strength
    return mat


MATERIALS = {
    "glass": make_material("CA_Glass", "#1c4580", 0.45, 0.08),
    "metal": make_material("CA_Metal", "#2a3140", 1.0, 0.32),
    "metal_dark": make_material("CA_MetalDark", "#161b26", 0.9, 0.5),
    "accent_blue": make_material("CA_AccentBlue", "#3d8bff", 0.0, 0.4, "#3d8bff", 4.0),
    "accent_violet": make_material("CA_AccentViolet", "#8b5cf6", 0.0, 0.4, "#8b5cf6", 3.5),
    "signage": make_material("CA_Signage", "#cfe0ff", 0.0, 0.5, "#cfe0ff", 3.0),
}

parts = []  # every generated object; joined at the end


# ---------------------------------------------------------------- geometry helpers
def frustum(name, z0, z1, bottom, top, material, c0=(0.0, 0.0), c1=None):
    """Box whose bottom/top rectangles can differ in size and centre (tapers, sloped strips)."""
    c1 = c1 if c1 is not None else c0
    (bw, bd), (tw, td) = bottom, top
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    lower = [bm.verts.new((c0[0] + sx * bw / 2, c0[1] + sy * bd / 2, z0)) for sx, sy in corners]
    upper = [bm.verts.new((c1[0] + sx * tw / 2, c1[1] + sy * td / 2, z1)) for sx, sy in corners]
    bm.faces.new(list(reversed(lower)))
    bm.faces.new(upper)
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((lower[i], lower[j], upper[j], upper[i]))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.data.materials.append(MATERIALS[material])
    parts.append(obj)
    return obj


def box(name, size, z0, z1, material, centre=(0.0, 0.0), bevel=0.0):
    obj = frustum(name, z0, z1, size, size, material, centre)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    return obj


def cylinder(name, radius, z0, z1, material, vertices=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=z1 - z0, location=(0, 0, (z0 + z1) / 2))
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(MATERIALS[material])
    parts.append(obj)
    return obj


def sign(name, text, size, location, rotation_z, material="signage", depth=0.04):
    curve = bpy.data.curves.new(name, type="FONT")
    curve.body = text
    curve.size = size
    curve.extrude = depth
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.space_character = 1.12
    obj = bpy.data.objects.new(name, curve)
    collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = (math.radians(90), 0.0, rotation_z)
    obj.data.materials.append(MATERIALS[material])
    # Convert to a mesh now so the join below works on meshes only.
    bpy.context.view_layer.objects.active = obj
    for other in bpy.context.selected_objects:
        other.select_set(False)
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    parts.append(bpy.context.active_object)
    return obj


# ---------------------------------------------------------------- podium
box("Plinth", (PLINTH, PLINTH), 0.0, 0.6, "metal_dark", bevel=0.15)
box("Lobby_Glass", (LOBBY, LOBBY), 0.6, 4.6, "glass")
for i, offset in enumerate((-6.0, -2.0, 2.0, 6.0)):  # lobby mullions on every face
    for axis in range(4):
        angle = axis * math.pi / 2
        x, y = offset, -LOBBY / 2 - 0.05
        cx, cy = x * math.cos(angle) - y * math.sin(angle), x * math.sin(angle) + y * math.cos(angle)
        size = (0.25, 0.25)
        box(f"Lobby_Mullion_{axis}_{i}", size, 0.6, 4.6, "metal", centre=(cx, cy))
box("Podium_Cap", (PODIUM, PODIUM), 4.6, Z_PODIUM_TOP, "metal", bevel=0.2)
box("Podium_Light", (PODIUM + 0.1, PODIUM + 0.1), 4.45, 4.6, "accent_blue")

# ---------------------------------------------------------------- shaft
w0, w1 = shaft_width(Z_PODIUM_TOP), shaft_width(Z_SHAFT_TOP)
frustum("Shaft_Glass", Z_PODIUM_TOP, Z_SHAFT_TOP, (w0, w0), (w1, w1), "glass")

# Corner fins follow the taper.
for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
    frustum(
        f"Fin_{sx}_{sy}",
        Z_PODIUM_TOP,
        Z_SHAFT_TOP + 0.6,
        (0.8, 0.8),
        (0.7, 0.7),
        "metal",
        c0=(sx * w0 / 2, sy * w0 / 2),
        c1=(sx * w1 / 2, sy * w1 / 2),
    )

# Floor bands every 4 m.
z = 10.0
while z < Z_SHAFT_TOP - 1.0:
    wa, wb = shaft_width(z) + 0.35, shaft_width(z + 0.35) + 0.35
    frustum(f"Floor_Band_{int(z)}", z, z + 0.35, (wa, wa), (wb, wb), "metal")
    z += 4.0

# Vertical mullions and one light strip per face.
for axis in range(4):
    angle = axis * math.pi / 2
    cos_a, sin_a = math.cos(angle), math.sin(angle)

    def on_face(u, z_level, out=0.04):
        w = shaft_width(z_level)
        x, y = u * w, -(w / 2 + out)
        return (x * cos_a - y * sin_a, x * sin_a + y * cos_a)

    for k, u in enumerate((-0.3, -0.15, 0.15, 0.3)):
        size = (0.18, 0.18)
        frustum(f"Mullion_{axis}_{k}", Z_PODIUM_TOP, Z_SHAFT_TOP, size, size, "metal",
                c0=on_face(u, Z_PODIUM_TOP), c1=on_face(u, Z_SHAFT_TOP))
    strip = (0.3, 0.12) if axis % 2 == 0 else (0.12, 0.3)
    frustum(f"Light_Strip_{axis}", 8.0, 48.0, strip, strip, "accent_blue",
            c0=on_face(0.0, 8.0, 0.08), c1=on_face(0.0, 48.0, 0.08))

# ---------------------------------------------------------------- crown & spire
box("Crown_Setback", (w1 + 0.4, w1 + 0.4), Z_SHAFT_TOP, Z_SHAFT_TOP + 1.2, "metal", bevel=0.1)
box("Crown_Body", (8.0, 8.0), Z_SHAFT_TOP + 1.2, 54.0, "metal")
box("Crown_Ring", (8.3, 8.3), 52.2, 52.8, "accent_violet")
box("Crown_Glass", (7.0, 7.0), 54.0, 57.0, "glass")
box("Crown_Roof", (7.6, 7.6), 57.0, 57.5, "metal", bevel=0.08)
cylinder("Spire", 0.22, 57.5, SPIRE_TOP - 0.6, "metal", vertices=10)
cylinder("Spire_Tip", 0.32, SPIRE_TOP - 0.6, SPIRE_TOP, "accent_blue", vertices=10)

# ---------------------------------------------------------------- branding
for axis, rot in enumerate((0.0, math.pi)):
    y = -(PODIUM / 2 + 0.06) if axis == 0 else (PODIUM / 2 + 0.06)
    sign(f"Sign_Podium_{axis}", "CODEARENA", 0.95, (0.0, y, 5.3), rot)
for axis in range(4):
    angle = axis * math.pi / 2
    d = 3.5 + 0.06
    x, y = d * math.sin(angle), -d * math.cos(angle)  # face normal rotated from -Y by `angle`
    sign(f"Sign_Crown_{axis}", "CA", 2.0, (x, y, 55.5), angle)

# ---------------------------------------------------------------- finalise
bpy.ops.object.select_all(action="DESELECT")
for obj in parts:
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)

for obj in parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
tower = bpy.context.active_object
tower.name = "CodeArena_Developer_Tower"
tower.data.name = "CodeArena_Developer_Tower"

# Merge coincident vertices created by joined parts, recalc normals, flat shading.
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=0.0005)
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")
for poly in tower.data.polygons:
    poly.use_smooth = False

# Collapse duplicate material slots (each part appended its own slot). Record each
# face's material *object* first: materials.clear() resets every material_index to 0.
face_materials = [tower.material_slots[poly.material_index].material for poly in tower.data.polygons]
unique = []
for mat in face_materials:
    if mat not in unique:
        unique.append(mat)
tower.data.materials.clear()
for mat in unique:
    tower.data.materials.append(mat)
for poly, mat in zip(tower.data.polygons, face_materials):
    poly.material_index = unique.index(mat)
assert len(unique) == len(MATERIALS), f"expected {len(MATERIALS)} materials in use, got {len(unique)}"

# Origin at the base centre, transforms applied.
bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
tower["codearena_asset"] = "developer-tower"
tower["codearena_version"] = 1

# ---------------------------------------------------------------- export
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    use_selection=False,
    export_apply=True,
    export_yup=True,
    export_texcoords=False,
    export_normals=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_extras=True,
)

if OUT_BLEND:
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, compress=True)

depsgraph = bpy.context.evaluated_depsgraph_get()
evaluated = tower.evaluated_get(depsgraph).to_mesh()
evaluated.calc_loop_triangles()
xs = [v.co.x for v in evaluated.vertices]
ys = [v.co.y for v in evaluated.vertices]
zs = [v.co.z for v in evaluated.vertices]
report = {
    "object": tower.name,
    "glb": OUT_GLB,
    "glb_bytes": os.path.getsize(OUT_GLB),
    "blend": OUT_BLEND,
    "vertices": len(evaluated.vertices),
    "triangles": len(evaluated.loop_triangles),
    "materials": [m.name for m in tower.data.materials],
    "bounds_m": {
        "x": [round(min(xs), 3), round(max(xs), 3)],
        "y": [round(min(ys), 3), round(max(ys), 3)],
        "z": [round(min(zs), 3), round(max(zs), 3)],
    },
}
print("CODEARENA_EXPORT_REPORT " + json.dumps(report))
