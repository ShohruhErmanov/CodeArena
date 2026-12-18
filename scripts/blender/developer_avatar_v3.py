"""CodeArena developer avatar v3: the same character as v2, split into modules that can be swapped.

    npm run asset:avatar-v3
    npm run asset:avatar-lite     # the same modules with about a third of the triangles, for the Low tier

Writes two staged GLBs on the same skeleton:
    developer-avatar-v3.glb   Body plus the default modules and the five clips
    avatar-wardrobe.glb       the other choices, without clips; the app loads it only when one is picked
The lite build writes developer-avatar-lite.glb and avatar-wardrobe-lite.glb.
One mesh node per module, named <slot>_<choice> (src/features/avatar/customization/wardrobe.ts has the same list).
Shapes shared with v2 come from developer_avatar_v2.py; only what differs is here.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [p for p in (HERE, os.path.join(HERE, "lib")) if p not in sys.path]

import bpy
import numpy as np

import ca_lib as ca
import developer_avatar_rig as rig
import developer_avatar_v2 as av
from ca_sdf import V, chain, cone, ell, rbox, rot, smax, smin, smoothstep, surface

HEAD, fold = av.HEAD, av.fold

# module: name prefixes of the parts it is made of
BASE = {
    "Body": ("Head", "Eye", "Brow", "Hand", "Pants", "Shoe", "Sole", "Lace"),
    "Hair_crop": ("Hair",),
    "Top_hoodie": ("Hoodie", "Logo", "Cord"),
    "Watch_smart": ("Watch",),
    "Backpack_classic": ("Backpack", "Pack", "Strap"),
}
WARDROBE = {
    "Hair_buzz": ("Buzz",),
    "Hair_curls": ("Curls",),
    "Hair_bob": ("Bob",),
    "Hair_bun": ("Bun",),
    "Top_tee": ("Tee", "Arm"),
    "Top_jacket": ("Jacket",),
    "Glasses_round": ("RoundGlasses",),
    "Glasses_square": ("SquareGlasses",),
}

# ------------------------------------------------------------------ body
v2_head = av.head_sdf


def head_sdf(p):
    """The neck goes further down than in v2: a T-shirt does not cover it the way the hood does."""
    q = p - HEAD
    return smin(v2_head(p), smax(cone(q, (0, 0.027, -0.165), (0, 0.032, -0.235), 0.0545, 0.0600), -0.255 - q[:, 2], 0.003), 0.010)


# ------------------------------------------------------------------ hair
def scalp(q, lift):
    """Skull grown by lift, cut at the v2 hairline."""
    return smax(ell(q, av.SKULL_C, av.SKULL_R) - lift, (av.hairline(q[:, 0], q[:, 1]) - q[:, 2]) * 0.75, 0.004)


def off_ears(d, q):
    return smax(d, -ell(fold(q), (0.080, 0.016, -0.008), (0.016, 0.021, 0.034)), 0.004)


def buzz_sdf(p):
    q = p - HEAD
    edge = 0.0022 * np.sin(q[:, 0] * 310 + 2 * np.sin(q[:, 1] * 170)) + 0.0016 * np.sin(q[:, 1] * 420)
    return off_ears(smax(ell(q, av.SKULL_C, av.SKULL_R) - 0.0024, (av.hairline(q[:, 0], q[:, 1]) + 0.004 + edge - q[:, 2]) * 0.75, 0.0015), q)


def curl_centres():
    """Evenly spread curls of uneven size, smaller towards the hairline."""
    rng = np.random.default_rng(5)
    out, count = [], 330
    for i in range(count):
        z = 1 - 2 * (i + 0.5) / count
        a = i * math.pi * (3 - math.sqrt(5))
        u = V(math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z)
        root = av.SKULL_C + u * av.SKULL_R
        height = root[2] - av.hairline(root[0], root[1])
        if height < 0.002:
            continue
        full = float(smoothstep(0.0, 0.05, height))
        radius = rng.uniform(0.0105, 0.0150) * (0.72 + 0.38 * full)
        out.append((root + u * (0.003 + 0.017 * full + rng.uniform(-0.003, 0.004)), radius))
    return out


CURLS = curl_centres()


def curls_sdf(p):
    q = p - HEAD
    d = scalp(q, 0.006 + 0.010 * smoothstep(0.0, 0.07, q[:, 2]))
    for c, r in CURLS:
        near = np.abs(q - c).max(axis=1) < r + 0.012
        if near.any():
            d[near] = smin(d[near], np.linalg.norm(q[near] - c, axis=1) - r, 0.0022)
    return off_ears(d, q)


def bob_sdf(p):
    """Chin-length bob with a side parting; the strands run from the parting down to the ends."""
    q = p - HEAD
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    top = ell(q, (0, 0.016, 0.036), (0.0895, 0.1085, 0.0945))
    fall = cone(q, (0, 0.026, 0.010), (0, 0.030, -0.090), 0.0885, 0.0965, flat=(0, 1, 0), ratio=0.98)
    d = smin(top, fall, 0.030)
    # ends: cut slightly lower towards the face, turned in
    d = smax(d, -0.104 - 0.22 * np.maximum(-y, 0) - z, 0.012)
    arc = np.arctan2(y - 0.020, np.abs(x - 0.018) + 0.028) * 0.092
    wave = 0.0035 * np.sin(z * 2 * np.pi / 0.11)
    d = d + 0.0013 * np.sin((arc + wave) * 2 * np.pi / 0.0115) + 0.0009 * np.sin((arc + wave) * 2 * np.pi / 0.0270 + 1.3)
    parting = smoothstep(0.0055, 0.0, np.abs(x - 0.018)) * smoothstep(0.060, 0.030, y) * (z > 0.05)
    d = d + 0.0030 * parting
    # face and throat stay free
    d = smax(d, -rbox(q, (0, -0.125, -0.062), (0.0600, 0.087, 0.117), 0.040), 0.010)
    return smax(d, -rbox(q, (0, -0.060, -0.120), (0.0560, 0.090, 0.075), 0.030), 0.010)


BUN = V(0, 0.102, 0.099)


def bun_sdf(p):
    """Hair combed back into a bun."""
    q = p - HEAD
    d = scalp(q, 0.0060 + 0.0035 * smoothstep(0.0, 0.09, q[:, 2]))
    arc = np.arctan2(q[:, 0], q[:, 2] + 0.030) * 0.088
    d = d + 0.0011 * np.sin(arc * 2 * np.pi / 0.0100) * smoothstep(-0.075, -0.035, q[:, 1]) * smoothstep(-0.005, 0.040, q[:, 2])
    d = off_ears(d, q)
    b = (q - BUN) @ rot("x", -42)
    turn = np.arctan2(b[:, 1], b[:, 0])
    ball = ell(b, (0, 0, 0), (0.0400, 0.0400, 0.0330)) + 0.0020 * np.sin(5 * turn + np.linalg.norm(b[:, :2], axis=1) * 150)
    return smin(d, ball, 0.006)


def new_hair_tint(p):
    return (0.72 + 0.28 * smoothstep(1.64, 1.79, p[:, 2]))[:, None] * np.ones((1, 3))


# ------------------------------------------------------------------ T-shirt and bare arms
SLEEVE_END = av.SHOULDER + av.ARM * 0.170


def neckline_height(y):
    return 1.460 + 0.32 * y


NECKLINE = [V(0.0625 * math.sin(a), 0.030 - 0.0640 * math.cos(a), neckline_height(0.030 - 0.0640 * math.cos(a))) for a in np.linspace(0, math.pi, 9)]


def upper_body(p):
    """The hoodie's torso with a natural slope from the neck to the shoulder instead of the bulk under the hood."""
    return smin(av.TORSO(p), cone(fold(p), (0.050, 0.024, 1.436), (0.152, 0.013, 1.406), 0.053, 0.0600), 0.016)


def cut_neck(d, p):
    """Opens the cloth round the neck, above the neckline only."""
    ring = np.hypot(p[:, 0], p[:, 1] - 0.030) - 0.0635
    return smax(d, -np.maximum(ring, neckline_height(p[:, 1]) - p[:, 2]), 0.003)


def neck_hole(p, grow=0.0):
    return cone(p, (0, 0.016, 1.60), (0, 0.030, 1.42), 0.0585 + grow, 0.0595 + grow)


def tee_sdf(p):
    q = fold(p)
    d = upper_body(p)
    z = p[:, 2]
    # straight hem instead of the hoodie's rib
    d = smin(d, smax(ell(p, (0, 0.006, 0.960), (0.176, 0.126, 0.30)), np.abs(z - 0.955) - 0.062, 0.006), 0.012)
    side = smoothstep(0.06, 0.15, q[:, 0])
    d = d - 0.0030 * side * np.sin((z * 0.9 + 0.25 * np.abs(p[:, 1])) * 2 * np.pi / 0.070) * smoothstep(1.24, 1.10, z) * smoothstep(0.90, 0.96, z)
    diagonal = np.sin((z * 0.8 + q[:, 0] * 0.9) * 2 * np.pi / 0.052)
    d = d - 0.0022 * diagonal * np.exp(-(((q[:, 0] - 0.135) / 0.045) ** 2) - (((z - 1.275) / 0.060) ** 2))
    arm = smax(cone(q, av.SHOULDER, SLEEVE_END + av.ARM * 0.02, 0.063, 0.0640), (q - SLEEVE_END) @ av.ARM, 0.004)
    d = smin(d, arm, 0.030)
    inside = smax(cone(q, SLEEVE_END - av.ARM * 0.030, SLEEVE_END + av.ARM * 0.05, 0.0590, 0.0590), (SLEEVE_END - av.ARM * 0.030 - q) @ av.ARM, 0.002)
    d = smax(d, -inside, 0.002)
    return smin(cut_neck(d, p), chain(q, NECKLINE, [0.0062] * len(NECKLINE), 0.002), 0.002)


def arm_sdf(p):
    """Bare arm from inside the sleeve to the wrist, where the hand takes over."""
    q = fold(p)
    d = cone(q, av.SHOULDER + av.ARM * 0.110, av.ELBOW, 0.0445, 0.0375)
    d = smin(d, ell(q, av.SHOULDER + av.ARM * 0.165 + V(0, -0.006, 0), (0.044, 0.046, 0.085), rot("y", -av.REST_ARM)), 0.02)
    d = smin(d, cone(q, av.ELBOW, av.ELBOW + av.FORE * 0.080, 0.0375, 0.0395), 0.02)
    d = smin(d, cone(q, av.ELBOW + av.FORE * 0.080, av.WRIST - av.FORE * 0.018, 0.0395, 0.0272, flat=av.HN, ratio=0.86), 0.02)
    return smax(d, (av.SHOULDER + av.ARM * 0.105 - q) @ av.ARM, 0.003)


def tee_tint(p):
    ring = chain(fold(p), NECKLINE, [0.0062] * len(NECKLINE), 0.002) < 0.0030
    return np.where(ring, 0.74, 1.0)[:, None] * np.ones((1, 3))


def soften_hem(obj):
    """
    The few vertices on the edge of the hem belong to the front and to the dark underside.
    They get the light and the direction of the front, so the edge does not show as spots.
    """
    z = av.points(obj)[:, 2]
    edge = (z > 0.8935) & (z < 0.905)
    colors = obj.data.color_attributes["Color"].data
    rgba = np.empty(len(colors) * 4)
    colors.foreach_get("color", rgba)
    rgba = rgba.reshape(-1, 4)
    rgba[:, :3] = np.maximum(rgba[:, :3], np.where(edge, 0.90, np.where(z < 0.905, 0.72, 0.0))[:, None])
    colors.foreach_set("color", rgba.ravel())
    normals = np.empty((len(z), 3))
    for loop, corner in zip(obj.data.loops, obj.data.corner_normals):
        normals[loop.vertex_index] = corner.vector
    normals[edge, 2] = 0
    normals /= np.linalg.norm(normals, axis=1, keepdims=True)
    obj.data.normals_split_custom_set_from_vertices(normals)
    return obj


# ------------------------------------------------------------------ jacket
COLLAR = [V(0.010, -0.066, 1.456), V(0.040, -0.052, 1.466), V(0.066, -0.014, 1.486), V(0.070, 0.032, 1.498), V(0.048, 0.076, 1.504), V(0, 0.092, 1.504)]
CUFF = av.WRIST - av.FORE * 0.012


def jacket_sleeve(q):
    d = cone(q, av.SHOULDER, av.ELBOW, 0.0630, 0.0560)
    d = smin(d, cone(q, av.ELBOW, CUFF - av.FORE * 0.058, 0.0560, 0.0510), 0.02)
    t = (q - av.ELBOW) @ av.FORE
    d = d - 0.0026 * np.sin(t * 2 * np.pi / 0.038 + 10 * q[:, 1]) * np.exp(-((t / 0.060) ** 2))
    return smin(d, cone(q, CUFF - av.FORE * 0.050, CUFF, 0.0365, 0.0340), 0.010)


def collar_sdf(q):
    """Stand-up collar, open at the zip."""
    low = chain(q, COLLAR, [0.0095] * 6, 0.004)
    high = chain(q, [c + V(0.0015, -0.002, 0.026) for c in COLLAR], [0.0080] * 6, 0.004)
    return smin(low, high, 0.018)


def welt(p):
    """1 on the slanted pocket welts."""
    q = fold(p)
    x, z = q[:, 0] - 0.104, p[:, 2] - 1.085
    along, across = z * 0.92 + x * 0.39, x * 0.92 - z * 0.39
    return smoothstep(0.0105, 0.0075, np.abs(across)) * smoothstep(0.054, 0.050, np.abs(along)) * (p[:, 1] < -0.02)


def jacket_sdf(p):
    q = fold(p)
    z = p[:, 2]
    d = upper_body(p) - 0.0020
    # blouson: the body swells above the rib
    angle = np.arctan2(p[:, 0], -(p[:, 1] - 0.006))
    d = d - 0.0075 * np.exp(-(((z - 1.010) / 0.032) ** 2)) - 0.0022 * np.sin(angle * 13) * np.exp(-(((z - 0.992) / 0.022) ** 2))
    d = smin(d, jacket_sleeve(q), 0.032)
    # raised storm flap over the zip
    flap = smoothstep(0.0185, 0.0150, q[:, 0]) * (p[:, 1] < -0.02) * smoothstep(0.952, 0.958, z)
    d = d - 0.0024 * flap + 0.0040 * np.exp(-((q[:, 0] / 0.0030) ** 2)) * (p[:, 1] < -0.02)
    d = d - 0.0036 * welt(p)
    d = smin(d, collar_sdf(q), 0.010)
    return smax(d, -neck_hole(p, 0.001), 0.003)


def jacket_tint(p):
    q = fold(p)
    rib = ((p[:, 2] < 0.962) & (q[:, 0] < 0.2)) | ((((q - av.WRIST) @ av.FORE) > -0.058) & (q[:, 0] > 0.2))
    shade = np.where(rib, 0.62, 1.0 - 0.30 * welt(p))
    return np.where(collar_sdf(q) < 0.0012, 0.74, shade)[:, None] * np.ones((1, 3))


def zip_sdf(p):
    """Lit zip line in the groove of the flap."""
    return smax(np.abs(jacket_sdf(p) - 0.0004) - 0.0016, smax(np.abs(p[:, 0]) - 0.0022, np.abs(p[:, 2] - 1.211) - 0.249, 0.0005), 0.0006)


# ------------------------------------------------------------------ glasses
LENS = V(0.0325, -0.1035, -0.0015)
LENS_M = rot("z", 9)


def glasses_sdf(outline, top):
    """Frame without lenses: rims, bridge and arms that go over the ears."""
    def f(p):
        q = fold(p - HEAD)
        e = (q - LENS) @ LENS_M
        rim = np.hypot(outline(e[:, 0], e[:, 2]), e[:, 1]) - 0.0019
        bridge = chain(q, [V(0, -0.1085, top), V(0.0060, -0.1080, top - 0.0005), V(0.0125, -0.1060, top - 0.0030)], [0.0018] * 3)
        arm = chain(q, [LENS + LENS_M @ V(0.0215, 0.001, top), V(0.0665, -0.0800, 0.0090), V(0.0800, -0.0420, 0.0115), V(0.0835, 0.0040, 0.0120),
                        V(0.0820, 0.0230, 0.0060), V(0.0800, 0.0330, -0.0080)], [0.0022, 0.0021, 0.0019, 0.0019, 0.0018, 0.0016], 0.002)
        return smin(smin(rim, bridge, 0.0015), arm, 0.0015)
    return f


def round_outline(u, w):
    return np.hypot(u, w) - 0.0215


def square_outline(u, w):
    half, r = (0.0235, 0.0165), 0.0070
    a, b = np.abs(u) - half[0] + r, np.abs(w + 0.0005) - half[1] + r
    return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r


# ------------------------------------------------------------------ assembly
def shade_with(*shapes):
    return lambda p: np.minimum.reduce([s(p) for s in shapes])


def hand(p):
    return av.hand_sdf(fold(p))


def shoes(p):
    return np.minimum(av.upper_sdf(fold(p)), av.sole_sdf(fold(p)))


# Occlusion is baked per module, only from shapes that are there whatever else is worn.
NEIGHBOURS = (
    (("Head",), shade_with(head_sdf, av.TORSO)),
    (("Hair",), shade_with(head_sdf, av.hair_sdf)),
    (("Buzz",), shade_with(head_sdf, buzz_sdf)),
    (("Curls",), shade_with(head_sdf, curls_sdf)),
    (("Bob",), shade_with(head_sdf, bob_sdf)),
    (("Bun",), shade_with(head_sdf, bun_sdf)),
    (("Hand",), shade_with(hand, av.pants_sdf)),
    (("Pants", "Shoe", "Sole", "Lace"), shade_with(av.pants_sdf, av.TORSO, shoes, hand)),
    (("Hoodie", "Cord", "Watch"), shade_with(head_sdf, av.hoodie_sdf, av.pants_sdf, hand)),
    (("Tee", "Arm"), shade_with(head_sdf, tee_sdf, arm_sdf, av.pants_sdf, hand)),
    (("Jacket",), shade_with(head_sdf, jacket_sdf, av.pants_sdf, hand)),
    (("Backpack", "Pack", "Strap"), shade_with(av.pack_sdf, av.TORSO)),
)
v2_finish = av.finish


def finish(obj, slot, tint=None, ao=0.75):
    av.body_sdf = next((f for prefixes, f in NEIGHBOURS if obj.name.startswith(prefixes)), av.TORSO)
    return v2_finish(obj, slot, tint, ao)


rig.WEIGHTS = (
    ("Buzz", rig.only("head")), ("Curls", rig.only("head")), ("Bob", rig.only("head")), ("Bun", rig.only("head")),
    ("RoundGlasses", rig.only("head")), ("SquareGlasses", rig.only("head")),
    ("Tee", rig.w_hoodie), ("Arm", rig.w_hoodie), ("Jacket", rig.w_hoodie),
) + rig.WEIGHTS


# Share of the triangles a part keeps in the lite build. The face is what the customizer shows up close.
LITE = (
    (("Head",), 0.54), (("Buzz",), 1.0),  # the thinnest shell: coarser, the scalp shows through
    (("Hair", "Curls", "Bob", "Bun"), 0.42), (("RoundGlasses", "SquareGlasses"), 0.62), (("Hand",), 0.32), (("Shoe", "SoleLine", "Watch"), 0.34),
    (("Lace", "Cord", "Logo", "Tee_Logo", "Pack_Strip", "Jacket_Zip", "Brow"), 0.40),
)


def lite_surface(name, f, lo, hi, voxel, triangles, *rest, **named):
    """The same shape meshed coarser. Normals and occlusion are still taken from the exact shape."""
    share = next((s for prefixes, s in LITE if name.startswith(prefixes)), 0.38)
    return surface(name, f, lo, hi, voxel, round(triangles * share), *rest, **named)


def build_extras(want=lambda name: True):
    av.PARTS.clear()
    hair_lo, hair_hi = (-0.125, -0.145, 1.535), (0.125, 0.155, 1.86)
    for name, f, voxel, triangles in (("Buzz", buzz_sdf, 0.0018, 900), ("Curls", curls_sdf, 0.0018, 4200), ("Bob", bob_sdf, 0.0018, 3000),
                                      ("Bun", bun_sdf, 0.0018, 2200)):
        if want(name):
            finish(av.surface(name, f, hair_lo, hair_hi, voxel, triangles), "Hair", new_hair_tint, 0.6)
    if want("Tee"):
        soften_hem(finish(av.surface("Tee", tee_sdf, (-0.36, -0.19, 0.87), (0.36, 0.20, 1.55), 0.0032, 3600), "Hoodie", tee_tint))
        arm = av.surface("Arm_L", lambda p: smax(arm_sdf(p), -p[:, 0], 0.001), (0.19, -0.13, 0.98), (0.47, 0.09, 1.36), 0.0022, 800)
        av.mirrored(finish(arm, "Skin", ao=0.6))
        s, x, z = 0.017, 0.0, 1.300  # the mark sits larger, in the middle of the chest
        for i, side in enumerate((-1, 1)):
            strokes = [((x + side * 0.016, z + s), (x + side * 0.034, z)), ((x + side * 0.034, z), (x + side * 0.016, z - s))]
            lo, hi = sorted((x + side * 0.008, x + side * 0.042))
            finish(av.surface(f"Tee_Logo_{i}", flat_logo(strokes), (lo, -0.16, z - 0.026), (hi, -0.06, z + 0.026), 0.0010, 90, normal_e=0.0003), "Accent", ao=0)
        finish(av.surface("Tee_Logo_2", flat_logo([((-0.007, z - s), (0.007, z + s))]), (-0.014, -0.16, z - 0.026), (0.014, -0.06, z + 0.026), 0.0010, 60,
                       normal_e=0.0003), "Accent", ao=0)
    if want("Jacket"):
        finish(av.surface("Jacket", jacket_sdf, (-0.52, -0.19, 0.88), (0.52, 0.20, 1.57), 0.0032, 5200), "Hoodie", jacket_tint)
        finish(av.surface("Jacket_Zip", zip_sdf, (-0.008, -0.16, 0.95), (0.008, -0.02, 1.48), 0.0011, 220, normal_e=0.0004), "Accent", ao=0)
    for name, outline, top in (("RoundGlasses", round_outline, 0.0065), ("SquareGlasses", square_outline, 0.0090)):
        if want(name):
            finish(av.surface(name, glasses_sdf(outline, top), (-0.092, -0.118, HEAD[2] - 0.030), (0.092, 0.042, HEAD[2] + 0.026), 0.0010, 900,
                           normal_e=0.0003), "Gear", ao=0)
    av.unwrap()


def flat_logo(strokes):
    def f(p):
        q = p * V(1, 0, 1)
        d = np.full(len(p), 1.0)
        for a, b in strokes:
            d = np.minimum(d, cone(q, (a[0], 0, a[1]), (b[0], 0, b[1]), 0.0030))
        return smax(d, np.abs(tee_sdf(p)) - 0.0012, 0.0006)
    return f


def module_of(name):
    for module, prefixes in {**WARDROBE, **BASE}.items():
        if name.startswith(prefixes):
            return module
    raise KeyError(name)


def join_modules(modules):
    """One mesh per module, copied from the editable parts."""
    joined = []
    for module in modules:
        copies = []
        for part in av.PARTS:
            if module_of(part.name) == module:
                c = part.copy()
                c.data = part.data.copy()
                bpy.context.scene.collection.objects.link(c)
                copies.append(c)
        bpy.ops.object.select_all(action="DESELECT")
        for c in copies:
            c.select_set(True)
        bpy.context.view_layer.objects.active = copies[0]
        if len(copies) > 1:
            bpy.ops.object.join()
        body = copies[0]
        body.name = body.data.name = module
        body.data.color_attributes.active_color = body.data.color_attributes["Color"]
        joined.append(body)
    return joined


def export(path, modules, clips):
    av.preview_shading(False)
    rig.show("Idle", 0)
    arm = bpy.data.objects["DeveloperAvatar"]
    joined = join_modules(modules)
    bpy.ops.object.select_all(action="DESELECT")
    for body in joined:
        body.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", use_selection=True, export_yup=True, export_apply=False, export_animations=clips,
        export_animation_mode="ACTIONS", export_force_sampling=True, export_optimize_animation_size=True, export_skins=True, export_influence_nb=4,
        export_def_bones=False, export_image_format="NONE", export_texcoords=True, export_normals=True, export_vertex_color="ACTIVE",
        export_all_vertex_colors=False, export_cameras=False, export_lights=False, export_extras=False, export_rest_position_armature=True)
    triangles = {}
    for body in joined:
        body.data.calc_loop_triangles()
        triangles[body.name] = len(body.data.loop_triangles)
        bpy.data.objects.remove(body)
    av.preview_shading(True)
    return {"glb": os.path.basename(path), "bytes": os.path.getsize(path), "triangles": triangles}


def main(out_glb, out_blend=None, detail="full"):
    ca.new_scene("CodeArena_Avatar")
    if detail == "lite":
        av.surface = lite_surface
    av.head_sdf, av.finish = head_sdf, finish
    av.build_meshes()
    base = list(av.PARTS)
    build_extras()
    av.PARTS[:0] = base
    rig.build()
    rig.animate()
    reports = [export(out_glb, BASE, True), export(os.path.join(os.path.dirname(out_glb), "avatar-wardrobe-lite.glb" if detail == "lite" else "avatar-wardrobe.glb"), WARDROBE, False)]
    if out_blend:
        ca.save_blend(out_blend)
    print("CODEARENA_EXPORT_REPORT " + json.dumps(reports))


if __name__ == "__main__" and "--" in sys.argv:
    main(*sys.argv[sys.argv.index("--") + 1:][:3])
