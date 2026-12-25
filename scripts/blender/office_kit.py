"""Office furniture and moving parts shared by every company interior: one named node per piece.

    node scripts/blender/run-blender.mjs scripts/blender/office_kit.py .cache/assets/office-kit.glb assets-src/blender/office-kit.blend

Blender metres, front faces -Y (three.js +Z), origin on the floor under the middle unless noted. Materials come from
the shared library; the vertex colour is ambient occlusion baked with Cycles, so one copy can be lit in any room.
"""
import math
import random
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import ca_lib as ca

PIECES, HANGING = {}, set()
BLACK, STEEL, CHROME, OAK, WALNUT, WALL = "CA_Plastic", "CA_Metal", "CA_Chrome", "CA_Oak", "CA_Walnut", "CA_Wall"
CODE = ("CA_AccentCyan", "CA_AccentViolet", "CA_AccentEmerald", "CA_AccentWarm", "CA_Signage")


def piece(name, hanging=False):
    def wrap(fn):
        PIECES[name] = fn
        if hanging:
            HANGING.add(name)
        return fn
    return wrap


# ------------------------------------------------------------------ helpers
def b(k, x, y, z, w, d, h, mat, r=0.0, rot=0.0, seg=1, taper=(1, 1)):
    return k.box("Part", (x, y, z), (w, d, h), mat, bevel=r, rot_z=rot, segments=seg, taper=taper)


def soft(k, x, y, z, w, d, h, mat, r=0.05, rot=0.0):
    return b(k, x, y, z, w, d, h, mat, r, rot, 3)


def tip(obj, pivot, angle, axis="X"):
    """Turns a finished part about a point."""
    from mathutils import Matrix, Vector
    p = Matrix.Translation(Vector(pivot))
    obj.matrix_world = p @ Matrix.Rotation(angle, 4, axis) @ p.inverted() @ obj.matrix_world
    return obj


def face(k, x, y, z, w, h, mat):
    """Upright rectangle facing the front; z is its lower edge."""
    return k.mesh("Face", [(x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y, z + h), (x - w / 2, y, z + h)], [(0, 1, 2, 3)], mat)


def code(k, x, y, z, w, h, rng, rows=11):
    """An editor window: a gutter, indented coloured lines."""
    pitch = h * 0.86 / rows
    for i in range(rows):
        u = x - w * 0.44 + rng.choice((0, 0, 0.03, 0.06, 0.09))
        for _ in range(rng.choice((1, 2, 2, 3))):
            n = rng.uniform(0.03, 0.11)
            if u + n > x + w * 0.44:
                break
            face(k, u + n / 2, y, z + h * 0.92 - i * pitch - pitch * 0.4, n, pitch * 0.36, rng.choice(CODE))
            u += n + 0.012


def chart(k, x, y, z, w, h):
    for i, v in enumerate((0.25, 0.4, 0.34, 0.55, 0.62, 0.58, 0.8)):
        face(k, x - w * 0.36 + i * w * 0.12, y, z + h * 0.14, w * 0.07, h * 0.66 * v, "CA_AccentBlue" if i < 6 else "CA_AccentEmerald")
    face(k, x, y, z + h * 0.11, w * 0.84, h * 0.012, "CA_Signage")
    face(k, x - w * 0.2, y, z + h * 0.86, w * 0.42, h * 0.045, "CA_Signage")


def monitor(k, x, y, z, w=0.61, h=0.355, yaw=0.0, content=code, rng=None):
    from mathutils import Matrix, Vector
    before = len(k.parts)
    b(k, 0, 0, 0, w, 0.022, h, BLACK, 0.006)
    b(k, 0, 0.022, h * 0.25, w * 0.5, 0.025, h * 0.5, BLACK, 0.008)
    face(k, 0, -0.0125, 0.012, w - 0.016, h - 0.024, "CA_Screen")
    if content is code:
        code(k, 0, -0.0135, 0.012, w, h - 0.024, rng)
    elif content:
        content(k, 0, -0.0135, 0.012, w, h - 0.024)
    turn = Matrix.Translation(Vector((x, y, z))) @ Matrix.Rotation(yaw, 4, "Z")
    for part in k.parts[before:]:
        part.matrix_world = turn @ part.matrix_world


def castors(k, r, z=0.0, legs=5, mat=BLACK):
    for i in range(legs):
        a = i * math.tau / legs + 0.3
        k.tube("Leg", (0, 0, z + 0.11), (r * math.cos(a), r * math.sin(a), z + 0.075), 0.022, mat, r1=0.014, sides=6)
        c = (r * math.cos(a), r * math.sin(a))
        k.tube("Castor", (c[0] - 0.02 * math.sin(a), c[1] + 0.02 * math.cos(a), z + 0.03),
               (c[0] + 0.02 * math.sin(a), c[1] - 0.02 * math.cos(a), z + 0.03), 0.03, BLACK, sides=8)


def legs4(k, w, d, h, r, mat=BLACK, splay=0.0):
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.tube("Leg", (sx * (w / 2 + splay), sy * (d / 2 + splay), 0), (sx * w / 2, sy * d / 2, h), r * 0.8, mat, r1=r, sides=8)


def leaf(k, base, yaw, length, lean, width, mat):
    """One arching strap leaf, folded along its middle."""
    n, pts = 5, []
    for i in range(n + 1):
        t = i / n
        r, z = length * lean * t * (1 - 0.15 * t), length * (t - 0.42 * lean * t * t)
        half = width * math.sin(math.pi * min(1, 0.12 + 0.9 * t)) / 2
        c, s = math.cos(yaw), math.sin(yaw)
        for side, up in ((-half, 0.02), (0, 0), (half, 0.02)):
            pts.append((base[0] + r * c - side * s, base[1] + r * s + side * c, base[2] + z + up))
    faces = [(3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3) for i in range(n) for j in (0, 1)]
    k.mesh("Leaf", pts, faces, mat, smooth=True)


def pot(k, r, h, mat=WALL):
    k.lathe("Pot", [(0, 0), (r * 0.72, 0), (r * 0.8, 0.02), (r, h), (r - 0.03, h), (r - 0.05, h - 0.06), (0, h - 0.06)], mat, sides=20)
    k.lathe("Soil", [(0.0, h - 0.05), (r - 0.05, h - 0.05)][::-1], "CA_Bark", sides=12)


# ------------------------------------------------------------------ reception
@piece("reception-desk")
def reception_desk(k):
    # Fluted oak front, a floating stone counter, a lower desk behind it with the workstation.
    b(k, 0, -0.18, 0.1, 3.3, 0.36, 0.94, WALNUT, 0.01)
    b(k, 0, -0.14, 0, 3.2, 0.3, 0.1, BLACK)
    for i in range(54):
        b(k, -1.6 + i * 3.2 / 53, -0.375, 0.13, 0.034, 0.03, 0.86, OAK)
    b(k, 0, -0.24, 1.06, 3.5, 0.56, 0.05, "CA_Terrazzo", 0.012)
    b(k, 0, -0.33, 1.035, 3.36, 0.012, 0.016, "CA_LightPanel")
    b(k, 0, -0.372, 0.105, 3.2, 0.012, 0.018, "CA_LightPanel")
    for s in (-1, 1):
        b(k, s * 1.67, 0.1, 0, 0.05, 0.92, 1.06, WALNUT, 0.01)
    b(k, 0, 0.27, 0.71, 3.28, 0.62, 0.035, OAK, 0.006)
    for x in (-1.2, 1.25):
        b(k, x, 0.28, 0.06, 0.44, 0.52, 0.64, WALL, 0.008)
        for z in (0.27, 0.48):
            b(k, x, 0.545, z, 0.42, 0.012, 0.006, BLACK)
    rng = random.Random(3)
    for x in (0.22, 0.86):
        # The receptionist stands behind the desk (+Y): the screens face there.
        monitor(k, x, 0.16, 0.86, yaw=math.pi, content=code if x > 0.5 else chart, rng=rng)
        b(k, x, 0.13, 0.745, 0.22, 0.17, 0.012, BLACK, 0.004)
        k.tube("Stand", (x, 0.12, 0.75), (x, 0.13, 0.95), 0.016, BLACK, sides=8)
    keyboard(k, 0.5, 0.42, 0.745)
    b(k, -0.55, 0.3, 0.745, 0.3, 0.21, 0.02, "CA_Canvas", 0.004, 0.2)
    b(k, -1.25, -0.25, 1.11, 0.22, 0.16, 0.012, "CA_Banner", 0.003)
    k.lathe("Bell", [(0.045, 0), (0.045, 0.012), (0.036, 0.03), (0.012, 0.042), (0, 0.044)], CHROME, center=(1.25, -0.28, 1.11), sides=14)
    k.lathe("Vase", [(0, 0), (0.05, 0), (0.065, 0.07), (0.03, 0.16), (0.038, 0.2)], WALL, center=(-1.42, -0.22, 1.11), sides=14)
    for i in range(7):
        leaf(k, (-1.42, -0.22, 1.29), i * 0.9, 0.24, 0.55, 0.04, "CA_Leaves" if i % 2 else "CA_LeafTip")


def keyboard(k, x, y, z, rot=0.0):
    b(k, x, y, z, 0.36, 0.125, 0.018, BLACK, 0.004)
    for r in range(4):
        n = 12 if r < 3 else 0
        for i in range(n):
            b(k, x - 0.159 + i * 0.0289, y + 0.043 - r * 0.028, z + 0.018, 0.0245, 0.0235, 0.009, WALL if (i + r) % 9 else "CA_CanvasTeal", taper=(0.8, 0.8))
    for i, (u, w) in enumerate(((-0.13, 0.07), (0, 0.17), (0.13, 0.07))):
        b(k, x + u, y - 0.041, z + 0.018, w, 0.0235, 0.009, WALL, taper=(0.95, 0.8))


@piece("company-logo", hanging=True)
def company_logo(k):
    # The CodeArena brackets and the building's own name, standing off the wall.
    from arcade_words import NAME
    for s in (-1, 1):
        for up in (-1, 1):
            a, c = (s * 0.2, -0.05, 0.45), (s * 0.46, -0.05, 0.45 + up * 0.0)
            tipx = s * 0.46
            o = k.mesh("Bracket", [(s * 0.22, -0.08, 0.45 + up * 0.24), (s * 0.31, -0.08, 0.45 + up * 0.24), (tipx + s * 0.05, -0.08, 0.45), (tipx - s * 0.04, -0.08, 0.45),
                                   (s * 0.22, -0.03, 0.45 + up * 0.24), (s * 0.31, -0.03, 0.45 + up * 0.24), (tipx + s * 0.05, -0.03, 0.45), (tipx - s * 0.04, -0.03, 0.45)],
                       [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "CA_AccentCyan")
            fix_normals(o)
    b(k, 0, -0.055, 0.24, 0.05, 0.05, 0.42, "CA_Signage", rot=0)
    tip(k.parts[-1], (0, -0.055, 0.45), 0.3, "Y")
    k.text("Name", NAME, (0, -0.03, 0.0), 0.15, "CA_Signage", depth=0.03, resolution=2)


def fix_normals(obj):
    import bmesh
    m = bmesh.new()
    m.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(m, faces=m.faces)
    m.to_mesh(obj.data)
    m.free()


@piece("info-kiosk")
def info_kiosk(k):
    b(k, 0, 0, 0, 0.62, 0.42, 0.03, STEEL, 0.008)
    b(k, 0, 0.05, 0.03, 0.5, 0.09, 1.0, WALNUT, 0.01)
    body = b(k, 0, 0, 1.0, 0.72, 0.05, 0.62, BLACK, 0.012)
    parts = [body, face(k, 0, -0.026, 1.02, 0.69, 0.58, "CA_Screen")]
    for i in range(3):
        parts.append(face(k, -0.2, -0.0275, 1.42 - i * 0.15, 0.17, 0.09, ("CA_AccentBlue", "CA_AccentCyan", "CA_AccentWarm")[i]))
        for j in range(2):
            parts.append(face(k, 0.12, -0.0275, 1.465 - i * 0.15 - j * 0.035, 0.32 - 0.1 * j, 0.016, "CA_Signage"))
    for p in parts:
        tip(p, (0, 0, 1.0), -0.32)


@piece("entrance-mat")
def entrance_mat(k):
    b(k, 0, 0, 0, 2.5, 1.5, 0.012, "CA_Ink", 0.004)
    for i in range(24):
        b(k, 0, -0.69 + i * 0.06, 0.012, 2.4, 0.022, 0.003, "CA_Fabric")


@piece("rug")
def rug(k):
    b(k, 0, 0, 0, 3.0, 2.2, 0.012, "CA_Canvas", 0.004)
    b(k, 0, 0, 0.004, 2.84, 2.04, 0.0095, "CA_Banner")
    for i in range(5):
        b(k, -1.0 + i * 0.5, 0, 0.005, 0.03, 2.04, 0.0095, "CA_CanvasTeal")


# ------------------------------------------------------------------ seating
@piece("task-chair")
def task_chair(k):
    castors(k, 0.31)
    k.tube("Lift", (0, 0, 0.09), (0, 0, 0.42), 0.026, CHROME, sides=10)
    b(k, 0, 0.02, 0.4, 0.26, 0.24, 0.04, BLACK, 0.01)
    soft(k, 0, -0.02, 0.44, 0.5, 0.48, 0.075, "CA_Fabric", 0.035)
    # Mesh back in a frame, with a lumbar pad.
    back = [soft(k, 0, 0.245, 0.58, 0.46, 0.035, 0.52, BLACK, 0.016), soft(k, 0, 0.222, 0.64, 0.38, 0.03, 0.4, "CA_Fabric", 0.014),
            b(k, 0, 0.275, 0.4, 0.07, 0.025, 0.42, BLACK, 0.008)]
    for p in back:
        tip(p, (0, 0.24, 0.5), -0.13)
    for s in (-1, 1):
        b(k, s * 0.285, 0.05, 0.45, 0.03, 0.05, 0.2, BLACK, 0.006)
        soft(k, s * 0.285, -0.01, 0.645, 0.065, 0.25, 0.028, BLACK, 0.012)
        b(k, s * 0.2, 0.05, 0.43, 0.2, 0.05, 0.02, BLACK)


@piece("executive-chair")
def executive_chair(k):
    castors(k, 0.34, mat=CHROME)
    k.tube("Lift", (0, 0, 0.09), (0, 0, 0.42), 0.03, CHROME, sides=10)
    soft(k, 0, -0.02, 0.42, 0.56, 0.54, 0.12, "CA_Leather", 0.05)
    for i in range(4):
        tip(soft(k, 0, 0.27, 0.56 + i * 0.185, 0.54 - i * 0.02, 0.1, 0.18, "CA_Leather", 0.045), (0, 0.27, 0.5), -0.14)
    for s in (-1, 1):
        b(k, s * 0.31, 0.02, 0.46, 0.03, 0.07, 0.2, CHROME, 0.006)
        soft(k, s * 0.31, -0.02, 0.66, 0.075, 0.32, 0.04, "CA_Leather", 0.018)


@piece("meeting-chair")
def meeting_chair(k):
    legs4(k, 0.36, 0.34, 0.44, 0.014, OAK, 0.05)
    soft(k, 0, 0, 0.42, 0.5, 0.48, 0.07, "CA_Fabric", 0.032)
    tip(soft(k, 0, 0.225, 0.52, 0.48, 0.05, 0.36, "CA_Fabric", 0.024), (0, 0.22, 0.48), -0.15)
    for s in (-1, 1):
        tip(soft(k, s * 0.25, 0.08, 0.5, 0.04, 0.3, 0.16, "CA_Fabric", 0.018), (0, 0.1, 0.5), -0.05)


@piece("cafe-chair")
def cafe_chair(k):
    legs4(k, 0.32, 0.32, 0.44, 0.013, BLACK, 0.05)
    soft(k, 0, 0, 0.43, 0.42, 0.42, 0.035, OAK, 0.015)
    for s in (-1, 1):
        k.tube("Post", (s * 0.17, 0.18, 0.45), (s * 0.18, 0.25, 0.8), 0.011, BLACK, sides=6)
    tip(soft(k, 0, 0.23, 0.64, 0.42, 0.024, 0.18, OAK, 0.011), (0, 0.23, 0.64), -0.18)


@piece("armchair")
def armchair(k):
    legs4(k, 0.56, 0.54, 0.17, 0.016, WALNUT, 0.03)
    soft(k, 0, 0, 0.16, 0.74, 0.7, 0.1, "CA_CanvasTeal", 0.03)
    soft(k, 0, -0.03, 0.26, 0.56, 0.6, 0.15, "CA_CanvasTeal", 0.055)
    tip(soft(k, 0, 0.3, 0.26, 0.72, 0.15, 0.52, "CA_CanvasTeal", 0.06), (0, 0.3, 0.26), -0.2)
    for s in (-1, 1):
        soft(k, s * 0.335, -0.01, 0.2, 0.11, 0.64, 0.36, "CA_CanvasTeal", 0.045)


@piece("sofa")
def sofa(k):
    for sx in (-0.95, 0.95):
        for sy in (-0.32, 0.32):
            k.tube("Leg", (sx, sy, 0), (sx, sy, 0.13), 0.016, BLACK, sides=8)
    soft(k, 0, 0, 0.12, 2.16, 0.86, 0.14, "CA_Fabric", 0.035)
    for i in (-1, 0, 1):
        soft(k, i * 0.635, -0.05, 0.26, 0.63, 0.7, 0.17, "CA_Fabric", 0.055)
        tip(soft(k, i * 0.635, 0.27, 0.42, 0.62, 0.17, 0.38, "CA_Fabric", 0.065), (0, 0.27, 0.42), -0.18)
    soft(k, 0, 0.385, 0.14, 2.16, 0.1, 0.56, "CA_Fabric", 0.04)
    for s in (-1, 1):
        soft(k, s * 1.04, 0, 0.14, 0.16, 0.86, 0.46, "CA_Fabric", 0.05)
    tip(soft(k, -0.74, 0.1, 0.45, 0.4, 0.13, 0.38, "CA_CanvasWarm", 0.055), (-0.74, 0.1, 0.45), -0.42)
    tip(soft(k, 0.78, 0.1, 0.45, 0.4, 0.13, 0.38, "CA_Canvas", 0.055, 0.15), (0.78, 0.1, 0.45), -0.4)


# ------------------------------------------------------------------ tables and storage
@piece("coffee-table")
def coffee_table(k):
    b(k, 0, 0, 0.34, 1.1, 0.6, 0.035, WALNUT, 0.012, seg=2)
    b(k, 0, 0, 0.14, 0.96, 0.46, 0.018, OAK, 0.006)
    legs4(k, 0.98, 0.48, 0.34, 0.014)
    b(k, -0.25, 0.05, 0.375, 0.24, 0.31, 0.012, "CA_CanvasWarm", 0.003, 0.25)
    b(k, -0.24, 0.05, 0.387, 0.22, 0.29, 0.012, "CA_Banner", 0.003, 0.05)
    k.lathe("Bowl", [(0, 0.01), (0.05, 0), (0.11, 0.06), (0.105, 0.065), (0.045, 0.018), (0, 0.018)], WALL, center=(0.28, -0.02, 0.375), sides=18)


@piece("cafe-table")
def cafe_table(k):
    k.lathe("Foot", [(0, 0), (0.24, 0), (0.24, 0.012), (0.03, 0.03), (0.026, 0.72), (0.09, 0.735), (0, 0.735)], BLACK, sides=24)
    k.lathe("Top", [(0, 0.735), (0.36, 0.735), (0.375, 0.745), (0.375, 0.757), (0.365, 0.765), (0, 0.765)], "CA_Terrazzo", sides=32)
    mug(k, 0.12, 0.08, 0.765)
    mug(k, -0.16, -0.05, 0.765, "CA_CanvasWarm")


def mug(k, x, y, z, mat=WALL):
    k.lathe("Mug", [(0, 0), (0.034, 0), (0.038, 0.005), (0.04, 0.088), (0.035, 0.088), (0.033, 0.074), (0, 0.074)], mat, center=(x, y, z), sides=14)
    k.lathe("Coffee", [(0.034, 0.076), (0, 0.076)], "CA_Bark", center=(x, y, z), sides=12)
    for i in range(3):
        a, c = -1.1 + i * 0.73, -1.1 + (i + 1) * 0.73
        k.tube("Handle", (x + 0.036 + 0.026 * math.cos(a), y, z + 0.046 + 0.026 * math.sin(a)),
               (x + 0.036 + 0.026 * math.cos(c), y, z + 0.046 + 0.026 * math.sin(c)), 0.005, mat, sides=5)


@piece("meeting-table")
def meeting_table(k):
    table(k, 2.6, 1.2)


@piece("board-table")
def board_table(k):
    table(k, 3.6, 1.35)


def table(k, w, d):
    n = 9
    outline = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n):
            a = math.radians(a0 + i * 90 / (n - 1))
            outline.append((sx * (w / 2 - 0.3) + 0.3 * math.cos(a), sy * (d / 2 - 0.3) + 0.3 * math.sin(a)))
    k.prism("Top", outline, 0.715, 0.75, WALNUT, bevel=0.01, segments=2)
    k.prism("Inlay", [(x * 0.42, y * 0.2) for x, y in outline], 0.75, 0.753, BLACK)
    for s in (-1, 1):
        b(k, s * w * 0.29, 0, 0.02, 0.09, d * 0.52, 0.7, BLACK, 0.01)
        b(k, s * w * 0.29, 0, 0, 0.16, d * 0.7, 0.025, BLACK, 0.008)
    b(k, 0, 0, 0.6, w * 0.56, 0.07, 0.07, BLACK)
    # Conference microphone, laptops and note pads.
    k.lathe("Phone", [(0, 0), (0.1, 0), (0.105, 0.015), (0.06, 0.045), (0, 0.05)], BLACK, center=(0, 0, 0.753), sides=18)
    k.lathe("Ring", [(0.052, 0.0485), (0.044, 0.0505)], "CA_AccentEmerald", center=(0, 0, 0.7535), sides=18)
    for i, x in enumerate((-w * 0.3, w * 0.3)):
        s = -1 if i else 1
        rot = 0 if s > 0 else math.pi
        b(k, x, -s * (d / 2 - 0.22), 0.75, 0.32, 0.22, 0.014, STEEL, 0.004)
        tip(b(k, x, -s * (d / 2 - 0.335), 0.764, 0.32, 0.008, 0.21, STEEL, 0.003), (x, -s * (d / 2 - 0.335), 0.764), s * 0.3)
    for i in range(4):
        x, s = (-w * 0.08, w * 0.12, -w * 0.12, w * 0.08)[i], (1, 1, -1, -1)[i]
        b(k, x, s * (d / 2 - 0.2), 0.75, 0.15, 0.21, 0.009, ("CA_Canvas", "CA_CanvasTeal")[i % 2], 0.002, 0.1 * s)


@piece("executive-desk")
def executive_desk(k):
    b(k, 0, 0, 0.7, 2.1, 0.92, 0.05, WALNUT, 0.012, seg=2)
    b(k, 0, 0.3, 0.12, 1.9, 0.03, 0.58, WALNUT)
    for i in range(30):
        b(k, -0.93 + i * 1.86 / 29, 0.33, 0.12, 0.03, 0.03, 0.56, OAK)
    b(k, -0.82, -0.05, 0, 0.42, 0.78, 0.7, WALNUT, 0.008)
    for z in (0.22, 0.45):
        b(k, -0.82, -0.445, z, 0.4, 0.01, 0.005, BLACK)
        b(k, -0.82, -0.45, z + 0.12, 0.13, 0.014, 0.012, CHROME)
    b(k, 0.98, 0, 0, 0.05, 0.86, 0.7, STEEL, 0.008)
    b(k, 0, -0.12, 0.75, 0.8, 0.42, 0.004, "CA_Leather")
    monitor(k, -0.12, 0.2, 0.87, 0.78, 0.36, content=chart)
    b(k, -0.12, 0.24, 0.75, 0.24, 0.18, 0.012, STEEL, 0.004)
    k.tube("Stand", (-0.12, 0.25, 0.76), (-0.12, 0.23, 1.0), 0.016, STEEL, sides=8)
    keyboard(k, -0.1, -0.12, 0.754)
    b(k, 0.2, -0.12, 0.754, 0.06, 0.1, 0.022, BLACK, 0.01, seg=2)
    lamp(k, 0.82, 0.18, 0.75)
    b(k, 0.55, -0.12, 0.75, 0.23, 0.31, 0.02, "CA_Canvas", 0.003, -0.1)
    b(k, -0.75, 0.15, 0.75, 0.2, 0.025, 0.15, OAK, 0.004, 0.3)
    mug(k, 0.42, 0.18, 0.75)


def lamp(k, x, y, z):
    k.lathe("Foot", [(0, 0), (0.075, 0), (0.075, 0.012), (0.01, 0.02), (0, 0.02)], BLACK, center=(x, y, z), sides=16)
    k.tube("Arm", (x, y, z + 0.01), (x + 0.05, y + 0.04, z + 0.26), 0.007, BLACK, sides=6)
    k.tube("Arm", (x + 0.05, y + 0.04, z + 0.26), (x - 0.12, y - 0.04, z + 0.42), 0.007, BLACK, sides=6)
    k.tube("Shade", (x - 0.12, y - 0.04, z + 0.43), (x - 0.15, y - 0.055, z + 0.35), 0.025, BLACK, r1=0.065, sides=14, caps=False)
    k.tube("Bulb", (x - 0.146, y - 0.053, z + 0.362), (x - 0.148, y - 0.054, z + 0.356), 0.052, "CA_LightPanel", sides=10)


@piece("workstation")
def workstation(k):
    # User side is the front. A fabric screen at the back, power and data in a tray below the top.
    b(k, 0, 0, 0.71, 1.6, 0.78, 0.028, OAK, 0.007)
    for s in (-1, 1):
        b(k, s * 0.7, 0, 0, 0.07, 0.68, 0.025, WALL, 0.006)
        b(k, s * 0.7, 0.06, 0.025, 0.065, 0.075, 0.66, WALL, 0.006)
        b(k, s * 0.7, 0, 0.685, 0.05, 0.62, 0.025, WALL)
    b(k, 0, 0.06, 0.66, 1.36, 0.05, 0.03, WALL)
    b(k, 0, 0.375, 0.56, 1.56, 0.03, 0.58, "CA_Fabric", 0.01)
    # Cable tray with a power strip, loose cables and the riser to the floor.
    b(k, 0, 0.25, 0.56, 1.1, 0.12, 0.012, BLACK)
    b(k, 0, 0.31, 0.56, 1.1, 0.01, 0.07, BLACK)
    b(k, -0.1, 0.25, 0.572, 0.42, 0.055, 0.035, WALL, 0.006)
    for i, x in enumerate((-0.42, 0.18, 0.4)):
        k.tube("Cable", (x, 0.28, 0.72), (x * 0.4, 0.26, 0.6), 0.005, BLACK, sides=5, caps=False)
    for i in range(6):
        b(k, 0.55, 0.27, 0.02 + i * 0.09, 0.05, 0.035, 0.075, BLACK, 0.004)
    rng = random.Random(11)
    k.tube("Pole", (0, 0.26, 0.738), (0, 0.26, 1.14), 0.017, STEEL, sides=10)
    b(k, 0, 0.27, 0.738, 0.1, 0.1, 0.012, STEEL, 0.004)
    for s in (-1, 1):
        k.tube("Arm", (0, 0.26, 1.06), (s * 0.31, 0.2, 1.06), 0.013, STEEL, sides=8)
        monitor(k, s * 0.318, 0.16, 0.88, yaw=-s * 0.17, content=code, rng=rng)
    b(k, 0, -0.17, 0.738, 0.78, 0.32, 0.004, "CA_Ink", 0.001)
    keyboard(k, -0.05, -0.2, 0.742)
    b(k, 0.25, -0.2, 0.742, 0.062, 0.105, 0.026, BLACK, 0.012, seg=2)
    mug(k, 0.6, -0.12, 0.738, "CA_CanvasTeal")
    b(k, -0.6, -0.08, 0.738, 0.18, 0.25, 0.014, "CA_CanvasWarm", 0.003, 0.15)
    lamp(k, -0.66, 0.2, 0.738)
    # Headset on the desk.
    for i in range(6):
        a, c = math.pi * i / 6, math.pi * (i + 1) / 6
        k.tube("Band", (0.6 + 0.075 * math.cos(a), 0.1, 0.78 + 0.085 * math.sin(a)), (0.6 + 0.075 * math.cos(c), 0.1, 0.78 + 0.085 * math.sin(c)), 0.007, BLACK, sides=5, caps=False)
    for s in (-1, 1):
        k.tube("Cup", (0.6 + s * 0.062, 0.1, 0.775), (0.6 + s * 0.09, 0.1, 0.775), 0.036, BLACK, sides=12)
    # Computer under the desk: mesh front, glass side, two fans.
    b(k, 0.42, 0.02, 0.05, 0.2, 0.44, 0.44, BLACK, 0.008)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b(k, 0.42 + sx * 0.08, 0.02 + sy * 0.18, 0, 0.03, 0.03, 0.05, STEEL)
    for i in range(9):
        b(k, 0.42, -0.203, 0.1 + i * 0.038, 0.16, 0.006, 0.014, STEEL)
    face(k, 0.42, -0.207, 0.455, 0.04, 0.008, "CA_AccentCyan")


@piece("ops-console")
def ops_console(k):
    b(k, 0, 0, 0.72, 1.5, 0.7, 0.03, "CA_Fabric", 0.007)
    for s in (-1, 1):
        b(k, s * 0.7, 0, 0, 0.04, 0.62, 0.72, BLACK, 0.006)
    b(k, 0, 0.3, 0.2, 1.36, 0.02, 0.5, BLACK)
    rng = random.Random(5)
    k.tube("Pole", (0, 0.24, 0.75), (0, 0.24, 1.2), 0.02, BLACK, sides=8)
    monitor(k, -0.35, 0.14, 0.95, 0.68, 0.39, 0.14, chart)
    monitor(k, 0.35, 0.14, 0.95, 0.68, 0.39, -0.14, code, rng)
    keyboard(k, 0, -0.15, 0.75)


@piece("credenza")
def credenza(k):
    b(k, 0, 0, 0.1, 1.6, 0.42, 0.62, WALL, 0.008)
    b(k, 0, 0, 0.72, 1.64, 0.45, 0.022, OAK, 0.006)
    for x in (-0.6, -0.2, 0.2, 0.6):
        b(k, x, -0.213, 0.12, 0.385, 0.014, 0.58, WALL, 0.004)
        b(k, x + 0.13, -0.225, 0.5, 0.012, 0.012, 0.12, BLACK)
    b(k, 0, 0, 0, 1.5, 0.34, 0.1, BLACK)


@piece("printer")
def printer(k):
    b(k, 0, 0, 0, 0.44, 0.38, 0.22, WALL, 0.02, seg=2)
    b(k, 0, 0.02, 0.22, 0.42, 0.32, 0.05, BLACK, 0.012)
    b(k, 0, -0.2, 0.07, 0.32, 0.16, 0.012, BLACK)
    b(k, 0, -0.2, 0.082, 0.21, 0.13, 0.006, "CA_Canvas")
    face(k, 0.12, -0.193, 0.15, 0.1, 0.045, "CA_Screen")


BOOKS = ("CA_CanvasWarm", "CA_CanvasTeal", "CA_Banner", "CA_Canvas", "CA_Fabric", "CA_Walnut")


@piece("bookshelf")
def bookshelf(k):
    rng = random.Random(7)
    w, d, h = 1.2, 0.34, 2.1
    for s in (-1, 1):
        b(k, s * (w / 2 - 0.0125), 0, 0, 0.025, d, h, WALNUT)
    b(k, 0, d / 2 - 0.006, 0.05, w - 0.05, 0.012, h - 0.05, WALNUT)
    for i in range(6):
        b(k, 0, 0, 0.06 + i * 0.402, w - 0.05, d - 0.02, 0.025, WALNUT)
    for i in range(5):
        z, u, end = 0.085 + i * 0.402, -w / 2 + 0.05, w / 2 - 0.05
        stop = end - rng.choice((0.0, 0.28, 0.4))
        while u < stop - 0.05:
            t, bh = rng.uniform(0.022, 0.05), rng.uniform(0.21, 0.31)
            b(k, u + t / 2, 0.03 + rng.uniform(-0.02, 0.02), z, t, 0.2, bh, rng.choice(BOOKS))
            u += t + 0.002
        if stop < end - 0.2:
            if i % 2:
                k.lathe("Vase", [(0, 0), (0.05, 0), (0.07, 0.08), (0.035, 0.2), (0.045, 0.23)], WALL, center=(end - 0.13, 0, z), sides=14)
            else:
                b(k, end - 0.13, 0, z, 0.19, 0.03, 0.2, OAK, 0.004)
                face(k, end - 0.13, -0.017, z + 0.02, 0.15, 0.16, "CA_CanvasTeal")


@piece("award-shelf")
def award_shelf(k):
    b(k, 0, 0, 0, 1.6, 0.34, 0.9, WALNUT, 0.008)
    for x in (-0.4, 0.4):
        b(k, x, -0.176, 0.05, 0.77, 0.014, 0.8, OAK, 0.004)
    for x, h in ((-0.5, 0.34), (0.0, 0.42), (0.5, 0.3)):
        b(k, x, 0, 0.9, 0.14, 0.14, 0.05, BLACK, 0.004)
        k.lathe("Trophy", [(0, 0), (0.04, 0), (0.012, 0.05), (0.014, h * 0.45), (0.07, h * 0.8), (0.075, h), (0.066, h), (0.01, h * 0.55), (0, h * 0.55)],
                "CA_Chrome" if x else "CA_AccentGold", center=(x, 0, 0.95), sides=16)


# ------------------------------------------------------------------ displays
@piece("wall-display", hanging=True)
def wall_display(k):
    # Back on the wall at y = 0; z = 0 is the middle of the screen.
    b(k, 0, -0.035, -0.56, 1.9, 0.045, 1.08, BLACK, 0.008)
    b(k, 0, -0.008, -0.3, 0.9, 0.016, 0.6, STEEL)
    face(k, 0, -0.0585, -0.545, 1.87, 1.05, "CA_Screen")
    chart(k, -0.42, -0.0595, -0.42, 0.9, 0.72)
    for i in range(6):
        b(k, 0.36, -0.0595, 0.18 - i * 0.12, 0.05, 0.001, 0.05, ("CA_AccentEmerald", "CA_AccentCyan", "CA_AccentWarm")[i % 3])
        face(k, 0.62, -0.0595, 0.195 - i * 0.12, 0.38 - 0.05 * (i % 3), 0.02, "CA_Signage")
    b(k, 0, -0.045, -0.66, 1.0, 0.07, 0.07, BLACK, 0.012)
    b(k, 0, -0.05, 0.53, 0.11, 0.05, 0.035, BLACK, 0.008)


@piece("whiteboard")
def whiteboard(k):
    for s in (-1, 1):
        b(k, s * 0.82, 0, 0.05, 0.035, 0.035, 1.8, STEEL)
        b(k, s * 0.82, 0, 0.035, 0.04, 0.55, 0.03, STEEL, 0.006)
        for e in (-0.25, 0.25):
            k.tube("Castor", (s * 0.82 - 0.012, e, 0.025), (s * 0.82 + 0.012, e, 0.025), 0.025, BLACK, sides=8)
    b(k, 0, 0, 0.82, 1.6, 0.02, 1.05, WALL, 0.004)
    for z in (0.81, 1.86):
        b(k, 0, 0, z, 1.64, 0.03, 0.02, STEEL)
    b(k, 0, -0.045, 0.8, 0.9, 0.06, 0.012, STEEL)
    for i, m in enumerate(("CA_Banner", "CA_CanvasWarm", "CA_CanvasTeal")):
        k.tube("Pen", (-0.2 + i * 0.16, -0.05, 0.82), (-0.08 + i * 0.16, -0.05, 0.82), 0.008, m, sides=6)
    # Three columns of notes.
    rng = random.Random(9)
    for c in range(3):
        face(k, -0.5 + c * 0.5, -0.0115, 1.74, 0.3, 0.02, "CA_Ink")
        for r in range((4, 3, 2)[c]):
            tip(face(k, -0.6 + c * 0.5 + (r % 2) * 0.17, -0.0118 - r * 0.0004, 1.52 - (r // 2) * 0.2, 0.13, 0.13, rng.choice(("CA_CanvasWarm", "CA_CanvasTeal", "CA_AccentGold" if False else "CA_Canvas"))),
                (-0.6 + c * 0.5, 0, 1.55), rng.uniform(-0.06, 0.06), "Y")
    for c in range(2):
        face(k, -0.25 + c * 0.5, -0.0115, 0.95, 0.008, 0.78, "CA_Fabric")


# ------------------------------------------------------------------ kitchen
@piece("kitchenette")
def kitchenette(k):
    w = 2.4
    b(k, 0, 0.03, 0.1, w, 0.58, 0.78, WALL)
    b(k, 0, 0.05, 0, w - 0.06, 0.5, 0.1, BLACK)
    b(k, 0, 0, 0.88, w + 0.02, 0.66, 0.04, "CA_Terrazzo", 0.008)
    for i in range(4):
        x = -0.9 + i * 0.6
        b(k, x, -0.268, 0.12, 0.585, 0.018, 0.74, "CA_CanvasTeal", 0.004)
        b(k, x, -0.29, 0.79, 0.3, 0.014, 0.014, CHROME)
    # Splashback, wall cabinets with a light strip, an open shelf.
    b(k, 0, 0.318, 0.92, w, 0.014, 0.58, "CA_Facade")
    for i in range(3):
        x = -0.8 + i * 0.6
        b(k, x, 0.16, 1.5, 0.585, 0.33, 0.7, OAK, 0.004)
        b(k, x, -0.008, 1.5, 0.12, 0.006, 0.02, BLACK)
    b(k, -0.2, 0.05, 1.485, 1.7, 0.03, 0.014, "CA_LightPanel")
    b(k, 0.9, 0.18, 1.5, 0.56, 0.28, 0.025, OAK)
    b(k, 0.9, 0.18, 1.85, 0.56, 0.28, 0.025, OAK)
    for i in range(4):
        mug(k, 0.72 + i * 0.12, 0.16, 1.525, (WALL, "CA_CanvasWarm", WALL, "CA_CanvasTeal")[i])
        k.lathe("Jar", [(0, 0), (0.04, 0), (0.042, 0.1), (0.03, 0.12), (0, 0.13)], ("CA_Bark", "CA_CanvasWarm")[i % 2], center=(0.72 + i * 0.12, 0.17, 1.875), sides=10)
    # Sink and tap.
    b(k, 0.32, -0.01, 0.905, 0.5, 0.38, 0.0165, CHROME, 0.004)
    b(k, 0.32, -0.01, 0.916, 0.44, 0.32, 0.0062, "CA_Ink")
    k.tube("Tap", (0.32, 0.22, 0.92), (0.32, 0.22, 1.2), 0.014, CHROME, sides=10)
    k.tube("Spout", (0.32, 0.225, 1.19), (0.32, 0.03, 1.19), 0.011, CHROME, sides=8)
    k.tube("Spout", (0.32, 0.035, 1.195), (0.32, 0.035, 1.14), 0.011, CHROME, sides=8)
    # Fruit bowl.
    k.lathe("Bowl", [(0, 0.012), (0.06, 0), (0.15, 0.08), (0.143, 0.085), (0.055, 0.02), (0, 0.02)], OAK, center=(0.92, -0.05, 0.92), sides=18)
    for i, m in enumerate(("CA_CanvasWarm", "CA_LeafTip", "CA_CanvasWarm", "CA_LeafTip")):
        a = i * 1.6
        k.lathe("Fruit", [(0, 0), (0.028, 0.008), (0.04, 0.04), (0.026, 0.07), (0, 0.074)], m, center=(0.92 + 0.055 * math.cos(a), -0.05 + 0.055 * math.sin(a), 0.945), sides=10)


@piece("coffee-machine")
def coffee_machine(k):
    b(k, 0, 0.06, 0, 0.32, 0.36, 0.42, BLACK, 0.018, seg=2)
    b(k, 0, -0.1, 0, 0.32, 0.3, 0.05, BLACK, 0.01)
    b(k, 0, -0.12, 0.05, 0.24, 0.2, 0.008, CHROME)
    b(k, 0, -0.13, 0.27, 0.3, 0.14, 0.15, STEEL, 0.012, seg=2)
    for s in (-1, 1):
        k.tube("Spout", (s * 0.03, -0.15, 0.27), (s * 0.03, -0.15, 0.225), 0.009, CHROME, sides=8)
    face(k, 0, -0.2015, 0.32, 0.13, 0.06, "CA_Screen")
    face(k, 0, -0.2025, 0.345, 0.08, 0.012, "CA_AccentWarm")
    b(k, 0, 0.1, 0.42, 0.22, 0.2, 0.1, "CA_OfficeGlass")
    b(k, 0, 0.1, 0.42, 0.2, 0.18, 0.06, "CA_Bark")


@piece("coffee-cup")
def coffee_cup(k):
    mug(k, 0, 0, 0)


# ------------------------------------------------------------------ plants
@piece("plant-tall")
def plant_tall(k):
    pot(k, 0.24, 0.42)
    rng = random.Random(21)
    for i in range(5):
        a = i * 1.26
        top = (0.09 * math.cos(a), 0.09 * math.sin(a), 0.8 + 0.18 * i)
        k.tube("Stem", (0.04 * math.cos(a), 0.04 * math.sin(a), 0.36), top, 0.014, "CA_Bark", r1=0.008, sides=5, caps=False)
        for j in range(7):
            leaf(k, top, a + j * 0.9 + rng.uniform(-0.2, 0.2), rng.uniform(0.42, 0.62), rng.uniform(0.5, 0.95), rng.uniform(0.09, 0.13), "CA_LeafTip" if j % 4 == 0 else "CA_Leaves")


@piece("planter-box")
def planter_box(k):
    b(k, 0, 0, 0.06, 1.6, 0.36, 0.44, WALNUT, 0.008)
    b(k, 0, 0, 0, 1.5, 0.28, 0.06, BLACK)
    b(k, 0, 0, 0.5, 1.54, 0.3, 0.006, "CA_Bark")
    rng = random.Random(4)
    for i in range(9):
        x = -0.68 + i * 0.17
        for j in range(6):
            leaf(k, (x, rng.uniform(-0.06, 0.06), 0.49), rng.uniform(0, 6.28), rng.uniform(0.3, 0.55), rng.uniform(0.25, 0.7), rng.uniform(0.05, 0.08), rng.choice(("CA_Leaves", "CA_Leaves", "CA_LeafTip")))


# ------------------------------------------------------------------ ceiling
@piece("pendant", hanging=True)
def pendant(k):
    # z = 0 is the ceiling.
    k.tube("Rose", (0, 0, -0.03), (0, 0, 0), 0.05, BLACK, sides=12)
    k.tube("Cord", (0, 0, -0.95), (0, 0, -0.02), 0.004, BLACK, sides=5, caps=False)
    k.lathe("Shade", [(0.13, -1.12), (0.12, -1.06), (0.05, -0.97), (0.02, -0.94), (0, -0.94)], BLACK, sides=20)
    k.lathe("Glow", [(0, -1.105), (0.122, -1.105)], "CA_LightPanel", sides=20)


@piece("linear-pendant", hanging=True)
def linear_pendant(k):
    for s in (-1, 1):
        k.tube("Wire", (0, s * 1.2, -0.72), (0, s * 1.2, 0), 0.003, STEEL, sides=5, caps=False)
    b(k, 0, 0, -0.78, 0.07, 3.1, 0.06, BLACK, 0.008)
    b(k, 0, 0, -0.786, 0.05, 3.04, 0.007, "CA_LightPanel")


@piece("ceiling-slats", hanging=True)
def ceiling_slats(k):
    for i in range(22):
        b(k, -1.95 + i * 3.9 / 21, 0, -0.18, 0.035, 3.0, 0.14, OAK)
    for y in (-1.2, 1.2):
        b(k, 0, y, -0.05, 4.0, 0.04, 0.05, BLACK)


@piece("cable-tray", hanging=True)
def cable_tray(k):
    # z = 0 is the underside; hung from the ceiling.
    for s in (-1, 1):
        b(k, 0, s * 0.18, 0, 3.0, 0.012, 0.08, STEEL)
        for x in (-1.2, 1.2):
            k.tube("Rod", (x, s * 0.18, 0.05), (x, s * 0.18, 0.64), 0.005, STEEL, sides=5, caps=False)
    for i in range(13):
        b(k, -1.44 + i * 0.24, 0, 0.005, 0.03, 0.36, 0.012, STEEL)
    for i, m in enumerate(("CA_Banner", "CA_CanvasWarm", BLACK, "CA_CanvasTeal", BLACK, "CA_Banner")):
        k.tube("Cable", (-1.5, -0.13 + i * 0.052, 0.035), (1.5, -0.13 + i * 0.052, 0.035), 0.017, m, sides=6)


# ------------------------------------------------------------------ server room
@piece("server-rack")
def server_rack(k):
    b(k, 0, 0, 0.04, 0.6, 1.0, 2.04, BLACK, 0.008)
    b(k, 0, 0, 0, 0.54, 0.9, 0.04, STEEL)
    rng = random.Random(13)
    # Units behind an open frame: servers, a switch with ports, a patch panel.
    for s in (-1, 1):
        b(k, s * 0.285, -0.505, 0.06, 0.03, 0.03, 2.0, STEEL)
    z = 0.1
    for i in range(19):
        h = 0.088 if i % 5 else 0.132
        if z + h > 2.03:
            break
        b(k, 0, -0.505, z, 0.53, 0.02, h - 0.012, "CA_Ink" if i % 3 else STEEL, 0.003)
        if i in (8, 9):
            for j in range(12):
                b(k, -0.2 + j * 0.031, -0.517, z + 0.018, 0.02, 0.006, 0.016, BLACK)
                if rng.random() < 0.6:
                    face(k, -0.2 + j * 0.031, -0.5165, z + 0.045, 0.008, 0.007, "CA_AccentEmerald")
        else:
            for j in range(4):
                b(k, -0.17 + j * 0.095, -0.517, z + 0.014, 0.085, 0.005, h - 0.044, BLACK)
            face(k, 0.225, -0.5165, z + h * 0.32, 0.012, 0.012, rng.choice(("CA_AccentEmerald", "CA_AccentCyan", "CA_AccentEmerald")))
            face(k, 0.25, -0.5165, z + h * 0.32, 0.008, 0.012, rng.choice(("CA_AccentEmerald", "CA_AccentWarm")))
        z += h
    for i in range(4):
        k.tube("Patch", (-0.2 + i * 0.06, -0.52, 0.88), (-0.262, -0.53, 1.04 + i * 0.07), 0.005, ("CA_Banner", "CA_CanvasWarm")[i % 2], sides=5, caps=False)


@piece("cooling-unit")
def cooling_unit(k):
    b(k, 0, 0, 0.05, 1.3, 0.72, 1.92, WALL, 0.012)
    b(k, 0, 0, 0, 1.2, 0.62, 0.05, BLACK)
    for s in (-1, 1):
        b(k, s * 0.325, -0.363, 0.1, 0.62, 0.012, 1.8, WALL, 0.004)
        for i in range(16):
            tip(b(k, s * 0.325, -0.375, 0.2 + i * 0.05, 0.52, 0.022, 0.03, STEEL), (0, -0.375, 0.2 + i * 0.05), 0.5)
    face(k, 0.325, -0.3705, 1.5, 0.22, 0.13, "CA_Screen")
    face(k, 0.29, -0.3715, 1.55, 0.1, 0.03, "CA_AccentCyan")
    for x in (-0.35, 0.35):
        k.tube("Duct", (x, 0, 1.97), (x, 0, 2.6), 0.14, STEEL, sides=14)


# ------------------------------------------------------------------ moving parts
def door_leaf(k, w, h, pull):
    # Hinge on the z axis, the leaf reaches towards +X.
    f = 0.06
    b(k, f / 2 + 0.01, 0, 0.01, f, 0.045, h, BLACK, 0.004)
    b(k, w - f / 2, 0, 0.01, f, 0.045, h, BLACK, 0.004)
    b(k, w / 2, 0, 0.01, w - 2 * f, 0.045, 0.12, BLACK)
    b(k, w / 2, 0, h - 0.06, w - 2 * f, 0.045, 0.07, BLACK)
    b(k, w / 2, 0, 0.12, w - 2 * f + 0.02, 0.014, h - 0.17, "CA_OfficeGlass")
    for s in (-1, 1):
        x = w - 0.13
        if pull:
            k.tube("Pull", (x, s * 0.075, 0.55), (x, s * 0.075, 1.75), 0.016, CHROME, sides=10)
            for z in (0.68, 1.62):
                k.tube("Post", (x, s * 0.02, z), (x, s * 0.075, z), 0.01, CHROME, sides=8)
        else:
            k.tube("Rose", (w - 0.04, s * 0.02, 1.02), (w - 0.04, s * 0.032, 1.02), 0.026, CHROME, sides=12)
            k.tube("Lever", (w - 0.04, s * 0.05, 1.02), (w - 0.17, s * 0.05, 1.02), 0.01, CHROME, sides=8)
            k.tube("Neck", (w - 0.04, s * 0.02, 1.02), (w - 0.04, s * 0.055, 1.02), 0.01, CHROME, sides=8)


@piece("entrance-leaf", hanging=True)
def entrance_leaf(k):
    door_leaf(k, 1.2, 2.82, True)


@piece("room-leaf", hanging=True)
def room_leaf(k):
    door_leaf(k, 0.96, 2.18, False)


@piece("lift-door", hanging=True)
def lift_door(k):
    b(k, 0, 0, 0.01, 0.52, 0.02, 2.28, "CA_OfficeGlass")
    for z in (0.0, 2.23):
        b(k, 0, 0, z, 0.52, 0.04, 0.07, STEEL, 0.004)
    for s in (-1, 1):
        b(k, s * 0.245, 0, 0.05, 0.03, 0.035, 2.2, STEEL, 0.004)


@piece("lift-cab", hanging=True)
def lift_cab(k):
    # Door side is the front. A glass cab in a steel frame with a wooden back and a lit ceiling.
    w, d, h = 1.66, 1.6, 2.4
    b(k, 0, 0, -0.1, w, d, 0.1, WALNUT, 0.004)
    b(k, 0, 0, h, w, d, 0.1, STEEL, 0.008)
    b(k, 0, 0, h - 0.012, w - 0.4, d - 0.4, 0.013, "CA_LightPanel")
    for sx in (-1, 1):
        for sy in (-1, 1):
            b(k, sx * (w / 2 - 0.03), sy * (d / 2 - 0.03), 0, 0.06, 0.06, h, STEEL, 0.006)
        b(k, sx * (w / 2 - 0.012), 0, 0.08, 0.012, d - 0.12, h - 0.1, "CA_OfficeGlass")
        k.tube("Rail", (sx * (w / 2 - 0.09), -d / 2 + 0.15, 0.95), (sx * (w / 2 - 0.09), d / 2 - 0.08, 0.95), 0.018, CHROME, sides=10)
    b(k, 0, d / 2 - 0.02, 0, w - 0.12, 0.03, h, OAK)
    k.tube("Rail", (-w / 2 + 0.1, d / 2 - 0.09, 0.95), (w / 2 - 0.1, d / 2 - 0.09, 0.95), 0.018, CHROME, sides=10)
    # Buttons beside the door, facing into the cab.
    b(k, w / 2 - 0.11, -d / 2 + 0.065, 0.9, 0.13, 0.02, 0.46, STEEL, 0.004)
    for i in range(3):
        k.tube("Button", (w / 2 - 0.11, -d / 2 + 0.074, 1.0 + i * 0.1), (w / 2 - 0.11, -d / 2 + 0.084, 1.0 + i * 0.1), 0.02, "CA_AccentCyan", sides=10)
    b(k, w / 2 - 0.11, -d / 2 + 0.076, 1.27, 0.08, 0.004, 0.05, "CA_Screen")


# ------------------------------------------------------------------ output
def occlusion(obj, floor):
    """Bakes ambient occlusion into the vertex colour of one batched piece."""
    scene = bpy.context.scene
    scene.collection.objects.link(obj)
    data = obj.data
    layer = data.color_attributes.new("Occlusion", "BYTE_COLOR", "CORNER")
    data.color_attributes.active_color = layer
    ground = None
    if floor:
        plane = bpy.data.meshes.new("Ground")
        plane.from_pydata([(-3, -3, -0.001), (3, -3, -0.001), (3, 3, -0.001), (-3, 3, -0.001)], [], [(0, 1, 2, 3)])
        ground = bpy.data.objects.new("Ground", plane)
        scene.collection.objects.link(ground)
    for o in scene.objects:
        o.select_set(o is obj)
        if o.type != "CAMERA":
            o.hide_render = o is not obj and o is not ground
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    if ground:
        bpy.data.objects.remove(ground)
    scene.collection.objects.unlink(obj)


def build():
    """Every piece as one batched object at the origin; the editable parts are laid out as a contact sheet."""
    out = []
    for i, (name, fn) in enumerate(PIECES.items()):
        k = ca.Kit(name)
        fn(k)
        out.append(k.batch())
        from mathutils import Matrix, Vector
        shift = Matrix.Translation(Vector(((i % 7) * 4.2, -(i // 7) * 4.0, 1.4 if name in HANGING else 0)))
        for part in k.parts:
            part.matrix_world = shift @ part.matrix_world
    return out


def export(objects, path):
    scene = bpy.context.scene
    for o in list(scene.objects):
        o.select_set(False)
    for o in objects:
        scene.collection.objects.link(o)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True, export_yup=True, export_apply=True, export_animations=False,
                              export_image_format="NONE", export_cameras=False, export_lights=False, export_vertex_color="ACTIVE", export_all_vertex_colors=False)
    return ca.report(objects, path)


def graphics_card():
    """Turns on the graphics card for Cycles, many times faster than the processor. False without one."""
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        cards = [d for d in prefs.devices if d.type == kind]
        for d in prefs.devices:
            d.use = d in cards
        if cards:
            return True
    return False


def cycles(samples):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.device = "GPU" if graphics_card() else "CPU"
    if not scene.world:
        scene.world = bpy.data.worlds.new("World")
    return scene


def main():
    glb, blend = sys.argv[sys.argv.index("--") + 1:][:2]
    ca.new_scene("CodeArena | furniture kit")
    objects = build()
    bpy.context.view_layer.update()
    ca.save_blend(blend)
    ca.studio((12.6, -9, 0.5), (12.6, -34, 20), 42, (1800, 1100))
    ca.render(Path(glb).with_suffix(".png"))
    scene = cycles(48)
    scene.world.light_settings.distance = 0.7
    for o in objects:
        occlusion(o, o.name not in HANGING)
    export(objects, glb)


if __name__ == "__main__":
    main()
