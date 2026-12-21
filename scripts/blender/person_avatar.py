"""Build the player character from the "3D person" model (Ready Player Me rig) with authored clips (headless).

    blender --background --factory-startup --python person_avatar.py -- <source.glb> <out.glb> [--lite]
            [--blend <out.blend>]

The source has a skeleton (67 joints, A-pose, front toward -Y, up +Z) and no animation. This script:
- drops the stray Icosphere, parents every skinned mesh under an empty named "Person" (the module the app wears),
- authors Idle, Walk, Run, Jump and Land on that skeleton. Locomotion is foot-planted: each ankle follows a target
  that moves back under the body during stance at exactly the clip's reference speed (heel strike, foot flat, heel
  rise and toe-off), and swings forward with a lift; two-bone IK on the legs is baked to joint rotations. The pelvis
  bobs and turns a little while the spine keeps the chest level and upright; arms are placed by direction (upper arm
  hanging close to the body, elbow bending forward, palm toward the thigh, fingers relaxed) and swing against the legs,
- with --lite, decimates the meshes to about half (weights and morph targets kept).
Clip metrics (reference speeds, durations) are printed in a CODEARENA_PERSON_REPORT line for the app.

Armature-space conventions used below: +X is the character's left, -Y its front, +Z up. A bone is turned by
rotating it about one of these axes as measured in the rest pose (so the turn rides on its parent's pose).
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 2:
    raise SystemExit("usage: person_avatar.py -- <source.glb> <out.glb> [--lite] [--blend b]")
src, out = Path(argv[0]).resolve(), Path(argv[1]).resolve()
if not bpy.app.background:
    raise SystemExit("Use an isolated Blender background process.")
if out.exists() or src == out:
    raise SystemExit("Refusing to write over the source or an existing file")
LITE = "--lite" in argv
blend = Path(argv[argv.index("--blend") + 1]).resolve() if "--blend" in argv else None

FPS = 30
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
bpy.ops.import_scene.gltf(filepath=str(src))

for o in list(scene.objects):
    if o.type == "MESH" and o.parent is None:
        bpy.data.objects.remove(o, do_unlink=True)  # the stray Icosphere
arm = next(o for o in scene.objects if o.type == "ARMATURE")
arm.name = "Armature"
meshes = [o for o in scene.objects if o.type == "MESH"]

# The module the app wears: an empty holding every skinned mesh.
holder = bpy.data.objects.new("Person", None)
scene.collection.objects.link(holder)
holder.parent = arm
for m in meshes:
    world = m.matrix_world.copy()
    m.parent = holder
    m.matrix_world = world

if LITE:
    for m in meshes:
        if m.name.startswith(("Eye", "Wolf3D_Teeth")):
            continue
        mod = m.modifiers.new("Lite", "DECIMATE")
        mod.ratio = 0.5
        bpy.context.view_layer.objects.active = m
        # Shape keys block applying a modifier on the head: keep the head as it is.
        if m.data.shape_keys:
            m.modifiers.remove(mod)
            continue
        bpy.ops.object.modifier_apply(modifier=mod.name)

bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode="POSE")
pose = arm.pose.bones
rest = {b.name: b.matrix_local.copy() for b in arm.data.bones}  # armature space, rest


def bone_head(name):
    return rest[name].to_translation()


LEG = bone_head("LeftUpLeg").z - bone_head("LeftFoot").z  # hip joint to ankle, rest
HIPS_Z = bone_head("Hips").z
ANKLE_Z = bone_head("LeftFoot").z
HIP_X = bone_head("LeftUpLeg").x


def rot(axis, degrees):
    return Matrix.Rotation(math.radians(degrees), 4, axis)


def turn(name, *turns):
    """Sets a bone's local rotation to the given armature-space turns (axis, degrees), applied about its rest frame."""
    r = rest[name].to_3x3().to_4x4()
    m = Matrix.Identity(4)
    for axis, degrees in turns:
        m = rot(axis, degrees) @ m
    q = (r.inverted() @ m @ r).to_quaternion()
    pb = pose[name]
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = q


def move_hips(offset):
    """Hips location from an armature-space offset (the bone's local axes differ from the armature's)."""
    r = rest["Hips"].to_3x3()
    pose["Hips"].location = r.inverted() @ Vector(offset)


# ── Arms, placed by direction ──────────────────────────────────────────────────────────────────
# The rest pose is an A-pose: the upper arm 30 degrees out and the forearm further out and forward, so turning the
# joints about fixed axes leaves the hands far from the body. Each arm bone is instead given an armature-space
# direction and a "thumb side" (the vector from the little finger's knuckle to the index finger's), which fixes its
# twist, and the local rotation is solved from its parent's pose.
FWD = Vector((0, -1, 0))
LATERAL = Vector((1, 0, 0))
FINGERS = [f"Hand{f}{i}" for f in ("Index", "Middle", "Ring", "Pinky") for i in (1, 2, 3)]
THUMB = [f"HandThumb{i}" for i in (1, 2, 3)]
# Measured: the rest fingers already curl a little toward their bones' +Z (the palm), which a positive turn about the
# bones' local X increases, on both hands.
FINGER_CURL_SIGN = {"Left": 1, "Right": 1}


def thumb_side(side):
    return (bone_head(f"{side}HandIndex1") - bone_head(f"{side}HandPinky1")).normalized()


REST_SIDE = {side: thumb_side(side) for side in ("Left", "Right")}


def posed_rot(name):
    """The bone's armature-space rotation in the current (not yet evaluated) pose."""
    b = arm.data.bones[name]
    r = rest[name].to_3x3()
    basis = pose[name].rotation_quaternion.to_matrix()
    if b.parent is None:
        return r @ basis
    return posed_rot(b.parent.name) @ (rest[b.parent.name].to_3x3().inverted() @ r) @ basis


def frame(direction, side):
    d = direction.normalized()
    s = (side - side.dot(d) * d).normalized()
    return Matrix((d, s, d.cross(s))).transposed()  # columns: direction, side, normal


def aim(name, direction, side, rest_side):
    """Turns a bone so its length points along `direction` and `rest_side` (rest, armature space) lies along `side`."""
    r = rest[name].to_3x3()
    rest_dir = r.col[1]
    target = frame(direction, side) @ frame(rest_dir, rest_side).inverted() @ r
    parent = arm.data.bones[name].parent
    base = posed_rot(parent.name) @ rest[parent.name].to_3x3().inverted() @ r
    pb = pose[name]
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = (base.inverted() @ target).to_quaternion()


def pose_arms(phase_left=0.0, abduct=8.0, flex=0.0, swing_fwd=0.0, swing_back=0.0, elbow=12.0, elbow_swing=0.0,
              inward=0.0, twist=15.0, curl=18.0):
    """Both arms. Angles in degrees. The left arm swings forward (`swing_fwd`) when the left leg is back, half a cycle
    before the right one; `flex` adds a constant forward angle. `inward` brings the forearms toward the middle,
    `twist` turns the thumbs in from straight forward (palms toward the thighs), `curl` bends the fingers."""
    for side, sign, phase in (("Left", 1, phase_left), ("Right", -1, phase_left + 0.5)):
        c = -math.cos(2 * math.pi * phase)  # +1 when this arm is fully forward
        shoulder = flex + (swing_fwd if c > 0 else swing_back) * c
        down = Vector((sign * math.sin(math.radians(abduct)), 0, -math.cos(math.radians(abduct))))
        upper = rot("X", -shoulder).to_3x3() @ down
        bend = math.radians(elbow + elbow_swing * max(0.0, c))
        perp = (FWD - FWD.dot(upper) * upper).normalized()
        fore = (upper * math.cos(bend) + perp * math.sin(bend)).normalized()
        fore = (fore + Vector((-sign * math.tan(math.radians(inward)), 0, 0))).normalized()
        medial = Vector((-sign, 0, 0))

        def thumb(d):
            ahead = d.cross(LATERAL).normalized()  # forward for a hanging bone, up for one pointing forward
            m = (medial - medial.dot(d) * d).normalized()
            return (ahead * math.cos(math.radians(twist)) + m * math.sin(math.radians(twist))).normalized()

        aim(f"{side}Arm", upper, thumb(upper), REST_SIDE[side])
        aim(f"{side}ForeArm", fore, thumb(fore), REST_SIDE[side])
        aim(f"{side}Hand", fore, thumb(fore), REST_SIDE[side])
        for i, f in enumerate(FINGERS):
            joint = int(f[-1])
            pose[f"{side}{f}"].rotation_mode = "QUATERNION"
            pose[f"{side}{f}"].rotation_quaternion = Quaternion((1, 0, 0), math.radians(FINGER_CURL_SIGN[side] * curl * (0.8 if joint == 1 else 1.0)))
        for f in THUMB:
            pose[f"{side}{f}"].rotation_mode = "QUATERNION"
            pose[f"{side}{f}"].rotation_quaternion = Quaternion((1, 0, 0), math.radians(FINGER_CURL_SIGN[side] * curl * 0.3))


ARM_BONES = [f"{side}{b}" for side in ("Left", "Right") for b in ["Arm", "ForeArm", "Hand"] + FINGERS + THUMB]


def key(name, frame, location=False):
    pb = pose[name]
    pb.keyframe_insert("rotation_quaternion", frame=frame)
    if location:
        pb.keyframe_insert("location", frame=frame)


def reset():
    for pb in pose:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector()
        pb.scale = Vector((1, 1, 1))


# ── Leg IK rig (baked away at the end of each clip) ─────────────────────────────────────────────
targets, poles = {}, {}
for side, sign in (("Left", 1), ("Right", -1)):
    t = bpy.data.objects.new(f"ik_{side}", None)
    p = bpy.data.objects.new(f"pole_{side}", None)
    for o in (t, p):
        scene.collection.objects.link(o)
    targets[side], poles[side] = t, p
    c = pose[f"{side}Leg"].constraints.new("IK")
    c.name = "LegIK"
    c.target = t
    c.pole_target = p
    c.chain_count = 2
    c.use_tail = True
    foot = pose[f"{side}Foot"].constraints.new("COPY_ROTATION")
    foot.name = "FootAim"
    foot.target = bpy.data.objects.new(f"footaim_{side}", None)
    scene.collection.objects.link(foot.target)
    foot.target_space = foot.owner_space = "WORLD"


def calibrate_poles():
    """Chooses each knee's pole angle so the knee bends forward (-Y), whatever the bone rolls are."""
    for side, sign in (("Left", 1), ("Right", -1)):
        c = pose[f"{side}Leg"].constraints["LegIK"]
        targets[side].location = Vector((sign * HIP_X, -0.05, ANKLE_Z + 0.25))
        poles[side].location = Vector((sign * HIP_X, -1.0, 0.55))
        best = None
        for angle in (-180, -90, 0, 90):
            c.pole_angle = math.radians(angle)
            bpy.context.view_layer.update()
            knee = (arm.matrix_world @ pose[f"{side}Leg"].head)
            if best is None or knee.y < best[1]:
                best = (angle, knee.y)
        c.pole_angle = math.radians(best[0])


reset()
calibrate_poles()


def set_feet(side, ankle, pitch, influence=1.0):
    """Ankle target (armature space) and foot pitch (degrees; positive lifts the toes)."""
    sign = 1 if side == "Left" else -1
    targets[side].location = Vector(ankle)
    poles[side].location = Vector((ankle[0] * 1.1, ankle[1] - 1.0, 0.55))
    aim = pose[f"{side}Foot"].constraints["FootAim"].target
    aim.matrix_world = arm.matrix_world @ rot("X", -pitch) @ rest[f"{side}Foot"].to_3x3().to_4x4()
    pose[f"{side}Leg"].constraints["LegIK"].influence = influence
    pose[f"{side}Foot"].constraints["FootAim"].influence = influence
    for o in (targets[side], poles[side], aim):
        o.keyframe_insert("location", frame=bpy.context.scene.frame_current)
        o.keyframe_insert("rotation_euler", frame=bpy.context.scene.frame_current)
    pose[f"{side}Leg"].constraints["LegIK"].keyframe_insert("influence", frame=bpy.context.scene.frame_current)
    pose[f"{side}Foot"].constraints["FootAim"].keyframe_insert("influence", frame=bpy.context.scene.frame_current)


def smooth(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)


def gait_foot(phase, stance, front, back, lift, width, sign):
    """Ankle position and foot pitch for a phase of the cycle (0 = heel strike of this foot)."""
    x = sign * width
    if phase < stance:
        u = phase / stance
        forward = front + (back - front) * u  # moves back under the body at the clip's speed
        # Heel strike (toes up), flat, then heel rise toward toe-off.
        if u < 0.12:
            pitch = 14 * (1 - u / 0.12)
        elif u < 0.55:
            pitch = 0.0
        else:
            pitch = -42 * smooth((u - 0.55) / 0.45)
        rise = 0.12 * math.sin(math.radians(max(0.0, -pitch))) + 0.06 * math.sin(math.radians(max(0.0, pitch)))
        z = ANKLE_Z + rise
    else:
        u = (phase - stance) / (1 - stance)
        forward = back + (front - back) * smooth(u)
        z = ANKLE_Z + lift * math.sin(math.pi * min(1.0, u * 1.15)) + 0.05 * (1 - u)
        pitch = -42 * (1 - smooth(u / 0.35)) + 10 * smooth((u - 0.7) / 0.3)
    return (x, -forward, z), pitch


def bake(name, frames):
    action = arm.animation_data.action
    action.name = name
    bpy.ops.nla.bake(frame_start=0, frame_end=frames, only_selected=False, visual_keying=True,
                     clear_constraints=False, use_current_action=True, bake_types={"POSE"})
    arm.animation_data.action.name = name
    return arm.animation_data.action


def new_clip(name):
    arm.animation_data_create()
    arm.animation_data.action = bpy.data.actions.new(name)
    for o in list(targets.values()) + list(poles.values()) + [pose[f"{s}Foot"].constraints["FootAim"].target for s in ("Left", "Right")]:
        o.animation_data_clear()
    reset()


def locomotion(name, speed, period, stance, front, back, lift, width, hip_drop, bob, sway, pelvis_turn, pelvis_roll,
               lean, arms, run=False):
    new_clip(name)
    frames = round(period * FPS)
    for f in range(frames + 1):
        bpy.context.scene.frame_set(f)
        phase = f / frames
        # Pelvis: lowest at double support when walking (feet apart), lowest mid-stance when running.
        bob_phase = 4 * math.pi * (phase - (stance / 2 if run else 0))
        z = -hip_drop - bob * (math.cos(bob_phase) if not run else -math.cos(bob_phase))
        x = sway * math.sin(2 * math.pi * phase)
        move_hips((x, 0, z))
        # The pelvis turns with the stepping leg and dips a little on the swing side; the spine takes both back, so the
        # chest stays level and faces ahead (shoulders counter-rotate slightly) and the head is steady.
        yaw = pelvis_turn * math.cos(2 * math.pi * phase)
        roll = pelvis_roll * math.sin(2 * math.pi * phase)
        turn("Hips", ("Z", -yaw), ("Y", -roll))
        key("Hips", f, location=True)
        turn("Spine", ("X", lean * 0.4), ("Z", yaw * 0.5), ("Y", roll * 0.6))
        turn("Spine1", ("X", lean * 0.3), ("Z", yaw * 0.4), ("Y", roll * 0.4))
        turn("Spine2", ("X", lean * 0.3 + (2 if run else 0)), ("Z", yaw * 0.3))
        turn("Neck", ("X", -lean * 0.5), ("Z", -yaw * 0.1))
        turn("Head", ("X", -lean * 0.3), ("Z", -yaw * 0.1))
        pose_arms(phase, **arms)
        for b in ["Spine", "Spine1", "Spine2", "Neck", "Head"] + ARM_BONES:
            key(b, f)
        for side, sign, offset in (("Left", 1, 0.0), ("Right", -1, 0.5)):
            p = (phase + offset) % 1.0
            ankle, pitch = gait_foot(p, stance, front, back, lift, width, sign)
            set_feet(side, ankle, pitch)
            toe = 28 * smooth((p - stance * 0.7) / (stance * 0.3)) if p < stance else 0
            turn(f"{side}ToeBase", ("X", -toe))
            key(f"{side}ToeBase", f)
    action = bake(name, frames)
    return {"speed": speed, "duration": frames / FPS}


def standing(name, duration, build):
    """Feet planted under the body; `build(t)` poses the upper body and hips for time t."""
    new_clip(name)
    frames = round(duration * FPS)
    for f in range(frames + 1):
        bpy.context.scene.frame_set(f)
        feet = build(f / FPS, f / frames)
        for side, sign in (("Left", 1), ("Right", -1)):
            ankle, pitch, influence = feet.get(side, ((sign * 0.11, 0.02, ANKLE_Z), 0.0, 1.0))
            set_feet(side, ankle, pitch, influence)
        for b in ["Hips", "Spine", "Spine1", "Spine2", "Neck", "Head", "LeftToeBase", "RightToeBase"] + ARM_BONES:
            key(b, f, location=(b == "Hips"))
    bake(name, frames)
    return {"duration": frames / FPS}


def idle_pose(t, u):
    breath = math.sin(2 * math.pi * t / 4.0)
    shift = math.sin(2 * math.pi * t / 8.0)
    move_hips((0.012 * shift, 0, -0.012))
    turn("Hips", ("Y", -1.2 * shift))
    turn("Spine", ("X", 0.6 * breath))
    turn("Spine1", ("X", 0.8 * breath))
    turn("Spine2", ("X", -1.0 * breath), ("Y", 0.6 * shift))
    turn("Neck", ("X", -0.4 * breath))
    turn("Head", ("Z", 2.0 * math.sin(2 * math.pi * t / 8.0 + 1.0)), ("X", 1.0))
    pose_arms(abduct=7 + 0.6 * breath, flex=3, elbow=12, twist=18, curl=10)
    for side in ("Left", "Right"):
        turn(f"{side}ToeBase")
    return {}


def jump_pose(t, u):
    """Take-off already happened in the game: extend, tuck in the air, reach down for the ground."""
    tuck = math.sin(math.pi * min(1.0, u * 1.3))
    reach = smooth((u - 0.6) / 0.4)
    move_hips((0, 0, 0.02 * (1 - u)))
    turn("Spine", ("X", 6 * tuck))
    turn("Spine1", ("X", 4 * tuck))
    turn("Spine2", ("X", -4 + 2 * tuck))
    turn("Head", ("X", -5 * tuck))
    pose_arms(abduct=12 + 10 * tuck, flex=35 * tuck + 15 * reach, elbow=20 + 35 * tuck, twist=12, curl=15)
    for side in ("Left", "Right"):
        turn(f"{side}ToeBase", ("X", 15 * (1 - reach)))
    lift = 0.25 * tuck * (1 - reach)
    feet = {}
    for side, sign, lead in (("Left", 1, 0.08), ("Right", -1, -0.04)):
        feet[side] = ((sign * 0.12, -lead * tuck, ANKLE_Z + 0.05 + lift), -20 * (1 - reach) + 5 * reach, 1.0)
    return feet


def land_pose(t, u):
    """Impact: knees and hips absorb, arms balance, then stand up."""
    absorb = math.sin(math.pi * min(1.0, u * 1.6)) if u < 0.62 else 0.0
    absorb = max(absorb, 0.0) * (1 - smooth((u - 0.4) / 0.6))
    move_hips((0, 0.03 * absorb, -0.16 * absorb))
    turn("Hips", ("X", 8 * absorb))
    turn("Spine", ("X", 10 * absorb))
    turn("Spine1", ("X", 4 * absorb))
    turn("Head", ("X", -10 * absorb))
    pose_arms(abduct=8 + 10 * absorb, flex=3 + 22 * absorb, elbow=12 + 25 * absorb, twist=15, curl=10)
    for side in ("Left", "Right"):
        turn(f"{side}ToeBase")
    return {}


metrics = {"legLength": round(LEG, 4), "hipsHeight": round(HIPS_Z, 4)}
# Walk: 1.3 m/s at 120 steps a minute; the foot lands 0.33 m ahead of the hip and leaves 0.48 m behind it, so the
# knee is nearly straight at heel strike and bends about 15-20 degrees through stance (typical adult gait data).
metrics["Walk"] = locomotion("Walk", speed=1.3, period=1.0, stance=0.62, front=0.33, back=-0.476, lift=0.09, width=0.1,
                             hip_drop=0.03, bob=0.02, sway=0.01, pelvis_turn=4, pelvis_roll=2.5, lean=3,
                             arms=dict(abduct=8, swing_fwd=17, swing_back=13, elbow=14, elbow_swing=12, twist=18,
                                       curl=10))
# Run: 3.5 m/s at about 176 steps a minute with a flight phase; the body is lowest in mid-stance.
metrics["Run"] = locomotion("Run", speed=3.5, period=0.68, stance=0.3, front=0.22, back=-0.494, lift=0.22, width=0.07,
                            hip_drop=0.06, bob=0.035, sway=0.005, pelvis_turn=6, pelvis_roll=2, lean=9,
                            # Elbows near 90 degrees; the hand swings from the hip to chest height, slightly toward the middle, loose fist.
                            arms=dict(abduct=10, flex=4, swing_fwd=24, swing_back=26, elbow=72, elbow_swing=8,
                                      inward=7, twist=10, curl=62), run=True)
metrics["Idle"] = standing("Idle", 8.0, idle_pose)
metrics["Jump"] = standing("Jump", 0.66, jump_pose)
metrics["Land"] = standing("Land", 0.4, land_pose)

# Constraints and helpers are baked away; the rest pose is restored for the bind.
for pb in pose:
    for c in list(pb.constraints):
        pb.constraints.remove(c)
for o in [o for o in scene.objects if o.type == "EMPTY" and o.name != "Person"]:
    bpy.data.objects.remove(o, do_unlink=True)
arm.animation_data.action = None
reset()
bpy.ops.object.mode_set(mode="OBJECT")

# Every clip as its own NLA strip so the exporter writes all five.
for name in ("Idle", "Walk", "Run", "Jump", "Land"):
    action = bpy.data.actions[name]
    action.use_fake_user = True
    track = arm.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, action)
    track.mute = True

out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_animations=True,
                          export_animation_mode="ACTIONS", export_force_sampling=True, export_frame_step=1,
                          export_morph=True, export_skins=True, export_def_bones=False, export_cameras=False,
                          export_lights=False, export_image_format="AUTO")
if blend and not blend.exists():
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), copy=True, compress=True)

tris = 0
for m in meshes:
    m.data.calc_loop_triangles()
    tris += len(m.data.loop_triangles)
metrics["triangles"] = tris
metrics["bytes"] = out.stat().st_size
print("CODEARENA_PERSON_REPORT " + json.dumps(metrics))
