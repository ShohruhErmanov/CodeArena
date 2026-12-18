"""CodeArena developer avatar v2: original sculpted character, modelling part.

Run inside Blender (MCP) with scripts/blender and scripts/blender/lib on sys.path:
    import developer_avatar_v2 as av; av.build_meshes()
Rig, clips and export live in developer_avatar_rig.py.

Metres, origin between the feet, faces -Y in Blender (+Z in three.js). +X is the character's left (.L).
"""
import math

import bpy
import numpy as np

import ca_lib as ca
from ca_sdf import (V, chain, cone, ell, field_normals, gradient, occlusion, points, profile, rbox, rot, set_normals, smax,
                    smin, smoothstep, surface, unit)

MATERIALS = {
    # slot: base colour, metalness, roughness, emission. Names are the app's recolouring contract.
    "Skin": ("#d9a07a", 0.0, 0.58, 0),
    "Hair": ("#2b211c", 0.0, 0.62, 0),
    "Hoodie": ("#26365c", 0.0, 0.86, 0),
    "Pants": ("#1b2130", 0.0, 0.8, 0),
    "Shoes": ("#e8ecf4", 0.0, 0.55, 0),
    "Gear": ("#1a202c", 0.15, 0.55, 0),
    "Accent": ("#3d8bff", 0.0, 0.4, 1.6),
    "Eyes": ("#ffffff", 0.0, 0.12, 0),
}

# ------------------------------------------------------------------ landmarks (left side, metres)
HEAD = V(0, 0.0, 1.668)  # eye line
# The arms are sculpted REST_ARM degrees from vertical so the armpits stay open; the clips lower them.
REST_ARM = 40
SHOULDER = V(0.166, 0.012, 1.402)
ARM = unit(V(math.sin(math.radians(REST_ARM)), 0.0, -math.cos(math.radians(REST_ARM))))
ELBOW = SHOULDER + ARM * 0.275
FORE = unit(V(math.sin(math.radians(REST_ARM - 3)), -0.16, -math.cos(math.radians(REST_ARM - 3))))
WRIST = ELBOW + FORE * 0.25
HIP = V(0.092, 0.006, 0.915)
KNEE = V(0.099, -0.004, 0.505)
ANKLE = V(0.102, 0.014, 0.092)
TOE_OUT = 7

# Hand frame: d along the fingers, w towards the thumb (forward), n out of the palm (towards the body).
HD = unit(FORE + V(-0.02, 0.06, 0))
HW = unit(V(0, -1, 0) - HD * (V(0, -1, 0) @ HD))
HN = np.cross(HW, HD)
if HN[0] > 0:
    HN = -HN


def hand_point(d, w, n):
    return WRIST + HD * d + HW * w + HN * n


def fold(p):
    """Left-side coordinates for shapes that are modelled once and mirrored."""
    return np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]])


# ------------------------------------------------------------------ head
SKULL_C, SKULL_R = V(0, 0.014, 0.034), V(0.0765, 0.096, 0.083)
EYE_C = V(0.0315, -0.0705, 0.0)
EYE_R = 0.0158


def head_base(q):
    d = ell(q, SKULL_C, SKULL_R)
    d = smin(d, cone(q, (0, -0.026, -0.018), (0, -0.056, -0.082), 0.060, 0.030), 0.05)
    d = smin(d, cone(q, (0.048, 0.004, -0.050), (0.016, -0.060, -0.093), 0.020, 0.018), 0.035)
    d = smin(d, ell(q, (0.026, -0.044, -0.050), (0.030, 0.030, 0.034)), 0.03)
    d = smin(d, ell(q, (0.040, -0.054, -0.020), (0.021, 0.019, 0.017)), 0.035)
    return smin(d, ell(q, (0, -0.076, -0.095), (0.019, 0.014, 0.014)), 0.02)


def lip_curve(q):
    return q[:, 2] + 0.0600 - 2.6 * q[:, 0] ** 2


def lip_width(q):
    """1 in the middle of the mouth, 0 at its corners."""
    return np.clip(1 - (q[:, 0] / 0.0250) ** 2, 0, 1) ** 0.8


def almond(e):
    """Eye opening in eye-local coordinates: two circles that meet at the corners."""
    tilt = e[:, 2] - 0.10 * e[:, 0]
    half, up, low = 0.0150, 0.0058, 0.0046
    ru, rl = (half**2 + up**2) / (2 * up), (half**2 + low**2) / (2 * low)
    return np.maximum(np.hypot(e[:, 0], tilt + ru - up) - ru, np.hypot(e[:, 0], tilt - rl + low) - rl), tilt


def head_sdf(p):
    q = fold(p - HEAD)
    d = head_base(q)
    # brow ridge, eye sockets
    d = smin(d, cone(q, (0.010, -0.0855, 0.021), (0.050, -0.066, 0.021), 0.0095, 0.009), 0.022)
    d = smax(d, -ell(q, (0.0325, -0.0965, 0.001), (0.0195, 0.0155, 0.0125)), 0.014)
    # nose: bridge, tip, wings, nostrils
    nose = cone(q, (0, -0.084, 0.012), (0, -0.1070, -0.0280), 0.0072, 0.0090)
    nose = smin(nose, ell(q, (0.0098, -0.0985, -0.0325), (0.0078, 0.0105, 0.0068)), 0.008)
    d = smin(d, nose, 0.013)
    d = smax(d, -ell(q, (0.0058, -0.1035, -0.0405), (0.0034, 0.0055, 0.0042)), 0.004)
    # mouth: muzzle, lips, parting line, groove under the lower lip
    d = smin(d, ell(q, (0, -0.070, -0.060), (0.026, 0.022, 0.020)), 0.018)
    curve = lip_curve(q)
    lip_x = lip_width(q)
    front = smoothstep(-0.055, -0.075, q[:, 1])
    upper = np.exp(-(((curve - 0.0052) / 0.0046) ** 2)) * 0.0036
    lower = np.exp(-(((curve + 0.0062) / 0.0052) ** 2)) * 0.0046
    parting = np.exp(-((curve / 0.0021) ** 2)) * 0.0028
    under = np.exp(-(((curve + 0.0165) / 0.006) ** 2)) * 0.0022
    d = d - front * lip_x * (upper + lower - parting - under)
    # eyelids: a shell over the eyeball, opened by the almond, with a crease above
    e = q - EYE_C
    d = smin(d, np.linalg.norm(e, axis=1) - (EYE_R + 0.0021), 0.006)
    opening, tilt = almond(e)
    d = smax(d, -np.maximum(opening, e[:, 1] + 0.003), 0.0016)
    crease = np.exp(-(((opening - 0.0042) / 0.0012) ** 2)) * (tilt > 0) * smoothstep(0, -0.01, e[:, 1])
    d = d + 0.0007 * crease * (np.abs(e[:, 0]) < 0.02)
    # ears: tilted bowl with a rim and a lobe
    er = (q - V(0.0775, 0.016, -0.006)) @ (rot("z", -24) @ rot("x", -8))
    ear = ell(er, (0, 0, 0), (0.0085, 0.0185, 0.0315))
    ear = smax(ear, -ell(er, (0.0075, -0.003, 0.002), (0.0075, 0.0120, 0.022)), 0.003)
    ear = smin(ear, ell(er, (0.001, -0.004, -0.0245), (0.006, 0.0095, 0.010)), 0.006)
    d = smin(d, ear, 0.006)
    # neck down into the hood
    d = smin(d, cone(q, (0, 0.020, -0.055), (0, 0.030, -0.215), 0.0485, 0.057), 0.028)
    return smax(d, HEAD[2] - 0.205 - p[:, 2], 0.004)


# ------------------------------------------------------------------ hair
# Hairline height (z, from the eye line) by depth y: forehead, temple, sideburn, over the ear, nape.
HAIRLINE = np.array([(-0.12, 0.066), (-0.085, 0.064), (-0.062, 0.052), (-0.048, 0.030), (-0.036, 0.004), (-0.030, -0.016),
                     (-0.014, -0.018), (-0.006, 0.012), (0.018, 0.030), (0.036, 0.012), (0.044, -0.030), (0.062, -0.058),
                     (0.12, -0.064)])


def hairline(x, y):
    return np.interp(y, HAIRLINE[:, 0], HAIRLINE[:, 1]) - 0.35 * np.maximum(np.abs(x) - 0.055, 0) * (y < -0.04)


def hair_locks():
    """Textured crop: locks flow forwards from the crown and end in an uneven, lifted fringe swept slightly to one side."""
    rng = np.random.default_rng(11)
    locks = []
    for tilt in (4, 17, 30, 43, 56, 68):  # degrees from the top of the head
        count = max(3, round(19 * math.sin(math.radians(tilt)) + 2))
        for i in range(count):
            turn = math.tau * (i + 0.5 * (tilt % 2)) / count + rng.uniform(-0.12, 0.12)
            u = V(math.sin(math.radians(tilt)) * math.cos(turn), math.sin(math.radians(tilt)) * math.sin(turn), math.cos(math.radians(tilt)))
            root = SKULL_C + u * SKULL_R
            if root[2] < hairline(root[0], root[1]) + 0.004 or (tilt > 60 and root[1] > 0.0):
                continue
            front = float(smoothstep(-0.005, -0.065, root[1]))
            length, lift = rng.uniform(0.034, 0.046) + rng.uniform(-0.006, 0.010) * front, rng.uniform(0.006, 0.010) + rng.uniform(0.006, 0.013) * front
            lean = rng.uniform(-0.25, 0.45)
            path, steps = [], 4
            for k in range(steps):
                t = k / (steps - 1)
                normal = unit(u / SKULL_R)
                path.append(SKULL_C + u * SKULL_R + normal * (0.002 + lift * math.sin(math.pi * (0.10 + 0.66 * t))))
                flow = V(0.30 + lean * (0.4 + 0.6 * front), -0.95 + 0.15 * front, 0.0) + V(0.9 * u[0], 0.25 * u[1], -0.35) * (1 - front) * 0.6
                flow -= normal * (flow @ normal)
                u = unit(u + unit(flow) * length / (steps - 1) / SKULL_R)
            locks.append((path, [0.0080, 0.0100, 0.0078, 0.0026]))
    return locks


LOCKS = hair_locks()


def hair_sdf(p):
    q = p - HEAD
    qa = fold(q)
    cap = ell(q, SKULL_C, SKULL_R) - (0.0045 + 0.0055 * smoothstep(0.02, 0.09, q[:, 2]))
    line = hairline(q[:, 0], q[:, 1])
    d = smax(cap, (line - q[:, 2]) * 0.75, 0.005)
    for path, radii in LOCKS:
        near = np.linalg.norm(q - path[1], axis=1) < 0.075
        if near.any():
            e = np.full(len(q), 1.0)
            e[near] = chain(q[near], path, radii)
            d = np.where(near, smin(d, e, 0.0030), d)
    return smax(d, -ell(qa, (0.080, 0.016, -0.008), (0.016, 0.021, 0.034)), 0.004)  # clear of the ears


def brow_sdf(p):
    return chain(fold(p - HEAD), [V(0.0140, -0.0945, 0.0205), V(0.027, -0.0915, 0.0235), V(0.039, -0.0830, 0.0240),
                                  V(0.0500, -0.0712, 0.0190)], [0.0030, 0.0036, 0.0030, 0.0012])


# ------------------------------------------------------------------ hoodie
TORSO = profile([(0.905, 0.157, 0.112, 0.006), (0.950, 0.158, 0.113, 0.006), (0.972, 0.176, 0.126, 0.006),
                 (1.05, 0.177, 0.126, 0.004), (1.15, 0.170, 0.119, 0.004), (1.26, 0.178, 0.122, 0.004),
                 (1.35, 0.180, 0.124, 0.008), (1.42, 0.156, 0.108, 0.014), (1.47, 0.116, 0.088, 0.020), (1.505, 0.080, 0.074, 0.024)])
COLLAR = [V(0, -0.088, 1.452), V(0.040, -0.074, 1.468), V(0.074, -0.030, 1.494), V(0.084, 0.030, 1.512), V(0.062, 0.082, 1.512),
          V(0, 0.104, 1.508)]


def sleeve(q):
    d = cone(q, SHOULDER, ELBOW, 0.063, 0.053)
    cuff = WRIST - FORE * 0.012
    d = smin(d, cone(q, ELBOW, cuff - FORE * 0.052, 0.053, 0.047), 0.02)
    # wrinkles: rings on the inside of the elbow, looser stacking above the cuff
    t = (q - ELBOW) @ FORE
    inner = smoothstep(0.03, -0.03, q[:, 1] - ELBOW[1])
    rings = np.sin(t * 2 * np.pi / 0.030 + 14 * q[:, 1]) * np.exp(-((t / 0.055) ** 2)) * (0.35 + 0.65 * inner)
    stack = np.sin((t - 0.16) * 2 * np.pi / 0.024 + 9 * q[:, 1]) * np.exp(-(((t - 0.165) / 0.035) ** 2))
    d = d - 0.0030 * rings - 0.0022 * stack
    return smin(d, cone(q, cuff - FORE * 0.045, cuff, 0.0355, 0.0335), 0.008)


def hoodie_sdf(p):
    q = fold(p)
    d = TORSO(p)
    angle = np.arctan2(p[:, 0], -(p[:, 1] - 0.006))
    waist = np.sin((p[:, 2] - 1.0) * 2 * np.pi / 0.040 + 1.6 * np.sin(angle * 3 + 0.6)) * np.exp(-(((p[:, 2] - 1.015) / 0.040) ** 2))
    d = d - 0.0030 * waist
    # diagonal tension folds from the armpit to the chest
    diagonal = np.sin((q[:, 2] * 0.8 + q[:, 0] * 0.9) * 2 * np.pi / 0.050)
    d = d - 0.0022 * diagonal * np.exp(-(((q[:, 0] - 0.135) / 0.045) ** 2) - (((q[:, 2] - 1.275) / 0.060) ** 2))
    # kangaroo pocket: raised panel with slanted openings
    edge = 0.112 - np.maximum(p[:, 2] - 1.035, 0) * 0.62
    panel = np.minimum(np.minimum(edge - q[:, 0], p[:, 2] - 0.985), 1.128 - p[:, 2])
    d = d - 0.0060 * smoothstep(-0.002, 0.006, panel) * (p[:, 1] < 0)
    d = smin(d, sleeve(q), 0.034)
    # hood: thick rolled collar and the bag resting on the back
    hood = chain(q, COLLAR, [0.0165, 0.0185, 0.0225, 0.0270, 0.0300, 0.0320])
    bag = ell(q, (0, 0.112, 1.452), (0.112, 0.046, 0.078), rot("x", 14))
    hood = smin(hood, bag - 0.0030 * np.sin(q[:, 2] * 2 * np.pi / 0.045 + 10 * q[:, 0]), 0.020)
    d = smin(d, hood, 0.012)
    return smax(d, -cone(p, (0, 0.016, 1.60), (0, 0.030, 1.42), 0.058, 0.060), 0.006)


# ------------------------------------------------------------------ trousers
PELVIS = profile([(0.80, 0.150, 0.098, 0.010), (0.86, 0.158, 0.106, 0.010), (0.93, 0.150, 0.104, 0.008), (0.985, 0.142, 0.098, 0.006)])


def pants_sdf(p):
    q = fold(p)
    z = p[:, 2]
    cuff = ANKLE + V(0, -0.002, 0.052)
    leg = cone(q, HIP + V(-0.004, 0.004, -0.02), KNEE + V(0, 0.002, 0.02), 0.083, 0.063)
    leg = smin(leg, cone(q, KNEE + V(0, 0.004, 0.01), cuff + V(0, 0.002, 0.012), 0.063, 0.052), 0.03)
    knee = np.sin((z - KNEE[2]) * 2 * np.pi / 0.036 + 16 * q[:, 0]) * np.exp(-(((z - KNEE[2]) / 0.055) ** 2))
    stack = np.sin((z - 0.18) * 2 * np.pi / 0.030 + 14 * q[:, 1]) * np.exp(-(((z - 0.185) / 0.040) ** 2))
    leg = leg - 0.0028 * knee - 0.0040 * stack
    leg = smin(leg, cone(q, cuff + V(0, 0.002, 0.004), cuff + V(0, 0.004, -0.028), 0.043, 0.041), 0.008)
    d = smin(PELVIS(p), leg, 0.030)
    # cargo pockets on the outer thigh
    pocket = rbox(q, (0.153, 0.010, 0.690), (0.020, 0.052, 0.075), 0.010, rot("y", -2.5))
    flap = rbox(q, (0.156, 0.010, 0.752), (0.021, 0.055, 0.019), 0.007, rot("y", -2.5))
    return smin(smin(d, pocket, 0.006), flap, 0.002)


# ------------------------------------------------------------------ shoes
FOOT_M = rot("z", TOE_OUT)
LACES = (-0.060, -0.074, -0.088, -0.102)


def foot_local(p):
    return (p - V(ANKLE[0], ANKLE[1], 0)) @ FOOT_M


def sole_outline(q):
    s = q.copy()
    s[:, 2] = 0
    d = cone(s, (0, 0.040, 0), (0.001, -0.040, 0), 0.0345, 0.0345)
    d = smin(d, cone(s, (0.001, -0.040, 0), (0.003, -0.120, 0), 0.0345, 0.0465), 0.02)
    return smin(d, cone(s, (0.003, -0.120, 0), (-0.003, -0.158, 0), 0.0465, 0.0400), 0.02) - 0.004


def toe_spring(q):
    return 0.010 * smoothstep(-0.12, -0.20, q[:, 1]) + 0.004 * smoothstep(0.045, 0.075, q[:, 1])


def sole_sdf(p):
    q = foot_local(p)
    return smax(sole_outline(q), np.abs(q[:, 2] - toe_spring(q) - 0.0165) - 0.0165, 0.007)


def upper_sdf(p):
    q = foot_local(p)
    d = cone(q, (0, 0.040, 0.050), (0, -0.030, 0.062), 0.0355, 0.0370)
    d = smin(d, cone(q, (0, -0.030, 0.062), (0.002, -0.112, 0.042), 0.0370, 0.0400), 0.03)
    d = smin(d, cone(q, (0.002, -0.112, 0.042), (-0.002, -0.158, 0.038), 0.0400, 0.0335), 0.02)
    d = smin(d, cone(q, (0, 0.012, 0.070), (0, 0.016, 0.112), 0.0440, 0.0465), 0.018)
    d = smin(d, cone(q, (0, -0.034, 0.096), (0, -0.042, 0.124), 0.0180, 0.0150, flat=(0, 1, 0.4), ratio=0.45), 0.008)
    d = smax(d, -cone(q, (0, 0.012, 0.100), (0, 0.016, 0.140), 0.0375, 0.0400), 0.004)
    d = d - 0.0016 * shoe_overlay(q)
    return smax(d, 0.022 - q[:, 2], 0.004)


def shoe_overlay(q):
    """1 on the stitched side panel, heel counter and toe cap."""
    side = smoothstep(0.003, -0.001, np.abs(q[:, 1] + 0.030 - 0.45 * (q[:, 2] - 0.05)) - 0.018) * (q[:, 2] < 0.088)
    heel = smoothstep(0.048, 0.052, q[:, 1] - 0.25 * (q[:, 2] - 0.05)) * (q[:, 2] < 0.090)
    toe = smoothstep(-0.134, -0.138, q[:, 1])
    return np.maximum(side, np.maximum(heel, toe))


def lace_sdf(y):
    """A lace across the instep, resting on the upper."""
    def top(x, yy):
        z = np.linspace(0.04, 0.13, 400)
        local = np.column_stack([np.full(400, x), np.full(400, yy), z])
        return z[np.nonzero(upper_sdf(local @ FOOT_M.T + V(ANKLE[0], ANKLE[1], 0)) < 0)[0].max()]
    pts = [V(x, y + 4 * x * x, top(x, y + 4 * x * x) + 0.0010) for x in (-0.020, -0.010, 0, 0.010, 0.020)]

    def f(p):
        return chain(foot_local(p), pts, [0.0030] * 5, 0.002)
    return f


def sole_line_sdf(p):
    """Thin light line round the side of the sole."""
    q = foot_local(p)
    d = smax(np.abs(sole_sdf(p)) - 0.0012, np.abs(q[:, 2] - toe_spring(q) - 0.0205) - 0.0022, 0.0008)
    return np.where(sole_outline(q) > -0.004, d, 0.01)


# ------------------------------------------------------------------ hand
def finger(p, base, lengths, radii, curls, spread):
    """Three phalanges curling towards the palm; spread leans the finger towards the thumb side."""
    pts, angle, side = [base], 0.0, math.radians(spread)
    for length, curl in zip(lengths, curls):
        angle += math.radians(curl)
        pts.append(pts[-1] + (math.cos(angle) * (HD * math.cos(side) + HW * math.sin(side)) + math.sin(angle) * HN) * length)
    return chain(p, pts, radii, 0.003)


# width across the palm, start along the palm, length scale, spread in degrees, first-joint curl
FINGERS = ((0.0285, 0.084, 0.95, 3, 14), (0.0098, 0.089, 1.05, 1, 18), (-0.0088, 0.086, 0.98, -2, 22), (-0.0265, 0.078, 0.78, -6, 26))


def hand_sdf(p):
    palm = cone(p, hand_point(0.012, 0.0, 0), hand_point(0.072, 0.0015, 0.002), 0.0290, 0.0375, flat=HN, ratio=0.40)
    palm = smin(palm, ell(p, hand_point(0.030, 0.022, 0.009), (0.015, 0.015, 0.022), np.column_stack([HN, HW, HD])), 0.014)
    d = None
    for w, start, scale, spread, curl in FINGERS:
        f = finger(p, hand_point(start, w, 0.001), [0.034 * scale, 0.023 * scale, 0.018 * scale],
                   [0.0092, 0.0084, 0.0077, 0.0064], [curl, 26, 18], spread)
        d = f if d is None else smin(d, f, 0.0015)
    d = smin(palm, d, 0.007)
    thumb = [hand_point(0.022, 0.026, 0.010), hand_point(0.050, 0.050, 0.016), hand_point(0.077, 0.058, 0.021), hand_point(0.099, 0.058, 0.025)]
    d = smin(d, chain(p, thumb, [0.0150, 0.0112, 0.0098, 0.0074], 0.003), 0.010)
    return smin(d, cone(p, WRIST - FORE * 0.045, hand_point(0.014, 0, 0), 0.0265, 0.0270, flat=HN, ratio=0.78), 0.016)


def watch_parts():
    """Smart watch on the left wrist: band and case, then the lit screen."""
    c, m = hand_point(0.017, 0, 0), np.column_stack([HN, HW, HD])

    def band(p):
        q = (p - c) @ m
        ring = np.abs(cone(p, c - HD * 0.05, c + HD * 0.05, 0.0275, 0.0275, flat=HN, ratio=0.80)) - 0.0016
        case = rbox(q, (-0.0240, 0, 0), (0.0050, 0.0150, 0.0165), 0.0035)
        return smin(smax(ring, np.abs(q[:, 2]) - 0.0095, 0.002), case, 0.002)

    def screen(p):
        return rbox((p - c) @ m, (-0.0288, 0, 0), (0.0012, 0.0095, 0.0110), 0.001)
    return band, screen


# ------------------------------------------------------------------ backpack
PACK = V(0, 0.195, 1.235)


def pack_sdf(p):
    d = rbox(p, PACK, (0.140, 0.062, 0.195), 0.045)
    d = smin(d, rbox(p, PACK + V(0, 0.058, -0.065), (0.112, 0.030, 0.100), 0.022), 0.008)
    zip_line = np.abs(p[:, 2] - (PACK[2] + 0.088 - 0.25 * np.maximum(p[:, 1] - PACK[1], 0)))
    d = d + 0.0030 * np.exp(-((zip_line / 0.0035) ** 2)) * (p[:, 1] > PACK[1] - 0.03)
    handle = chain(fold(p), [PACK + V(0, -0.028, 0.222), PACK + V(0.026, -0.028, 0.216), PACK + V(0.034, -0.028, 0.190)], [0.0065] * 3, 0.004)
    return smin(d, handle, 0.004)


def torso_only(p):
    return smin(TORSO(p), cone(fold(p), SHOULDER, SHOULDER + ARM * 0.05, 0.063, 0.061), 0.034)


def strap_path():
    """Shoulder strap laid on the hoodie, from the pack top over the shoulder and back under the arm."""
    raw = [V(0.072, 0.150, 1.415), V(0.088, 0.085, 1.455), V(0.100, 0.020, 1.475), V(0.105, -0.050, 1.440), V(0.108, -0.095, 1.375),
           V(0.114, -0.112, 1.300), V(0.128, -0.104, 1.225), V(0.152, -0.070, 1.160), V(0.170, -0.010, 1.120), V(0.160, 0.065, 1.090),
           V(0.118, 0.140, 1.080)]
    pts = []
    for a, b in zip(raw[:-1], raw[1:]):
        pts += [a, (a + b) / 2]
    pts = np.array(pts + [raw[-1]])
    for _ in range(3):
        pts[1:-1] = 0.5 * pts[1:-1] + 0.25 * (pts[:-2] + pts[2:])
    for _ in range(6):
        step = (torso_only(pts) - 0.002)[:, None] * field_normals(torso_only, pts, 0.0008)
        pts[2:-1] -= step[2:-1]
    return pts, field_normals(torso_only, pts, 0.0008)


# ------------------------------------------------------------------ mesh assembly
PARTS = []


def body_sdf(p):
    """Everything at once, for ambient occlusion."""
    q = fold(p)
    d = np.minimum(np.minimum(head_sdf(p), hair_sdf(p)), np.minimum(hoodie_sdf(p), pants_sdf(p)))
    d = np.minimum(d, np.minimum(hand_sdf(q), np.minimum(upper_sdf(q), sole_sdf(q))))
    return np.minimum(d, pack_sdf(p))


def paint(obj, colors):
    rgba = np.ones((len(colors), 4))
    rgba[:, :3] = colors
    attribute = obj.data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    attribute.data.foreach_set("color", rgba.ravel())
    obj.data.color_attributes.active_color = attribute


def finish(obj, slot, tint=None, ao=0.75):
    """Assigns the material and bakes occlusion and tints into the vertex colour (multiplied by the base colour)."""
    obj.data.materials.clear()
    obj.data.materials.append(avatar_material(slot))
    co = points(obj)
    n = np.empty(len(co) * 3)
    obj.data.vertices.foreach_get("normal", n)
    shade = np.clip(1 - ao * (1 - occlusion(body_sdf, co, n.reshape(-1, 3))), 0.25, 1) if ao else np.ones(len(co))
    paint(obj, shade[:, None] * (tint(co) if tint else np.ones((1, 3))))
    PARTS.append(obj)
    return obj


def mirrored(obj):
    """Right-hand copy with flipped winding, normals and colours."""
    normals = {}
    for poly in obj.data.polygons:
        for i in poly.loop_indices:
            normals[(poly.index, obj.data.loops[i].vertex_index)] = tuple(obj.data.corner_normals[i].vector)
    twin = obj.copy()
    twin.data = obj.data.copy()
    twin.name = obj.name.replace("_L", "_R")
    bpy.context.scene.collection.objects.link(twin)
    twin.data.vertices.foreach_set("co", (points(twin) * V(-1, 1, 1)).ravel())
    twin.data.flip_normals()
    out = [None] * len(twin.data.loops)
    for poly in twin.data.polygons:
        for i in poly.loop_indices:
            x, y, z = normals[(poly.index, twin.data.loops[i].vertex_index)]
            out[i] = (-x, y, z)
    twin.data.update()
    twin.data.normals_split_custom_set(out)
    twin.data.color_attributes.active_color = twin.data.color_attributes["Color"]
    PARTS.append(twin)
    return twin


def avatar_material(slot):
    name = "CA_Avatar_" + slot
    m = bpy.data.materials.get(name)
    if m:
        return m
    color, metal, rough, glow = MATERIALS[slot]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = ca.rgb(color)
    p.inputs["Metallic"].default_value, p.inputs["Roughness"].default_value = metal, rough
    if glow:
        p.inputs["Emission Color"].default_value = ca.rgb(color)
        p.inputs["Emission Strength"].default_value = glow
    m.use_backface_culling = True
    m.diffuse_color = ca.rgb(color)
    return m


def preview_shading(on):
    """Shows the vertex colours in Blender renders; switch off before export so the GLB keeps plain factors."""
    for slot in MATERIALS:
        m = bpy.data.materials.get("CA_Avatar_" + slot)
        if not m:
            continue
        nt = m.node_tree
        p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        for n in [n for n in nt.nodes if n.type in {"MIX", "VERTEX_COLOR"}]:
            nt.nodes.remove(n)
        if on:
            vc = nt.nodes.new("ShaderNodeVertexColor")
            vc.layer_name = "Color"
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            mix.inputs[0].default_value = 1
            a, b = [i for i in mix.inputs if i.type == "RGBA"]
            a.default_value = p.inputs["Base Color"].default_value
            nt.links.new(vc.outputs["Color"], b)
            nt.links.new(next(o for o in mix.outputs if o.type == "RGBA"), p.inputs["Base Color"])


# ------------------------------------------------------------------ tints (multiply the slot colour)
def skin_tint(p):
    """Lips, warm cheeks, nose and ears, dark lash line. Works on any of the five skin tones."""
    q = fold(p - HEAD)
    x = q[:, 0]
    t = np.ones((len(p), 3))
    lips = smoothstep(0.0012, -0.0012, np.abs(lip_curve(q) - 0.0002) - 0.0105 * lip_width(q) ** 0.7) * (q[:, 1] < -0.066)
    t *= 1 - lips[:, None] * V(0.14, 0.36, 0.34)
    cheek = np.exp(-(((x - 0.043) / 0.017) ** 2) - (((q[:, 2] + 0.027) / 0.015) ** 2)) * (q[:, 1] < -0.03)
    nose = np.exp(-((x / 0.012) ** 2) - (((q[:, 2] + 0.029) / 0.011) ** 2)) * (q[:, 1] < -0.095)
    ear = smoothstep(0.074, 0.080, x)
    t *= 1 - np.clip(0.8 * cheek + 0.7 * nose + 0.7 * ear, 0, 1)[:, None] * V(0.02, 0.15, 0.14)
    e = q - EYE_C
    lash = (np.linalg.norm(e, axis=1) < EYE_R + 0.0030) & (e[:, 1] < -0.004) & (e[:, 2] > 0.0015)
    t[lash] *= 0.30
    return t


def hand_tint(p):
    tip = smoothstep(0.112, 0.130, (p - WRIST) @ HD)
    return 1 - tip[:, None] * V(0.02, 0.12, 0.10)


def hoodie_tint(p):
    q = fold(p)
    rib = ((p[:, 2] < 0.958) & (q[:, 0] < 0.2)) | ((((q - WRIST) @ FORE) > -0.056) & (q[:, 0] > 0.2))
    return np.where(rib, 0.78, 1.0)[:, None] * np.ones((1, 3))


def pants_tint(p):
    return np.where(p[:, 2] < 0.152, 0.8, 1.0)[:, None] * np.ones((1, 3))


def shoe_tint(p):
    q = foot_local(fold(p))
    return 1 - shoe_overlay(q)[:, None] * V(0.62, 0.56, 0.46)


def hair_tint(p):
    return (0.95 + 0.75 * smoothstep(1.70, 1.79, p[:, 2]))[:, None] * np.ones((1, 3))


# ------------------------------------------------------------------ hand-built pieces
def new_object(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.update()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def eye_mesh():
    """Eyeball cap with sclera, limbal ring, iris and pupil as vertex colours."""
    rings = [(0.0, "p"), (0.10, "p"), (0.165, "p"), (0.175, "i"), (0.30, "i"), (0.385, "l"), (0.425, "s"), (0.65, "s"), (0.95, "s"),
             (1.30, "s"), (1.60, "s")]
    colors = {"p": (0.010, 0.010, 0.012), "i": (0.115, 0.060, 0.028), "l": (0.030, 0.018, 0.012), "s": (0.64, 0.63, 0.62)}
    seg, offsets, cols, faces = 18, [], [], []
    for a, key in rings:
        for i in range(seg):
            b = i * math.tau / seg
            offsets.append((math.sin(a) * math.cos(b), -math.cos(a), math.sin(a) * math.sin(b)))
            cols.append(colors[key])
    for j in range(len(rings) - 1):
        for i in range(seg):
            a, b = j * seg + i, j * seg + (i + 1) % seg
            faces.append((a + seg, b + seg, b, a) if j else (a + seg, b + seg, a))
    offsets = np.array(offsets) * EYE_R
    center = HEAD + EYE_C
    obj = new_object("Eye_L", center + offsets, faces)
    set_normals(obj, lambda p: np.linalg.norm(p - center, axis=1) - EYE_R)
    obj.data.materials.append(avatar_material("Eyes"))
    lid_shadow = 1 - 0.45 * smoothstep(0.001, 0.0075, offsets[:, 2])
    paint(obj, np.array(cols) * lid_shadow[:, None])
    PARTS.append(obj)
    mirrored(obj)


def ribbon(name, pts, normals, width, thickness, slot):
    tangent = np.gradient(pts, axis=0)
    side = np.cross(tangent, normals)
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    section = [(-1, 0), (-0.86, 1), (0.86, 1), (1, 0)]
    verts = [p + s * u * width / 2 + n * v * thickness for p, n, s in zip(pts, normals, side) for u, v in section]
    faces = [(j * 4 + i, j * 4 + i + 4, j * 4 + i + 5, j * 4 + i + 1) for j in range(len(pts) - 1) for i in range(3)]
    obj = new_object(name, verts, faces)
    middle = obj.data.polygons[(len(pts) // 2) * 3 + 1]
    if np.array(middle.normal) @ normals[len(pts) // 2] < 0:
        obj.data.flip_normals()
    return finish(obj, slot, ao=0.4)


def logo_sdf(strokes):
    """Raised strokes of the </> mark lying on the chest."""
    def f(p):
        q = p * V(1, 0, 1)
        d = np.full(len(p), 1.0)
        for a, b in strokes:
            d = np.minimum(d, cone(q, (a[0], 0, a[1]), (b[0], 0, b[1]), 0.0026))
        return smax(d, np.abs(hoodie_sdf(p)) - 0.0012, 0.0006)
    return f


def cord_sdf(p):
    return chain(fold(p), [V(0.030, -0.100, 1.452), V(0.032, -0.119, 1.425), V(0.034, -0.1245, 1.375), V(0.035, -0.1235, 1.322)],
                 [0.0030, 0.0030, 0.0030, 0.0038])


def unwrap():
    """One 0..1 UV layout per material slot. Mirrored parts share the layout of their left twin."""
    slots = {}
    for obj in PARTS:
        obj.data.uv_layers.new(name="UVMap")
        if not obj.name.endswith("_R"):
            slots.setdefault(obj.data.materials[0].name, []).append(obj)
    for objs in slots.values():
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objs:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(88), island_margin=0.004, area_weight=0.5)
        bpy.ops.object.mode_set(mode="OBJECT")
    for twin in (o for o in PARTS if o.name.endswith("_R")):
        source = bpy.data.objects[twin.name[:-1] + "L"].data
        uv = {(poly.index, source.loops[i].vertex_index): tuple(source.uv_layers[0].data[i].uv) for poly in source.polygons for i in poly.loop_indices}
        for poly in twin.data.polygons:
            for i in poly.loop_indices:
                twin.data.uv_layers[0].data[i].uv = uv[(poly.index, twin.data.loops[i].vertex_index)]


def face_importance(p):
    face = smoothstep(-0.02, -0.06, p[:, 1]) * smoothstep(1.55, 1.575, p[:, 2]) * smoothstep(1.735, 1.70, p[:, 2])
    q = fold(p - HEAD)
    eye = smoothstep(0.034, 0.020, np.linalg.norm(q - EYE_C, axis=1))
    mouth = smoothstep(0.036, 0.022, np.linalg.norm((q - V(0, -0.092, -0.060)) * V(0.9, 0.6, 1.3), axis=1))
    return 0.10 + 0.40 * face + 0.4 * np.maximum(eye, mouth) + 0.25 * (q[:, 0] > 0.074)


def build_meshes(only=None):
    PARTS.clear()

    def want(key):
        return only is None or key in only
    if want("head"):
        finish(surface("Head", head_sdf, (-0.10, -0.125, 1.455), (0.10, 0.125, 1.80), 0.0014, 4900, face_importance, 0.0005), "Skin", skin_tint, 0.6)
        eye_mesh()
        finish(surface("Hair", hair_sdf, (-0.11, -0.13, 1.58), (0.11, 0.135, 1.83), 0.0018, 2560), "Hair", hair_tint, 0.6)
        mirrored(finish(surface("Brow_L", lambda p: smax(brow_sdf(p), -p[:, 0], 0.001), (0.005, -0.105, 1.675), (0.06, -0.06, 1.70), 0.0008, 120,
                                normal_e=0.0003), "Hair", ao=0))
    if want("top"):
        finish(surface("Hoodie", hoodie_sdf, (-0.52, -0.19, 0.89), (0.52, 0.20, 1.57), 0.0035, 4600), "Hoodie", hoodie_tint)
        x, z, s = 0.058, 1.272, 0.013
        for i, side in enumerate((-1, 1)):
            strokes = [((x + side * 0.010, z + s), (x + side * 0.024, z)), ((x + side * 0.024, z), (x + side * 0.010, z - s))]
            lo, hi = sorted((x + side * 0.004, x + side * 0.030))
            finish(surface(f"Logo_{i}", logo_sdf(strokes), (lo, -0.15, z - 0.02), (hi, -0.06, z + 0.02), 0.0009, 80, normal_e=0.0003), "Accent", ao=0)
        mirrored(finish(surface("Cord_L", cord_sdf, (0.02, -0.145, 1.30), (0.045, -0.085, 1.47), 0.0010, 110, normal_e=0.0004), "Shoes", ao=0.4))
        mirrored(finish(surface("Hand_L", hand_sdf, hand_point(0.062, 0.012, 0.018) - 0.125, hand_point(0.062, 0.012, 0.018) + 0.125, 0.0016, 1150, normal_e=0.0006), "Skin", hand_tint, 0.7))
        band, screen = watch_parts()
        lo, hi = WRIST - 0.045, WRIST + 0.045
        finish(surface("Watch", band, lo, hi, 0.0014, 300, normal_e=0.0004), "Gear", ao=0.4)
        finish(surface("Watch_Screen", screen, lo, hi, 0.0009, 40, normal_e=0.0003), "Accent", ao=0)
    if want("pack"):
        finish(surface("Backpack", pack_sdf, (-0.16, 0.10, 1.02), (0.16, 0.30, 1.47), 0.003, 1100), "Gear")
        pts, n = strap_path()
        mirrored(ribbon("Strap_L", pts, n, 0.036, 0.009, "Gear"))
        z = PACK[2] - 0.005
        finish(surface("Pack_Strip", lambda p: smax(np.abs(pack_sdf(p)) - 0.0016, rbox(p, (0, 0.28, z), (0.075, 0.04, 0.0045), 0.002), 0.001),
                       (-0.09, 0.26, z - 0.01), (0.09, 0.30, z + 0.01), 0.0012, 90, normal_e=0.0004), "Accent", ao=0)
    if want("legs"):
        finish(surface("Pants", pants_sdf, (-0.21, -0.14, 0.10), (0.21, 0.15, 1.0), 0.0035, 2300), "Pants", pants_tint)
        lo, hi = (0.02, -0.21, -0.005), (0.20, 0.11, 0.145)
        mirrored(finish(surface("ShoeUpper_L", upper_sdf, lo, hi, 0.0018, 1150), "Shoes", shoe_tint))
        mirrored(finish(surface("Sole_L", sole_sdf, lo, hi, 0.0022, 360), "Shoes"))
        for i, y in enumerate(LACES):
            mirrored(finish(surface(f"Lace{i}_L", lace_sdf(y), (0.05, -0.13, 0.05), (0.17, 0.01, 0.13), 0.0011, 70, normal_e=0.0004), "Shoes", ao=0.4))
        mirrored(finish(surface("SoleLine_L", sole_line_sdf, lo, hi, 0.0011, 340, normal_e=0.0004), "Accent", ao=0))
    unwrap()
    total = 0
    for o in PARTS:
        o.data.calc_loop_triangles()
        total += len(o.data.loop_triangles)
    print("TRIANGLES", total, {o.name: len(o.data.loop_triangles) for o in PARTS if not o.name.endswith("_R")})
