"""
CodeArena developer avatar — original stylised character, rigged and animated.

Run headless (see scripts/blender/run-blender.mjs):
    blender --background --factory-startup --python developer_avatar.py -- <out.glb> [<out.blend>]
Optional: set CODEARENA_PREVIEW_DIR to render a workbench contact sheet of every clip.

Conventions
- Metres, origin between the feet at ground level, character faces -Y in Blender (+Z in glTF/three.js).
- One skinned mesh. Every body part is rigidly bound (weight 1.0) to one bone, so poses never
  tear geometry and the result is predictable without hand-painted weights.
- 7 materials named CA_Avatar_* so the app can recolour outfits at runtime.
- 5 actions exported as glTF animations: Idle, Walk, Run (in-place loops), Jump, Land (one-shot).

Bone axes (all bones vertical, roll 0): for a bone pointing down (legs, arms) a positive X
rotation swings its tip backwards (+Y); for a bone pointing up (spine, neck, head) a positive X
rotation tilts its tip forwards (-Y).
"""

import bmesh
import bpy
import json
import math
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit("usage: blender --background --python developer_avatar.py -- <out.glb> [<out.blend>]")
OUT_GLB = os.path.abspath(argv[0])
OUT_BLEND = os.path.abspath(argv[1]) if len(argv) > 1 else None
PREVIEW_DIR = os.environ.get("CODEARENA_PREVIEW_DIR")
FPS = 30

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
collection = scene.collection


# ---------------------------------------------------------------- materials
def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgba(hex_color):
    h = hex_color.lstrip("#")
    return tuple(srgb_to_linear(int(h[i : i + 2], 16) / 255.0) for i in (0, 2, 4)) + (1.0,)


def material(name, base, metallic=0.0, roughness=0.7, emission=None, strength=0.0):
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
    "skin": material("CA_Avatar_Skin", "#d9a07a", roughness=0.6),
    "hair": material("CA_Avatar_Hair", "#2b211c", roughness=0.8),
    "hoodie": material("CA_Avatar_Hoodie", "#26365c", roughness=0.85),
    "pants": material("CA_Avatar_Pants", "#1b2130", roughness=0.8),
    "shoes": material("CA_Avatar_Shoes", "#e8ecf4", roughness=0.5),
    "gear": material("CA_Avatar_Gear", "#141923", metallic=0.6, roughness=0.4),
    "accent": material("CA_Avatar_Accent", "#3d8bff", roughness=0.4, emission="#3d8bff", strength=2.5),
}

parts = []


def finish(obj, mat_key, bone):
    obj.data.materials.append(MAT[mat_key])
    group = obj.vertex_groups.new(name=bone)
    group.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
    parts.append(obj)
    return obj


def box(name, size, centre, mat_key, bone, bevel=0.0, taper_top=None):
    """Axis-aligned box (optionally tapered at the top), optionally bevelled."""
    sx, sy, sz = size
    cx, cy, cz = centre
    tx, ty = taper_top if taper_top else (sx, sy)
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    low = [bm.verts.new((cx + a * sx / 2, cy + b * sy / 2, cz - sz / 2)) for a, b in corners]
    high = [bm.verts.new((cx + a * tx / 2, cy + b * ty / 2, cz + sz / 2)) for a, b in corners]
    bm.faces.new(list(reversed(low)))
    bm.faces.new(high)
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((low[i], low[j], high[j], high[i]))
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES", profile=0.5)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return finish(obj, mat_key, bone)


def cylinder(name, radius, z0, z1, x, y, mat_key, bone, segments=10, radius_top=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        segments=segments,
        radius1=radius,
        radius2=radius_top if radius_top is not None else radius,
        depth=z1 - z0,
    )
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=(x, y, (z0 + z1) / 2))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return finish(obj, mat_key, bone)


def sphere(name, radius, centre, scale, mat_key, bone, cut_below=None, segments=14, rings=9):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts[:])
    bmesh.ops.translate(bm, verts=bm.verts[:], vec=centre)
    if cut_below is not None:
        doomed = [v for v in bm.verts if v.co.z < cut_below]
        bmesh.ops.delete(bm, geom=doomed, context="VERTS")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return finish(obj, mat_key, bone)


# ---------------------------------------------------------------- body (faces -Y)
for side, sx in (("L", 1), ("R", -1)):
    x = 0.1 * sx
    # legs
    box(f"Shoe_{side}", (0.12, 0.27, 0.09), (x, -0.035, 0.045), "shoes", f"shin.{side}", bevel=0.02)
    box(f"Sole_{side}", (0.125, 0.275, 0.018), (x, -0.035, 0.009), "accent", f"shin.{side}")
    cylinder(f"Shin_{side}", 0.062, 0.08, 0.5, x, 0.0, "pants", f"shin.{side}", radius_top=0.072)
    cylinder(f"Thigh_{side}", 0.075, 0.48, 0.93, x, 0.0, "pants", f"thigh.{side}", radius_top=0.088)
    # arms
    ax = 0.27 * sx
    cylinder(f"UpperArm_{side}", 0.058, 1.15, 1.43, ax, 0.0, "hoodie", f"upper_arm.{side}", radius_top=0.064)
    cylinder(f"LowerArm_{side}", 0.052, 0.93, 1.17, ax, 0.0, "hoodie", f"lower_arm.{side}", radius_top=0.056)
    box(f"Cuff_{side}", (0.11, 0.11, 0.03), (ax, 0.0, 0.94), "accent", f"lower_arm.{side}")
    sphere(f"Hand_{side}", 0.047, (ax, -0.005, 0.885), (1.0, 0.85, 1.15), "skin", f"lower_arm.{side}", segments=10, rings=7)

# torso
box("Pelvis", (0.34, 0.2, 0.17), (0.0, 0.0, 0.94), "pants", "hips", bevel=0.03)
box("Belly", (0.37, 0.22, 0.24), (0.0, 0.0, 1.1), "hoodie", "spine", bevel=0.035, taper_top=(0.4, 0.23))
box("Chest", (0.4, 0.23, 0.25), (0.0, 0.0, 1.335), "hoodie", "chest", bevel=0.045, taper_top=(0.46, 0.24))
box("Pocket", (0.24, 0.02, 0.1), (0.0, -0.115, 1.06), "hoodie", "spine", bevel=0.01)
box("Badge", (0.07, 0.015, 0.05), (0.1, -0.122, 1.37), "accent", "chest")
box("Hood", (0.3, 0.1, 0.09), (0.0, 0.1, 1.46), "hoodie", "chest", bevel=0.03)
box("Drawstring_L", (0.012, 0.012, 0.12), (0.045, -0.123, 1.36), "shoes", "chest")
box("Drawstring_R", (0.012, 0.012, 0.12), (-0.045, -0.123, 1.36), "shoes", "chest")
box("Backpack", (0.3, 0.12, 0.32), (0.0, 0.17, 1.27), "gear", "chest", bevel=0.03)
box("Backpack_Strip", (0.305, 0.125, 0.025), (0.0, 0.17, 1.33), "accent", "chest")

# neck & head
cylinder("Neck", 0.05, 1.46, 1.56, 0.0, 0.0, "skin", "neck", segments=8)
sphere("Head", 0.115, (0.0, 0.0, 1.655), (1.0, 1.02, 1.12), "skin", "head")
sphere("Hair", 0.123, (0.0, 0.012, 1.68), (1.02, 1.05, 1.0), "hair", "head", cut_below=1.655)
box("Fringe", (0.2, 0.05, 0.05), (0.0, -0.09, 1.75), "hair", "head", bevel=0.015)
for side, sx in (("L", 1), ("R", -1)):
    box(f"Lens_{side}", (0.07, 0.012, 0.045), (0.047 * sx, -0.122, 1.655), "gear", "head", bevel=0.006)
    sphere(f"Ear_{side}", 0.025, (0.117 * sx, 0.0, 1.65), (0.5, 1.0, 1.3), "skin", "head", segments=8, rings=6)
box("Bridge", (0.03, 0.01, 0.008), (0.0, -0.124, 1.665), "gear", "head")

# ---------------------------------------------------------------- armature
arm_data = bpy.data.armatures.new("CodeArena_Developer_Rig")
rig = bpy.data.objects.new("CodeArena_Developer_Rig", arm_data)
collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")

BONES = {
    # name: (head, tail, parent)
    "hips": ((0, 0, 0.93), (0, 0, 1.02), None),
    "spine": ((0, 0, 1.02), (0, 0, 1.22), "hips"),
    "chest": ((0, 0, 1.22), (0, 0, 1.46), "spine"),
    "neck": ((0, 0, 1.46), (0, 0, 1.56), "chest"),
    "head": ((0, 0, 1.56), (0, 0, 1.8), "neck"),
}
for side, sx in (("L", 1), ("R", -1)):
    BONES[f"thigh.{side}"] = ((0.1 * sx, 0, 0.93), (0.1 * sx, 0, 0.49), "hips")
    BONES[f"shin.{side}"] = ((0.1 * sx, 0, 0.49), (0.1 * sx, 0, 0.07), f"thigh.{side}")
    BONES[f"upper_arm.{side}"] = ((0.27 * sx, 0, 1.43), (0.27 * sx, 0, 1.16), "chest")
    BONES[f"lower_arm.{side}"] = ((0.27 * sx, 0, 1.16), (0.27 * sx, 0, 0.88), f"upper_arm.{side}")

for name, (head, tail, _parent) in BONES.items():
    bone = arm_data.edit_bones.new(name)
    bone.head, bone.tail, bone.roll = head, tail, 0.0
for name, (_h, _t, parent) in BONES.items():
    if parent:
        arm_data.edit_bones[name].parent = arm_data.edit_bones[parent]
        arm_data.edit_bones[name].use_connect = False
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------------------------------------------------------- join + skin
bpy.ops.object.select_all(action="DESELECT")
for obj in parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
body = bpy.context.active_object
body.name = "CodeArena_Developer_Avatar"
body.data.name = "CodeArena_Developer_Avatar"

# Collapse duplicate material slots: record each face's material first (clear() resets indices).
face_mats = [body.material_slots[p.material_index].material for p in body.data.polygons]
unique = []
for m in face_mats:
    if m not in unique:
        unique.append(m)
body.data.materials.clear()
for m in unique:
    body.data.materials.append(m)
for poly, m in zip(body.data.polygons, face_mats):
    poly.material_index = unique.index(m)
assert len(unique) == len(MAT), f"expected {len(MAT)} materials, got {len(unique)}"
for poly in body.data.polygons:
    poly.use_smooth = True

body.parent = rig
modifier = body.modifiers.new("Armature", "ARMATURE")
modifier.object = rig

# ---------------------------------------------------------------- animation
rig.animation_data_create()
for pb in rig.pose.bones:
    pb.rotation_mode = "XYZ"

D = math.radians


def pose_frame(frame, rotations, hips_z=0.0):
    """Key every bone at `frame` so each clip fully defines the pose (no leaking between clips)."""
    for pb in rig.pose.bones:
        rx, ry, rz = rotations.get(pb.name, (0.0, 0.0, 0.0))
        pb.rotation_euler = (D(rx), D(ry), D(rz))
        pb.keyframe_insert("rotation_euler", frame=frame, group=pb.name)
    hips = rig.pose.bones["hips"]
    hips.location = (0.0, 0.0, 0.0)
    # Bone-local Y points along the hips bone (world up), so local Y moves the body vertically.
    hips.location[1] = hips_z
    hips.keyframe_insert("location", frame=frame, group="hips")


def make_action(name, keys):
    action = bpy.data.actions.new(name)
    rig.animation_data.action = action
    for frame, rotations, hips_z in keys:
        pose_frame(frame, rotations, hips_z)
    track = rig.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, int(keys[0][0]), action)
    track.mute = True
    rig.animation_data.action = None
    return action


def arm_pose(swing_l, swing_r, elbow=12, spread=6):
    # Arms hang slightly away from the body (local Z rotation spreads them sideways).
    return {
        "upper_arm.L": (swing_l, 0, -spread),
        "upper_arm.R": (swing_r, 0, spread),
        "lower_arm.L": (-elbow, 0, 0),
        "lower_arm.R": (-elbow, 0, 0),
    }


def gait(phase, thigh, knee, arm, elbow, lean, bob):
    """One gait pose. phase 0 = left leg forward. Negative thigh X swings a leg forward."""
    s = math.sin(phase)
    c = math.cos(phase)
    pose = {
        "thigh.L": (-thigh * s, 0, 0),
        "thigh.R": (thigh * s, 0, 0),
        # Knee bends most while the leg swings through (passing position).
        "shin.L": (knee * max(0.0, -c) + 6, 0, 0),
        "shin.R": (knee * max(0.0, c) + 6, 0, 0),
        "spine": (lean * 0.5, 0, 0),
        "chest": (lean * 0.5, s * 4, 0),
        "head": (-lean * 0.6, 0, 0),
    }
    pose.update(arm_pose(arm * s, -arm * s, elbow))
    return pose, -abs(c) * bob


# Idle: 2 s breathing loop.
idle = []
for i, f in enumerate((1, 16, 31, 46, 61)):
    t = i / 4 * math.tau
    breath = math.sin(t)
    p = {"spine": (1.5 * breath, 0, 0), "chest": (1.0 + 1.2 * breath, 0, 0), "head": (-1.5 * breath, 2 * math.sin(t / 2), 0)}
    p.update(arm_pose(2 * breath, 2 * breath, 10 + 2 * breath))
    idle.append((f, p, 0.004 * breath))
make_action("Idle", idle)

# Walk: 1.0 s loop (30 frames), 8 samples.
walk = []
for i in range(9):
    pose, bob = gait(i / 8 * math.tau, thigh=24, knee=34, arm=20, elbow=14, lean=4, bob=0.035)
    walk.append((1 + i * 30 / 8, pose, bob))
make_action("Walk", walk)

# Run: 0.6 s loop (18 frames), 8 samples.
run = []
for i in range(9):
    pose, bob = gait(i / 8 * math.tau, thigh=42, knee=78, arm=42, elbow=70, lean=12, bob=0.06)
    run.append((1 + i * 18 / 8, pose, bob))
make_action("Run", run)

# Jump: take-off to airborne tuck over 0.5 s, then held (played once, clamped).
tuck = {"thigh.L": (-38, 0, 0), "thigh.R": (-20, 0, 0), "shin.L": (55, 0, 0), "shin.R": (40, 0, 0),
        "spine": (-4, 0, 0), "chest": (-4, 0, 0)}
tuck.update(arm_pose(-35, -28, 40, spread=18))
crouch = {"thigh.L": (-25, 0, 0), "thigh.R": (-25, 0, 0), "shin.L": (45, 0, 0), "shin.R": (45, 0, 0),
          "spine": (10, 0, 0), "chest": (6, 0, 0)}
crouch.update(arm_pose(25, 25, 20))
make_action("Jump", [(1, crouch, -0.06), (6, tuck, 0.0), (15, tuck, 0.02)])

# Land: absorb impact and recover over 0.4 s (played once).
squash = {"thigh.L": (-35, 0, 0), "thigh.R": (-35, 0, 0), "shin.L": (60, 0, 0), "shin.R": (60, 0, 0),
          "spine": (14, 0, 0), "chest": (8, 0, 0), "head": (-8, 0, 0)}
squash.update(arm_pose(15, 15, 30, spread=14))
rest = {"spine": (1, 0, 0), "chest": (1, 0, 0)}
rest.update(arm_pose(0, 0, 10))
make_action("Land", [(1, squash, -0.12), (6, squash, -0.1), (13, rest, 0.0)])

for track in rig.animation_data.nla_tracks:
    track.mute = False
rig.animation_data.action = None
for pb in rig.pose.bones:
    pb.rotation_euler = (0, 0, 0)
    pb.location = (0, 0, 0)
scene.frame_set(1)

# ---------------------------------------------------------------- optional preview
if PREVIEW_DIR:
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.render.resolution_x, scene.render.resolution_y = 360, 480
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    collection.objects.link(cam)
    cam.location = (2.6, -3.4, 1.4)
    cam.rotation_euler = (D(84), 0, D(37))
    scene.camera = cam
    for track in rig.animation_data.nla_tracks:
        track.mute = True
    for track in rig.animation_data.nla_tracks:
        rig.animation_data.action = track.strips[0].action
        start, end = track.strips[0].action.frame_range
        for label, frame in (("a", start), ("b", (start + end) / 2)):
            scene.frame_set(int(frame))
            scene.render.filepath = os.path.join(PREVIEW_DIR, f"{track.name}_{label}.png")
            bpy.ops.render.render(write_still=True)
    rig.animation_data.action = None
    bpy.data.objects.remove(cam)
    for track in rig.animation_data.nla_tracks:
        track.mute = False
    scene.frame_set(1)

# ---------------------------------------------------------------- export
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.object.select_all(action="DESELECT")
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    use_selection=False,
    export_yup=True,
    export_apply=False,
    export_texcoords=False,
    export_normals=True,
    export_materials="EXPORT",
    export_skins=True,
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_anim_single_armature=True,
    export_reset_pose_bones=True,
    export_force_sampling=True,
    export_optimize_animation_size=True,
    export_def_bones=False,
    export_cameras=False,
    export_lights=False,
    export_extras=True,
)
if OUT_BLEND:
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, compress=True)

depsgraph = bpy.context.evaluated_depsgraph_get()
mesh = body.evaluated_get(depsgraph).to_mesh()
mesh.calc_loop_triangles()
zs = [v.co.z for v in body.data.vertices]
xs = [v.co.x for v in body.data.vertices]
report = {
    "object": body.name,
    "glb": OUT_GLB,
    "glb_bytes": os.path.getsize(OUT_GLB),
    "blend": OUT_BLEND,
    "vertices": len(body.data.vertices),
    "triangles": len(mesh.loop_triangles),
    "materials": [m.name for m in body.data.materials],
    "bones": [b.name for b in arm_data.bones],
    "actions": [a.name for a in bpy.data.actions],
    "bounds_m": {"x": [round(min(xs), 3), round(max(xs), 3)], "z": [round(min(zs), 3), round(max(zs), 3)]},
}
print("CODEARENA_EXPORT_REPORT " + json.dumps(report))
