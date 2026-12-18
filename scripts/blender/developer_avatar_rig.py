"""CodeArena developer avatar v2: skeleton, weights, the five clips and the GLB export.

    import developer_avatar_v2 as av, developer_avatar_rig as rig
    av.build_meshes(); rig.build(); rig.animate(); rig.export(staged_glb)

Headless rebuild into a staging file: npm run asset:avatar-v2, then npm run asset:optimize.

The 13 bones of the first avatar keep their names and parents; foot.L/R and hand.L/R are new leaves.
Poses are solved in armature space (analytic two-bone legs), so stance feet do not slide at the
speeds the app plays Walk (2.8 m/s) and Run (6.0 m/s) at. Forward is -Y; f below means "forward".
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [p for p in (HERE, os.path.join(HERE, "lib")) if p not in sys.path]

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

import ca_lib as ca
import developer_avatar_v2 as av
from ca_sdf import V, points, rot, smoothstep, unit

FPS = 60
BONES = {  # name: (parent, head, tail); .R bones are mirrored
    "hips": (None, V(0, 0.010, 0.93), V(0, 0.008, 1.02)),
    "spine": ("hips", V(0, 0.008, 1.02), V(0, 0.010, 1.22)),
    "chest": ("spine", V(0, 0.010, 1.22), V(0, 0.022, 1.46)),
    "neck": ("chest", V(0, 0.022, 1.46), V(0, 0.016, 1.56)),
    "head": ("neck", V(0, 0.016, 1.56), V(0, 0.010, 1.80)),
    "upper_arm.L": ("chest", av.SHOULDER, av.ELBOW),
    "lower_arm.L": ("upper_arm.L", av.ELBOW, av.WRIST),
    "hand.L": ("lower_arm.L", av.WRIST, av.hand_point(0.09, 0, 0)),
    "thigh.L": ("hips", av.HIP, av.KNEE),
    "shin.L": ("thigh.L", av.KNEE, av.ANKLE),
    "foot.L": ("shin.L", av.ANKLE, av.ANKLE + V(0.014, -0.115, -0.072)),
}
for _name in [n for n in BONES if n.endswith(".L")]:
    _parent, _a, _b = BONES[_name]
    BONES[_name[:-1] + "R"] = (_parent[:-1] + "R" if _parent.endswith(".L") else _parent, _a * V(-1, 1, 1), _b * V(-1, 1, 1))


# ------------------------------------------------------------------ weights: {bone: array} per part
def w_head(p):
    t = p[:, 2] - 0.5 * p[:, 1]
    head = smoothstep(1.52, 1.585, t)
    chest = 1 - smoothstep(1.465, 1.505, p[:, 2])
    return {"head": head, "neck": (1 - head) * (1 - chest), "chest": (1 - head) * chest}


def sides(p, name, w, out):
    """Splits a left-side weight between .L and .R by the sign of x."""
    out[name + ".L"] = w * (p[:, 0] >= 0)
    out[name + ".R"] = w * (p[:, 0] < 0)


def w_hoodie(p):
    q = av.fold(p)
    arm = smoothstep(-0.030, 0.050, av.TORSO(p) - av.sleeve(q)) * smoothstep(-0.050, 0.060, (q - av.SHOULDER) @ unit(V(0.85, 0, -0.5)))
    lower = smoothstep(-0.045, 0.045, (q - av.ELBOW) @ unit(av.ARM + av.FORE))
    z = p[:, 2]
    chest, spine = smoothstep(1.17, 1.31, z), smoothstep(0.97, 1.09, z)
    neck = 0.35 * smoothstep(1.465, 1.51, z) * (1 - arm)
    body = 1 - arm - neck
    out = {"chest": body * chest, "spine": body * spine * (1 - chest), "hips": body * (1 - spine) * (1 - chest), "neck": neck}
    sides(p, "upper_arm", arm * (1 - lower), out)
    sides(p, "lower_arm", arm * lower, out)
    return out


def w_pants(p):
    x, z = p[:, 0], p[:, 2]
    top = smoothstep(0.955, 0.835, z)
    crotch = (1 - smoothstep(0.0, 0.050, np.abs(x))) * smoothstep(0.735, 0.815, z)
    leg = top * (1 - 0.85 * crotch)
    shin = smoothstep(av.KNEE[2] + 0.050, av.KNEE[2] - 0.050, z)
    out = {"hips": 1 - leg}
    sides(p, "thigh", leg * (1 - shin), out)
    sides(p, "shin", leg * shin, out)
    return out


def w_shoe(p):
    shin = 0.55 * smoothstep(0.100, 0.150, p[:, 2])
    out = {}
    sides(p, "foot", 1 - shin, out)
    sides(p, "shin", shin, out)
    return out


def w_hand(p):
    hand = smoothstep(-0.035, 0.015, (av.fold(p) - av.WRIST) @ av.HD)
    out = {}
    sides(p, "hand", hand, out)
    sides(p, "lower_arm", 1 - hand, out)
    return out


def w_strap(p):
    """Follows the hoodie in front and the pack at the back."""
    back = smoothstep(0.06, 0.12, p[:, 1])
    out = {k: w * (1 - back) for k, w in w_hoodie(p).items()}
    out["chest"] = out["chest"] + back
    return out


def only(bone):
    return lambda p: {bone: np.ones(len(p))}


WEIGHTS = (("Head", w_head), ("Eye", only("head")), ("Hair", only("head")), ("Brow", only("head")), ("Hoodie", w_hoodie), ("Logo", w_hoodie),
           ("Cord", only("chest")), ("Hand", w_hand), ("Watch", w_hand), ("Backpack", only("chest")), ("Pack", only("chest")), ("Strap", w_strap),
           ("Pants", w_pants), ("Shoe", w_shoe), ("Sole", w_shoe), ("Lace", w_shoe))


def bind(obj):
    solve = next(f for prefix, f in WEIGHTS if obj.name.startswith(prefix))
    table = solve(points(obj))
    names = list(table)
    w = np.column_stack([table[n] for n in names])
    if w.shape[1] > 4:  # glTF stores four influences
        cut = np.sort(w, axis=1)[:, -4][:, None]
        w = np.where(w >= cut, w, 0)
    w = np.where(w < 0.004, 0, w)
    w /= w.sum(1, keepdims=True)
    obj.vertex_groups.clear()
    for j, n in enumerate(names):
        rows = np.nonzero(w[:, j])[0]
        if len(rows):
            group = obj.vertex_groups.new(name=n)
            for i in rows:
                group.add([int(i)], float(w[i, j]), "REPLACE")


def build():
    """Creates the armature and binds every modelled part to it. Parts stay separate and editable."""
    scene = bpy.context.scene
    arm = bpy.data.objects.new("DeveloperAvatar", bpy.data.armatures.new("DeveloperAvatar"))
    scene.collection.objects.link(arm)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (parent, a, b) in BONES.items():
        bone = arm.data.edit_bones.new(name)
        bone.head, bone.tail = a, b
        bone.align_roll(Vector((0, -1, 0)) if not name.startswith("foot") else Vector((0, 0, 1)))
        if parent:
            bone.parent = arm.data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    for obj in av.PARTS:
        bind(obj)
        obj.parent = arm
        mod = obj.modifiers.new("Armature", "ARMATURE")
        mod.object = arm
    for pose in arm.pose.bones:
        pose.rotation_mode = "QUATERNION"
    return arm


# ------------------------------------------------------------------ pose solver
REST = {}
HIPS = BONES["hips"][1]
THIGH = float(np.linalg.norm(av.KNEE - av.HIP))
SHIN = float(np.linalg.norm(av.ANKLE - av.KNEE))
REACH = []


def euler(pitch=0.0, yaw=0.0, roll=0.0):
    """Degrees in armature space. pitch > 0 leans forward, yaw > 0 turns to the character's left, roll > 0 leans to the left."""
    return rot("z", yaw) @ rot("x", pitch) @ rot("y", roll)


def align(a, b):
    """Smallest rotation that takes direction a to direction b."""
    q = Vector(unit(a)).rotation_difference(Vector(unit(b)))
    return np.array(q.to_matrix())


def solve_leg(side, hips_rot, hips_offset, ankle, foot_rot, knee_out=0.0):
    """Two-bone leg: returns the armature-space rotations of thigh, shin and foot."""
    m = V(side, 1, 1)
    hip = HIPS + hips_offset + hips_rot @ (av.HIP * m - HIPS)
    line = ankle - hip
    dist = float(np.linalg.norm(line))
    REACH.append(dist / (THIGH + SHIN))
    dist = min(dist, (THIGH + SHIN) * 0.9995)
    direction = unit(line)
    forward = hips_rot @ unit(V(side * (math.sin(math.radians(av.TOE_OUT)) + knee_out), -1, 0))
    pole = unit(forward - direction * (forward @ direction))
    cos_hip = np.clip((THIGH**2 + dist**2 - SHIN**2) / (2 * THIGH * dist), -1, 1)
    knee = hip + direction * THIGH * cos_hip + pole * THIGH * math.sqrt(1 - cos_hip**2)
    ankle = hip + direction * dist
    # Rotation that maps rest bone direction and rest bend plane to the posed ones.
    hinge = unit(np.cross(direction, pole))
    rest_hinge = unit(np.cross(V(0, 0, -1), unit(V(side * math.sin(math.radians(av.TOE_OUT)), -1, 0))))

    def frame(d, h):
        d = unit(d)
        h = unit(h - d * (h @ d))
        return np.column_stack([d, h, np.cross(d, h)])
    thigh = frame(knee - hip, hinge) @ frame(av.KNEE * m - av.HIP * m, rest_hinge).T
    shin = frame(ankle - knee, hinge) @ frame(av.ANKLE * m - av.KNEE * m, rest_hinge).T
    return thigh, shin, foot_rot


def foot_contact(side, f, lateral, pitch, lift=0.0, yaw=0.0):
    """Ankle position and foot rotation for a foot rolling on heel (pitch < 0) or ball (pitch > 0).

    f is the forward position of the flat foot's ankle; the contact point never moves while only the pitch changes.
    """
    out = rot("z", side * av.TOE_OUT + yaw)
    flat = V(lateral * side, av.ANKLE[1] - f, av.ANKLE[2])
    pivot = flat + out @ (V(0, -0.118, -av.ANKLE[2]) if pitch > 0 else V(0, 0.062, -av.ANKLE[2]))
    turn = out @ rot("x", pitch) @ out.T
    return pivot + turn @ (flat - pivot) + V(0, 0, lift), turn @ rot("z", yaw)


class Pose:
    """Armature-space rotations per bone plus the hips offset."""

    def __init__(self, hips=(0, 0, 0), offset=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0)):
        self.offset = V(*offset)
        self.r = {"hips": euler(*hips)}
        self.r["spine"] = self.r["hips"] @ euler(*spine)
        self.r["chest"] = self.r["spine"] @ euler(*chest)
        self.r["neck"] = self.r["chest"] @ euler(*neck)
        self.r["head"] = self.r["neck"] @ euler(*head)

    def arm(self, side, swing, out, elbow, inward=0.0, hand=0.0, twist=0.0):
        """swing > 0 is forward, out > 0 lifts the arm from the body, elbow bends forward, inward turns the forearm to the chest.

        All angles count from an arm hanging 17 degrees from vertical, whatever angle the rest pose was sculpted at.
        """
        s = ".L" if side > 0 else ".R"
        hang = rot("y", side * (av.REST_ARM - 17))
        upper = self.r["chest"] @ rot("x", -swing) @ rot("y", -side * out) @ rot("z", -side * twist)
        lower = upper @ rot("z", -side * inward) @ rot("x", -elbow)
        self.r["upper_arm" + s], self.r["lower_arm" + s] = upper @ hang, lower @ hang
        self.r["hand" + s] = lower @ rot("x", -hand) @ hang

    def leg(self, side, ankle, foot_rot, knee_out=0.0):
        s = ".L" if side > 0 else ".R"
        thigh, shin, foot = solve_leg(side, self.r["hips"], self.offset, ankle, foot_rot, knee_out)
        self.r["thigh" + s], self.r["shin" + s], self.r["foot" + s] = thigh, shin, foot


def apply(arm, pose, frame, last):
    for name, (parent, _, _) in BONES.items():
        rest = np.array(arm.data.bones[name].matrix_local.to_3x3())
        above = pose.r[parent] if parent else np.eye(3)
        q = Matrix(rest.T @ above.T @ pose.r[name] @ rest).to_quaternion()
        if name in last and last[name].dot(q) < 0:
            q.negate()
        last[name] = q
        bone = arm.pose.bones[name]
        bone.rotation_quaternion = q
        bone.keyframe_insert("rotation_quaternion", frame=frame)
        if name == "hips":
            bone.location = Vector(rest.T @ pose.offset)
            bone.keyframe_insert("location", frame=frame)


# ------------------------------------------------------------------ clips (t in seconds -> Pose)
IDLE, WALK, RUN, JUMP, LAND = 4.0, 0.60, 8 / 15, 0.50, 0.40


def ease(a, b, t):
    return a + (b - a) * float(smoothstep(0, 1, t))


def track(keys, t):
    """Smooth interpolation through (time, value) keys, value may be a tuple."""
    times = [k[0] for k in keys]
    if t <= times[0]:
        return np.array(keys[0][1], float)
    for (t0, a), (t1, b) in zip(keys[:-1], keys[1:]):
        if t <= t1:
            return np.array(a, float) + (np.array(b, float) - np.array(a, float)) * float(smoothstep(t0, t1, t))
    return np.array(keys[-1][1], float)


def idle(t):
    w = math.tau * t / IDLE
    breathe, shift = math.sin(2 * w), math.sin(w)
    pose = Pose(hips=(0.5, 0.8 * shift, 0.9 * shift), offset=(0.011 * shift, 0.004, -0.0055 + 0.0012 * breathe), spine=(0.4 + 0.5 * breathe, 0, -0.7 * shift),
                chest=(-0.6 - 1.1 * breathe, -0.5 * shift, -0.4 * shift), neck=(1.0 + 0.4 * breathe, 0, 0),
                head=(0.4 + 0.5 * math.sin(2 * w + 0.8), 3.0 * math.sin(w + 0.5), 0.8 * math.sin(w + 1.2)))
    for side in (1, -1):
        pose.arm(side, 2 + 0.8 * math.sin(2 * w - 0.5), -7.5 + 0.6 * breathe, 11 + 1.0 * math.sin(2 * w - 0.9), 10, 4)
        ankle, foot = foot_contact(side, 0.012 * side, 0.104, 0)
        pose.leg(side, ankle, foot)
    return pose


def gait(phase, speed, period, stance, center, strike, flat_at, rise_at, toe_off, lift, kick, narrow):
    """Foot for one leg: planted during phase 0..stance (moving back at `speed`), then swinging forward."""
    travel = speed * stance * period
    a, b = center + travel / 2, center - travel / 2
    if phase < stance:
        u = phase / stance
        f = a - travel * u
        pitch = strike * (1 - float(smoothstep(0, flat_at, u))) + toe_off * float(smoothstep(rise_at, 1.0, u)) ** 1.3
        return f, pitch, 0.0, narrow
    u = (phase - stance) / (1 - stance)
    # Hermite swing that leaves and lands with the ground's velocity, so the foot neither snaps nor skids.
    m = -speed * (1 - stance) * period
    h00, h10, h01, h11 = 2 * u**3 - 3 * u**2 + 1, u**3 - 2 * u**2 + u, -2 * u**3 + 3 * u**2, u**3 - u**2
    f = h00 * b + h10 * m * 0.55 + h01 * a + h11 * m * 0.35
    pitch = float(track([(0, toe_off), (0.22, kick), (0.75, strike * 0.6), (1.0, strike)], u))
    return f, pitch, lift * math.sin(math.pi * u) ** 1.4 * (1 - 0.35 * u), narrow + 0.012 * math.sin(math.pi * u)


def walk(t):
    ph = (t / WALK) % 1
    w = math.tau * ph
    swing = math.cos(w)  # 1 when the left heel strikes
    pose = Pose(hips=(4.0, -7.0 * swing, 2.4 * math.sin(w)), offset=(0.012 * math.sin(w), -0.010, -0.052 - 0.020 * math.cos(2 * w - 0.35)),
                spine=(1.5, 4.5 * swing, -1.8 * math.sin(w)), chest=(0.5, 8.5 * swing, -0.8 * math.sin(w)), neck=(-2.0, -3.0 * swing, 0),
                head=(-3.0 + 0.8 * math.cos(2 * w), -3.0 * swing, 0.3 * math.sin(w)))
    for side in (1, -1):
        s = swing * side
        pose.arm(side, 1 - 22 * s, -6, 19 - 8 * s, 12, 5)
        f, pitch, lift, lateral = gait((ph + (0 if side > 0 else 0.5)) % 1, 2.8, WALK, 0.52, -0.010, -17, 0.24, 0.42, 46, 0.055, 52, 0.078)
        ankle, foot = foot_contact(side, f, lateral, pitch, lift)
        pose.leg(side, ankle, foot)
    return pose


def run(t):
    ph = (t / RUN) % 1
    w = math.tau * ph
    swing = math.cos(w - 0.35)
    bounce = math.cos(2 * w - 1.75)  # lowest in the middle of each stance
    pose = Pose(hips=(9.0, -9.0 * swing, 2.0 * math.sin(w)), offset=(0.008 * math.sin(w), -0.020, -0.058 - 0.030 * bounce),
                spine=(4.0, 7.0 * swing, -1.2 * math.sin(w)), chest=(3.0, 13.0 * swing, -0.6 * math.sin(w)), neck=(-5.0, -5.0 * swing, 0),
                head=(-8.0 + 1.0 * bounce, -5.5 * swing, 0))
    for side in (1, -1):
        s = swing * side
        pose.arm(side, -8 - 40 * s, -3, 84 - 16 * s, 15, 4)
        f, pitch, lift, lateral = gait((ph + (0 if side > 0 else 0.5)) % 1, 6.0, RUN, 0.27, -0.085, -9, 0.26, 0.32, 52, 0.250, 88, 0.062)
        ankle, foot = foot_contact(side, f, lateral, pitch, lift)
        pose.leg(side, ankle, foot)
    return pose


def jump(t):
    """Airborne pose: push-off stretch, tuck at the top, legs reaching for the ground. The last frame holds while falling."""
    body = track([(0, (6, 0)), (0.16, (4, 0)), (0.32, (11, 0)), (0.50, (9, 0))], t)
    pose = Pose(hips=(body[0], 3, 0), offset=(0, -0.01, 0.0), spine=(body[0] * 0.5, -2, 0), chest=(2, -3, 0), neck=(-4, 0, 0), head=(-7, 1, 0))
    for side in (1, -1):
        arm = track([(0, (-12, 4, 42)), (0.16, (34, 16, 66)), (0.34, (20, 26, 52)), (0.50, (12, 28, 46))], t)
        pose.arm(side, arm[0] + 7 * side, arm[1], arm[2], 12, 6)
        lead = side > 0
        ankle = track([(0, (-0.16 if not lead else 0.02, 0.10 if not lead else 0.16)), (0.16, (-0.20 if not lead else 0.13, 0.22 if not lead else 0.30)),
                       (0.32, (-0.14 if not lead else 0.15, 0.27 if not lead else 0.28)), (0.50, (-0.04 if not lead else 0.12, 0.15 if not lead else 0.14))], t)
        toe = float(track([(0, 48), (0.18, 34), (0.5, 12)], t))
        pose.leg(side, V(0.098 * side, av.ANKLE[1] - ankle[0], ankle[1]), rot("x", toe))
    return pose


def land(t):
    """Absorbs the impact and settles exactly into the first idle frame."""
    k = float(track([(0, 0.35), (0.09, 1.0), (0.18, 0.80), (LAND, 0.0)], t))
    pose = Pose(hips=(0.5 + 17 * k, 0, 0), offset=(0, 0.004 + 0.055 * k, -0.0055 - 0.155 * k), spine=(0.4 + 9 * k, 0, 0), chest=(-0.6 + 5 * k, 0, 0),
                neck=(1.0 - 6 * k, 0, 0), head=(0.4 + 0.5 * math.sin(0.8) - 12 * k, 3.0 * math.sin(0.5), 0.8 * math.sin(1.2)))
    for side in (1, -1):
        pose.arm(side, 2 + 0.8 * math.sin(-0.5) + 8 * k, -7.5 + 27 * k, 11 + math.sin(-0.9) + 34 * k, 10, 4)
        ankle, foot = foot_contact(side, 0.012 * side, 0.104, 0)
        pose.leg(side, ankle, foot, knee_out=0.12 * k)
    return pose


CLIPS = {"Idle": (idle, IDLE), "Walk": (walk, WALK), "Run": (run, RUN), "Jump": (jump, JUMP), "Land": (land, LAND)}


def animate(names=tuple(CLIPS)):
    arm = bpy.data.objects["DeveloperAvatar"]
    scene = bpy.context.scene
    scene.render.fps = FPS
    arm.animation_data_create()
    for name in names:
        solve, length = CLIPS[name]
        old = bpy.data.actions.get(name)
        if old:
            bpy.data.actions.remove(old)
        action = bpy.data.actions.new(name)
        action.use_fake_user = True
        arm.animation_data.action = action
        REACH.clear()
        last, count = {}, round(length * FPS)
        for i in range(count + 1):
            apply(arm, solve(i / FPS), i, last)
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for key in curve.keyframe_points:
                            key.interpolation = "LINEAR"
        print(f"{name}: {count / FPS:.3f} s, leg reach max {max(REACH):.3f} min {min(REACH):.3f}")
    show("Idle", 0)


def show(name, frame=0):
    arm = bpy.data.objects["DeveloperAvatar"]
    action = bpy.data.actions[name]
    arm.animation_data.action = action
    if action.slots:
        arm.animation_data.action_slot = action.slots[0]
    bpy.context.scene.frame_end = int(action.frame_range[1])
    bpy.context.scene.frame_set(frame)


def foot_slide(name, speed, stance_only=0.003):
    """Largest ground-contact drift in m/s: how far the lowest sole points depart from the ground speed."""
    arm = bpy.data.objects["DeveloperAvatar"]
    show(name)
    rows = []
    for side in "LR":
        rest = arm.data.bones["foot." + side].matrix_local
        sole = [rest.inverted() @ Vector((av.ANKLE[0] * (1 if side == "L" else -1), av.ANKLE[1] + y, 0)) for y in (0.062, -0.118)]
        last = None
        for i in range(int(bpy.data.actions[name].frame_range[1]) + 1):
            bpy.context.scene.frame_set(i)
            now = [arm.pose.bones["foot." + side].matrix @ c for c in sole]
            if last:
                for a, b in zip(last, now):
                    if a.z < stance_only and b.z < stance_only:
                        rows.append(abs((b.y - a.y) * FPS - speed))
            last = now
    return round(max(rows), 3), round(sum(rows) / len(rows), 3), len(rows)


def export(path):
    """Joins copies of the parts into one skinned mesh and writes the staged GLB. The editable parts stay as they are."""
    if os.path.basename(path) in ca.ORIGINALS:
        raise RuntimeError("Original model files are protected: " + str(path))
    av.preview_shading(False)
    show("Idle", 0)
    arm = bpy.data.objects["DeveloperAvatar"]
    copies = []
    for part in av.PARTS:
        c = part.copy()
        c.data = part.data.copy()
        bpy.context.scene.collection.objects.link(c)
        copies.append(c)
    bpy.ops.object.select_all(action="DESELECT")
    for c in copies:
        c.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    body = copies[0]
    body.name = body.data.name = "DeveloperAvatarMesh"
    body.data.color_attributes.active_color = body.data.color_attributes["Color"]
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", use_selection=True, export_yup=True, export_apply=False, export_animations=True,
        export_animation_mode="ACTIONS", export_force_sampling=True, export_optimize_animation_size=True, export_skins=True, export_influence_nb=4,
        export_def_bones=False, export_image_format="NONE", export_texcoords=True, export_normals=True, export_vertex_color="ACTIVE",
        export_all_vertex_colors=False, export_cameras=False, export_lights=False, export_extras=False, export_rest_position_armature=True)
    body.data.calc_loop_triangles()
    zs = [v.co.z for v in body.data.vertices]
    info = {"glb": os.path.basename(path), "bytes": os.path.getsize(path), "triangles": len(body.data.loop_triangles), "vertices": len(body.data.vertices),
            "height": round(max(zs), 4), "lowest": round(min(zs), 4), "bones": len(arm.data.bones), "materials": [m.name for m in body.data.materials]}
    bpy.data.objects.remove(body)
    av.preview_shading(True)
    print("CODEARENA_EXPORT_REPORT " + json.dumps(info))
    return info


if __name__ == "__main__" and "--" in sys.argv:
    out = sys.argv[sys.argv.index("--") + 1:]
    ca.new_scene("CodeArena_Avatar")
    av.build_meshes()
    build()
    animate()
    export(out[0])
    if len(out) > 1:
        ca.save_blend(out[1])
