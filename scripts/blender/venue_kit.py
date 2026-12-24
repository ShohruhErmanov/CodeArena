"""Furniture and equipment for the buildings that are not offices: teaching, arena, data centre, laboratory, market.

    node scripts/blender/run-blender.mjs scripts/blender/venue_kit.py .cache/assets/venue-kit.glb assets-src/blender/venue-kit.blend

Same rules as office_kit.py, whose helpers and output it uses: metres, front to -Y, origin on the floor under the middle
unless the piece hangs, materials from the shared library, occlusion baked into the vertex colour.
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import office_kit as ok
from office_kit import BLACK, CHROME, OAK, STEEL, WALL, WALNUT, b, castors, chart, code, face, keyboard, leaf, legs4, monitor, mug, soft, tip

PIECES, HANGING = {}, set()
CYAN, VIOLET, WARM, GREEN, GOLD, SCREEN, SIGN = "CA_AccentCyan", "CA_AccentViolet", "CA_AccentWarm", "CA_AccentEmerald", "CA_AccentGold", "CA_Screen", "CA_Signage"
TEAL, SAND, LINEN, FABRIC, INK, GLASS, LIGHT = "CA_CanvasTeal", "CA_CanvasWarm", "CA_Canvas", "CA_Fabric", "CA_Ink", "CA_OfficeGlass", "CA_LightPanel"


def piece(name, hanging=False):
    def wrap(fn):
        PIECES[name] = fn
        if hanging:
            HANGING.add(name)
        return fn
    return wrap


def ring(k, center, r, tube, mat, sides=24, plane="XY", arc=math.tau, start=0.0):
    """A thin round bar bent into a circle."""
    n = max(6, round(sides * arc / math.tau))
    at = lambda i: {"XY": lambda c, s: (c, s, 0), "XZ": lambda c, s: (c, 0, s), "YZ": lambda c, s: (0, c, s)}[plane](
        r * math.cos(start + arc * i / n), r * math.sin(start + arc * i / n))
    for i in range(n):
        p, q = at(i), at(i + 1)
        k.tube("Ring", tuple(center[j] + p[j] for j in range(3)), tuple(center[j] + q[j] for j in range(3)), tube, mat, sides=6, caps=False)


# ------------------------------------------------------------------ teaching
@piece("class-desk")
def class_desk(k):
    b(k, 0, 0, 0.71, 1.3, 0.58, 0.026, OAK, 0.007)
    for s in (-1, 1):
        k.tube("Leg", (s * 0.58, -0.22, 0), (s * 0.55, -0.2, 0.71), 0.016, BLACK, sides=8)
        k.tube("Leg", (s * 0.58, 0.22, 0), (s * 0.55, 0.2, 0.71), 0.016, BLACK, sides=8)
        k.tube("Brace", (s * 0.565, -0.21, 0.35), (s * 0.565, 0.21, 0.35), 0.01, BLACK, sides=6)
    b(k, 0, 0.27, 0.4, 1.12, 0.014, 0.28, WALNUT, 0.004)
    b(k, 0, 0.13, 0.62, 0.9, 0.14, 0.012, BLACK)
    # Laptop, open towards the pupil in front, and a notebook.
    b(k, -0.18, -0.06, 0.736, 0.33, 0.23, 0.014, STEEL, 0.005)
    for r in range(4):
        b(k, -0.18, -0.02 - r * 0.026, 0.75, 0.28, 0.02, 0.003, BLACK)
    lid = [b(k, -0.18, 0.06, 0.745, 0.33, 0.008, 0.215, STEEL, 0.003), face(k, -0.18, 0.055, 0.757, 0.31, 0.19, SCREEN)]
    before = len(k.parts)
    code(k, -0.18, 0.054, 0.757, 0.31, 0.19, random.Random(2), rows=7)
    for p in lid + list(k.parts[before:]):
        tip(p, (0, 0.06, 0.745), -0.3)
    b(k, 0.3, -0.08, 0.736, 0.17, 0.23, 0.01, SAND, 0.002, 0.15)
    k.tube("Pen", (0.44, -0.16, 0.742), (0.46, -0.03, 0.742), 0.005, "CA_Banner", sides=6)


@piece("lectern")
def lectern(k):
    b(k, 0, 0, 0, 0.6, 0.46, 0.03, BLACK, 0.008)
    b(k, 0, 0.02, 0.03, 0.44, 0.3, 0.98, WALNUT, 0.01, taper=(1.15, 1.15))
    for i in range(9):
        b(k, -0.2 + i * 0.05, -0.145, 0.08, 0.026, 0.026, 0.84, OAK)
    tip(b(k, 0, 0.0, 1.02, 0.62, 0.46, 0.03, OAK, 0.008), (0, 0, 1.03), 0.2)
    tip(b(k, 0, -0.215, 1.04, 0.6, 0.02, 0.03, OAK, 0.004), (0, 0, 1.03), 0.2)
    tip(b(k, 0, 0.03, 1.052, 0.3, 0.22, 0.01, BLACK, 0.003), (0, 0, 1.03), 0.2)
    k.tube("Neck", (0.24, 0.1, 1.05), (0.2, -0.02, 1.36), 0.006, BLACK, sides=6)
    k.tube("Mic", (0.2, -0.02, 1.35), (0.185, -0.05, 1.42), 0.016, BLACK, sides=8)
    face(k, 0, -0.172, 0.56, 0.16, 0.012, CYAN)


@piece("seat-row")
def seat_row(k):
    # Four tip-up seats on a beam.
    b(k, 0, 0.06, 0.3, 2.3, 0.07, 0.06, BLACK, 0.008)
    for x in (-0.86, 0.86):
        b(k, x, 0.06, 0, 0.07, 0.07, 0.3, BLACK)
        b(k, x, 0.0, 0, 0.09, 0.44, 0.025, BLACK, 0.006)
    for i in range(4):
        x = -0.87 + i * 0.58
        soft(k, x, -0.03, 0.4, 0.5, 0.44, 0.09, FABRIC if i % 4 else TEAL, 0.035)
        tip(soft(k, x, 0.2, 0.5, 0.5, 0.08, 0.46, FABRIC if i % 4 else TEAL, 0.035), (0, 0.2, 0.5), -0.16)
        b(k, x, 0.03, 0.35, 0.3, 0.2, 0.05, BLACK, 0.006)
    for i in range(5):
        b(k, -1.16 + i * 0.58, 0.01, 0.6, 0.045, 0.3, 0.03, OAK, 0.008)
        b(k, -1.16 + i * 0.58, 0.07, 0.34, 0.03, 0.05, 0.27, BLACK)


@piece("projection-wall", hanging=True)
def projection_wall(k):
    # Back on the wall at y = 0, z = 0 is the middle: a laser-lit screen with one slide on it.
    b(k, 0, -0.03, -0.9, 3.1, 0.05, 1.8, BLACK, 0.008)
    face(k, 0, -0.0565, -0.86, 3.02, 1.72, SCREEN)
    for i, (w, h) in enumerate(((1.0, 0.08), (0.7, 0.04), (0.82, 0.04), (0.6, 0.04), (0.76, 0.04))):
        face(k, -0.9 + (w - 1.0) / 2, -0.0578, 0.5 - i * 0.17 - (0.06 if i else 0), w, h, SIGN if i == 0 else CYAN if i % 2 else VIOLET)
    # A flow of boxes: input, process, output.
    for i, m in enumerate((CYAN, VIOLET, GREEN)):
        x = 0.15 + i * 0.5
        for z, h in ((0.05, 0.3), (-0.45, 0.22)):
            if z > 0 or i != 1:
                face(k, x, -0.0578, z, 0.32, h, m)
                face(k, x, -0.0586, z + h * 0.45, 0.2, 0.025, SCREEN)
        if i < 2:
            face(k, x + 0.25, -0.0578, 0.19, 0.14, 0.018, SIGN)
    face(k, -0.65, -0.0578, -0.7, 1.4, 0.02, WARM)
    b(k, 0, -0.06, -1.02, 1.6, 0.09, 0.09, BLACK, 0.02, seg=2)


@piece("study-booth")
def study_booth(k):
    # Two people facing each other under a felt hood.
    for s in (-1, 1):
        b(k, s * 0.98, 0, 0, 0.09, 1.2, 1.5, TEAL, 0.03, seg=2)
        soft(k, s * 0.7, -0.05, 0.36, 0.5, 1.04, 0.12, FABRIC, 0.04)
        b(k, s * 0.7, -0.05, 0.06, 0.46, 0.98, 0.3, WALNUT, 0.008)
        soft(k, s * 0.89, -0.05, 0.48, 0.12, 1.04, 0.5, FABRIC, 0.045)
    b(k, 0, 0.56, 0, 1.96, 0.08, 1.5, TEAL, 0.03, seg=2)
    b(k, 0, 0.05, 0.7, 0.62, 0.92, 0.03, OAK, 0.01, seg=2)
    k.tube("Post", (0, 0.1, 0.02), (0, 0.1, 0.7), 0.035, BLACK, sides=12)
    b(k, 0, 0.1, 0, 0.42, 0.42, 0.02, BLACK, 0.006)
    b(k, 0, 0.5, 1.12, 0.62, 0.035, 0.36, BLACK, 0.006)
    face(k, 0, 0.481, 1.14, 0.59, 0.32, SCREEN)
    chart(k, 0, 0.48, 1.14, 0.59, 0.32)
    b(k, 0, 0.49, 1.5, 1.2, 0.03, 0.02, LIGHT)
    mug(k, 0.16, -0.12, 0.73)
    b(k, -0.12, -0.15, 0.73, 0.2, 0.28, 0.012, SAND, 0.002, 0.2)


@piece("notice-board", hanging=True)
def notice_board(k):
    b(k, 0, -0.018, -0.55, 1.7, 0.036, 1.1, OAK, 0.006)
    face(k, 0, -0.037, -0.51, 1.62, 1.02, "CA_Bark")
    rng = random.Random(8)
    for i in range(12):
        x, z = -0.62 + (i % 5) * 0.31 + rng.uniform(-0.03, 0.03), 0.18 - (i // 5) * 0.32 + rng.uniform(-0.03, 0.02)
        w, h = rng.choice(((0.2, 0.26), (0.24, 0.17), (0.17, 0.22)))
        p = b(k, x, -0.039, z, w, 0.002, h, rng.choice((LINEN, WALL, SAND, TEAL, LINEN)))
        tip(p, (x, 0, z), rng.uniform(-0.05, 0.05), "Y")
        for j in range(3):
            face(k, x, -0.0412, z + h * (0.68 - 0.2 * j), w * (0.7 - 0.12 * j), 0.012, INK)
        k.tube("Pin", (x, -0.04, z + h - 0.02), (x, -0.056, z + h - 0.02), 0.009, "CA_Banner", sides=6)


@piece("acoustic-panel", hanging=True)
def acoustic_panel(k):
    for i in range(7):
        for j in range(3):
            m = (TEAL, FABRIC, FABRIC, SAND)[(i * 3 + j * 2) % 4]
            b(k, -1.2 + i * 0.4 + (0.2 if j % 2 else 0) - 0.1, -0.025, -0.62 + j * 0.42, 0.38, 0.05, 0.4, m, 0.012)


# ------------------------------------------------------------------ seating
@piece("bench")
def bench(k):
    for i in range(6):
        b(k, 0, -0.19 + i * 0.076, 0.42, 1.9, 0.062, 0.035, OAK, 0.006)
    for s in (-1, 1):
        b(k, s * 0.72, 0, 0, 0.06, 0.42, 0.42, BLACK, 0.008)
    b(k, 0, 0, 0.37, 1.5, 0.06, 0.05, BLACK)


@piece("stool")
def stool(k):
    legs4(k, 0.2, 0.2, 0.44, 0.012, BLACK, 0.07)
    ring(k, (0, 0, 0.2), 0.18, 0.008, BLACK, 12)
    k.lathe("Seat", [(0, 0.43), (0.16, 0.43), (0.175, 0.445), (0.17, 0.465), (0, 0.46)], OAK, sides=20)


@piece("beanbag")
def beanbag(k):
    k.lathe("Bag", [(0, 0), (0.36, 0), (0.45, 0.1), (0.44, 0.24), (0.33, 0.38), (0.16, 0.45), (0, 0.46)], SAND, sides=18, scale=(1, 0.95))
    tip(k.lathe("Back", [(0, 0), (0.36, 0.05), (0.38, 0.2), (0.26, 0.42), (0.1, 0.5), (0, 0.51)], SAND, center=(0, 0.14, 0.24), sides=18, scale=(1, 0.72)), (0, 0.14, 0.3), -0.25)


@piece("gaming-chair")
def gaming_chair(k):
    castors(k, 0.33)
    k.tube("Lift", (0, 0, 0.09), (0, 0, 0.42), 0.03, CHROME, sides=10)
    soft(k, 0, -0.03, 0.42, 0.42, 0.5, 0.12, "CA_Leather", 0.045)
    shell = [soft(k, 0, 0.25, 0.54, 0.44, 0.12, 0.74, "CA_Leather", 0.05), soft(k, 0, 0.17, 0.62, 0.26, 0.07, 0.2, WARM, 0.03), soft(k, 0, 0.19, 1.08, 0.28, 0.08, 0.14, INK, 0.035)]
    for s in (-1, 1):
        shell.append(tip(soft(k, s * 0.21, 0.22, 0.6, 0.09, 0.16, 0.58, INK, 0.035), (s * 0.21, 0.22, 0.6), s * 0.06, "Y"))
        soft(k, s * 0.23, -0.03, 0.46, 0.1, 0.46, 0.13, INK, 0.035)
        b(k, s * 0.3, 0.03, 0.46, 0.03, 0.06, 0.2, BLACK, 0.006)
        soft(k, s * 0.31, -0.01, 0.66, 0.085, 0.27, 0.035, BLACK, 0.014)
    for p in shell:
        tip(p, (0, 0.25, 0.54), -0.14)


# ------------------------------------------------------------------ workshop and laboratory
@piece("community-table")
def community_table(k):
    for i in range(5):
        b(k, 0, -0.4 + i * 0.2, 0.71, 2.8, 0.194, 0.04, OAK, 0.006)
    for s in (-1, 1):
        k.tube("Leg", (s * 1.1, -0.4, 0), (s * 1.02, -0.1, 0.7), 0.025, BLACK, sides=8)
        k.tube("Leg", (s * 1.1, 0.4, 0), (s * 1.02, 0.1, 0.7), 0.025, BLACK, sides=8)
        b(k, s * 1.02, 0, 0.67, 0.07, 0.8, 0.035, BLACK)
    k.tube("Beam", (-1.05, 0, 0.45), (1.05, 0, 0.45), 0.02, BLACK, sides=8)
    # Laptops, papers, a plant in the middle and power sockets.
    for x, s in ((-0.85, 1), (0.2, -1), (0.95, 1)):
        b(k, x, -s * 0.24, 0.75, 0.32, 0.22, 0.014, STEEL, 0.004)
        tip(b(k, x, -s * 0.125, 0.76, 0.32, 0.008, 0.21, STEEL, 0.003), (x, -s * 0.125, 0.76), -s * 0.3)
    b(k, 0, 0, 0.75, 0.5, 0.09, 0.035, BLACK, 0.006)
    for x, y, r in ((-0.35, -0.26, 0.2), (-0.3, 0.25, -0.1), (0.62, 0.24, 0.3)):
        b(k, x, y, 0.75, 0.21, 0.29, 0.006, LINEN, 0.001, r)
    mug(k, 0.55, -0.28, 0.75, TEAL)
    k.lathe("Pot", [(0, 0), (0.05, 0), (0.07, 0.11), (0.06, 0.11), (0, 0.1)], WALL, center=(-0.52, 0, 0.75), sides=14)
    for i in range(8):
        leaf(k, (-0.52, 0, 0.84), i * 0.8, 0.22, 0.6, 0.045, "CA_Leaves" if i % 3 else "CA_LeafTip")


@piece("lab-bench")
def lab_bench(k):
    b(k, 0, 0, 0.9, 2.0, 0.74, 0.045, BLACK, 0.008)
    for x in (-0.66, 0, 0.66):
        b(k, x, 0.03, 0.1, 0.62, 0.62, 0.78, WALL, 0.006)
        for z in (0.36, 0.62):
            b(k, x, -0.284, z, 0.6, 0.012, 0.006, BLACK)
        for z in (0.28, 0.54, 0.79):
            b(k, x, -0.295, z, 0.16, 0.02, 0.014, STEEL)
    b(k, 0, 0.05, 0, 1.9, 0.5, 0.1, BLACK)
    # Back rail with a shelf, an oscilloscope, a soldering station, drawers of parts.
    for s in (-1, 1):
        b(k, s * 0.96, 0.33, 0.945, 0.03, 0.03, 0.75, STEEL)
    b(k, 0, 0.29, 1.42, 1.96, 0.2, 0.022, OAK, 0.004)
    b(k, 0, 0.25, 1.405, 1.6, 0.03, 0.014, LIGHT)
    b(k, 0.58, 0.16, 0.945, 0.4, 0.22, 0.24, WALL, 0.012, seg=2)
    face(k, 0.52, 0.048, 1.0, 0.22, 0.15, SCREEN)
    for i in range(10):
        face(k, 0.425 + i * 0.021, 0.047, 1.07 + 0.045 * math.sin(i * 1.25), 0.018, 0.008, GREEN)
    for i in range(6):
        k.tube("Knob", (0.68 + (i % 2) * 0.05, 0.05, 1.0 + (i // 2) * 0.05), (0.68 + (i % 2) * 0.05, 0.035, 1.0 + (i // 2) * 0.05), 0.013, BLACK, sides=8)
    b(k, -0.05, 0.16, 0.945, 0.15, 0.13, 0.11, BLACK, 0.01)
    k.tube("Iron", (0.09, 0.08, 0.95), (0.12, 0.14, 1.09), 0.01, WARM, sides=6)
    b(k, 0.0, -0.13, 0.945, 0.6, 0.34, 0.004, TEAL)
    for i, (x, y) in enumerate(((-0.14, -0.1), (0.08, -0.18))):
        b(k, x, y, 0.949, 0.15, 0.1, 0.006, "CA_Leaves", 0.001, 0.2 * i)
        for j in range(4):
            b(k, x - 0.045 + j * 0.03, y + 0.015 * (j % 2), 0.955, 0.018, 0.024, 0.01, BLACK if j % 2 else CHROME)
    for i in range(12):
        b(k, -0.85 + (i % 6) * 0.115, 0.29, 1.444 + (i // 6) * 0.1, 0.108, 0.16, 0.092, (TEAL, SAND, LINEN)[i % 3], 0.005)


@piece("tool-wall", hanging=True)
def tool_wall(k):
    b(k, 0, -0.012, -0.6, 2.4, 0.024, 1.2, WALNUT, 0.004)
    b(k, 0, -0.1, -0.62, 2.4, 0.2, 0.025, OAK, 0.004)
    rng = random.Random(6)
    for i in range(9):
        x = -1.05 + i * 0.16
        h = 0.2 + 0.02 * i
        k.tube("Shaft", (x, -0.045, 0.32 - h), (x, -0.045, 0.4), 0.01, STEEL, sides=6)
        ring(k, (x, -0.045, 0.42), 0.024, 0.008, STEEL, 8, "XZ")
        k.tube("Hook", (x, 0, 0.42), (x, -0.06, 0.42), 0.005, BLACK, sides=5)
    for i in range(6):
        x = -1.0 + i * 0.17
        k.tube("Grip", (x, -0.05, -0.12), (x, -0.05, 0.0), 0.018, (WARM, TEAL)[i % 2], sides=8)
        k.tube("Blade", (x, -0.05, -0.3), (x, -0.05, -0.12), 0.006, CHROME, sides=6)
    for x, m in ((0.62, WARM), (0.98, TEAL)):
        # Cordless drills.
        k.tube("Body", (x - 0.1, -0.09, 0.3), (x + 0.1, -0.09, 0.3), 0.042, m, sides=10)
        k.tube("Chuck", (x + 0.1, -0.09, 0.3), (x + 0.17, -0.09, 0.3), 0.022, BLACK, r1=0.014, sides=8)
        tip(b(k, x - 0.03, -0.09, 0.08, 0.05, 0.05, 0.2, BLACK, 0.01), (x - 0.03, 0, 0.28), 0.15, "Y")
        b(k, x - 0.05, -0.09, 0.03, 0.11, 0.075, 0.06, m, 0.01)
    for i in range(8):
        b(k, 0.45 + (i % 4) * 0.19, -0.075, -0.32 + (i // 4) * 0.15, 0.18, 0.13, 0.11, (TEAL, SAND)[(i + i // 4) % 2], 0.008, taper=(1.05, 1.15))
    for i in range(7):
        k.lathe("Spool", [(0, 0), (0.05, 0), (0.05, 0.01), (0.03, 0.012), (0.03, 0.06), (0.05, 0.062), (0.05, 0.072), (0, 0.072)], rng.choice((WARM, TEAL, GREEN, SAND)), center=(-1.05 + i * 0.13, -0.1, -0.595), sides=12)


@piece("printer-3d")
def printer_3d(k):
    # Stands on a bench.
    b(k, 0, 0, 0, 0.46, 0.46, 0.09, BLACK, 0.012)
    for sx in (-1, 1):
        b(k, sx * 0.2, 0.06, 0.09, 0.03, 0.04, 0.5, STEEL, 0.004)
    b(k, 0, 0.06, 0.57, 0.46, 0.05, 0.035, STEEL, 0.004)
    b(k, 0, 0.05, 0.36, 0.4, 0.03, 0.03, BLACK)
    b(k, 0.05, 0.02, 0.27, 0.07, 0.07, 0.12, WARM, 0.01)
    k.tube("Nozzle", (0.05, 0.02, 0.235), (0.05, 0.02, 0.27), 0.004, CHROME, r1=0.014, sides=8)
    b(k, 0, 0, 0.1, 0.34, 0.34, 0.012, STEEL, 0.003)
    k.lathe("Print", [(0, 0), (0.07, 0), (0.05, 0.05), (0.075, 0.12), (0.066, 0.12), (0, 0.1)], TEAL, center=(0.02, 0.0, 0.112), sides=14)
    face(k, -0.13, -0.231, 0.025, 0.12, 0.05, SCREEN)
    k.tube("Knob", (0.12, -0.23, 0.05), (0.12, -0.245, 0.05), 0.02, CHROME, sides=10)
    k.tube("Spool", (-0.05, 0.1, 0.68), (0.03, 0.1, 0.68), 0.085, SAND, sides=16)


@piece("robot-arm")
def robot_arm(k):
    # A collaborative arm on a pedestal, at rest over a small conveyor of blocks.
    b(k, 0, 0, 0, 0.62, 0.62, 0.04, BLACK, 0.01)
    b(k, 0, 0, 0.04, 0.44, 0.44, 0.7, WALL, 0.012)
    b(k, 0, 0, 0.74, 0.6, 0.6, 0.03, BLACK, 0.008)
    joints = [(0, 0.1, 0.77), (0, 0.1, 0.96), (0.02, 0.16, 1.42), (0.02, -0.2, 1.56), (0.02, -0.24, 1.26)]
    k.lathe("Base", [(0, 0), (0.1, 0), (0.1, 0.02), (0.07, 0.05), (0.065, 0.19), (0, 0.2)], WALL, center=joints[0], sides=18)
    for i, r in enumerate((0.05, 0.042, 0.034)):
        p, q = joints[i + 1], joints[i + 2]
        k.tube("Link", p, q, r, WALL, r1=r * 0.9, sides=14)
        for c in (p, q):
            k.tube("Joint", (c[0] - r * 1.5, c[1], c[2]), (c[0] + r * 1.5, c[1], c[2]), r * 1.25, WARM if c is p else BLACK, sides=14)
    x, y, z = joints[-1]
    b(k, x, y, z - 0.1, 0.09, 0.05, 0.05, BLACK, 0.006)
    for s in (-1, 1):
        b(k, x + s * 0.035, y, z - 0.18, 0.014, 0.035, 0.09, STEEL, 0.003)
    b(k, x, y, z - 0.21, 0.055, 0.055, 0.055, TEAL, 0.004)
    for i in range(3):
        b(k, -0.18 + i * 0.1, -0.22, 0.77, 0.055, 0.055, 0.055 * (1 + i % 2), (TEAL, SAND, GREEN)[i], 0.004)
    k.tube("Lamp", (0.24, 0.24, 0.77), (0.24, 0.24, 0.95), 0.012, BLACK, sides=6)
    k.tube("Lamp", (0.24, 0.24, 0.95), (0.24, 0.24, 1.0), 0.024, GREEN, sides=10)


@piece("vr-stand")
def vr_stand(k):
    k.lathe("Pad", [(0, 0), (0.62, 0), (0.62, 0.012), (0, 0.012)], FABRIC, sides=32)
    ring(k, (0, 0, 0.014), 0.55, 0.008, CYAN, 32)
    b(k, 0, 0.42, 0.012, 0.42, 0.3, 0.98, WALNUT, 0.01)
    b(k, 0, 0.42, 0.99, 0.48, 0.36, 0.025, OAK, 0.006)
    # Headset on a head-shaped rest, two controllers.
    k.lathe("Rest", [(0, 0), (0.06, 0), (0.025, 0.05), (0.03, 0.12), (0.08, 0.18), (0.085, 0.26), (0.05, 0.33), (0, 0.345)], WALL, center=(0, 0.45, 1.015), sides=14)
    b(k, 0, 0.345, 1.2, 0.2, 0.1, 0.11, WALL, 0.03, seg=3)
    face(k, 0, 0.2945, 1.225, 0.15, 0.06, INK)
    ring(k, (0, 0.44, 1.25), 0.1, 0.012, BLACK, 14)
    for s in (-1, 1):
        k.tube("Grip", (s * 0.17, 0.36, 1.015), (s * 0.17, 0.42, 1.12), 0.016, BLACK, sides=8)
        ring(k, (s * 0.17, 0.43, 1.15), 0.045, 0.007, BLACK, 12)
    k.tube("Mast", (0.2, 0.55, 1.0), (0.2, 0.55, 2.0), 0.014, BLACK, sides=8)
    monitor(k, 0, 0.53, 1.62, 0.72, 0.42, content=chart)


@piece("globe-table")
def globe_table(k):
    # A network of points on a sphere over a lit plinth; the arcs are the links.
    k.lathe("Plinth", [(0, 0), (0.5, 0), (0.5, 0.05), (0.42, 0.08), (0.36, 0.62), (0.52, 0.74), (0.54, 0.8), (0.5, 0.82), (0.4, 0.8), (0, 0.8)], BLACK, sides=32)
    ring(k, (0, 0, 0.822), 0.47, 0.01, CYAN, 32)
    ring(k, (0, 0, 0.06), 0.48, 0.008, CYAN, 32)
    c, r = (0, 0, 1.36), 0.42
    k.lathe("Core", [(0, -0.3), (0.15, -0.26), (0.26, -0.15), (0.3, 0), (0.26, 0.15), (0.15, 0.26), (0, 0.3)], INK, center=c, sides=20)
    for i in range(3):
        a = i * math.pi / 3
        n = 28
        for j in range(n):
            p, q = (math.tau * v / n for v in (j, j + 1))
            at = lambda t: (r * math.cos(t) * math.cos(a), r * math.cos(t) * math.sin(a), c[2] + r * math.sin(t))
            k.tube("Meridian", at(p), at(q), 0.0035, STEEL, sides=4, caps=False)
    for z in (-0.21, 0, 0.21):
        ring(k, (0, 0, c[2] + z), math.sqrt(r * r - z * z), 0.0035, STEEL, 28)
    rng = random.Random(12)
    points = []
    for i in range(16):
        t, u = rng.uniform(0, math.tau), rng.uniform(-0.8, 0.8)
        s = math.sqrt(1 - u * u)
        p = (r * s * math.cos(t), r * s * math.sin(t), c[2] + r * u)
        points.append(p)
        b(k, p[0], p[1], p[2] - 0.014, 0.028, 0.028, 0.028, (CYAN, GREEN, WARM)[i % 3], 0.006)
    for i in range(0, 14, 2):
        p, q = points[i], points[i + 1]
        mid = [(p[j] + q[j]) / 2 - c[j] for j in range(3)]
        n = math.sqrt(sum(v * v for v in mid)) or 1
        m = tuple(c[j] + mid[j] / n * r * 1.25 for j in range(3))
        k.tube("Arc", p, m, 0.004, CYAN, sides=4, caps=False)
        k.tube("Arc", m, q, 0.004, CYAN, sides=4, caps=False)
    k.tube("Stem", (0, 0, 0.8), (0, 0, 1.08), 0.02, CHROME, sides=10)


# ------------------------------------------------------------------ exhibition and market
@piece("plinth")
def plinth(k):
    # A project on show: a small device under glass, its panel beside it.
    b(k, 0, 0, 0, 0.52, 0.52, 0.05, BLACK, 0.006)
    b(k, 0, 0, 0.05, 0.6, 0.6, 0.85, WALL, 0.012)
    b(k, 0, 0, 0.9, 0.62, 0.62, 0.02, OAK, 0.005)
    b(k, 0, -0.302, 0.12, 0.5, 0.008, 0.015, CYAN)
    b(k, 0, 0, 0.92, 0.5, 0.5, 0.44, GLASS)
    b(k, 0, 0.02, 0.92, 0.3, 0.22, 0.03, BLACK, 0.008)
    b(k, 0, 0.02, 0.95, 0.26, 0.18, 0.012, "CA_Leaves")
    for i in range(5):
        b(k, -0.09 + i * 0.045, 0.02 + 0.04 * (i % 2), 0.962, 0.03, 0.03, 0.02 + 0.02 * (i % 3), (BLACK, CHROME, WARM)[i % 3], 0.003)
    for s in (-1, 1):
        ring(k, (s * 0.05, 0.03, 1.13), 0.07, 0.007, CYAN if s > 0 else VIOLET, 16, "XZ")
    tip(b(k, 0, -0.33, 0.78, 0.4, 0.012, 0.15, BLACK, 0.004), (0, -0.33, 0.78), -0.4)
    for j in range(3):
        tip(face(k, -0.04 * j, -0.3365, 0.885 - 0.035 * j, 0.3 - 0.08 * j, 0.013, SIGN), (0, -0.33, 0.78), -0.4)


@piece("goods-shelf")
def goods_shelf(k):
    # Double-sided display shelf with boxes, shirts and mugs of the shop.
    w, h = 1.8, 1.5
    for s in (-1, 1):
        b(k, s * (w / 2 - 0.02), 0, 0, 0.04, 0.5, h, WALNUT, 0.005)
    b(k, 0, 0, 0.05, w - 0.06, 0.02, h - 0.08, OAK)
    rng = random.Random(15)
    for i, z in enumerate((0.1, 0.55, 1.0, 1.46)):
        b(k, 0, 0, z, w - 0.06, 0.48, 0.03, OAK, 0.004)
        if i == 3:
            continue
        b(k, 0, -0.235, z - 0.012, w - 0.1, 0.012, 0.012, LIGHT)
        for side in (-1, 1):
            u = -w / 2 + 0.16
            while u < w / 2 - 0.12:
                kind = rng.randrange(3)
                m = rng.choice((TEAL, SAND, LINEN, "CA_Banner", FABRIC))
                if kind == 0:
                    b(k, u, side * 0.13, z + 0.03, 0.17, 0.12, rng.uniform(0.18, 0.28), m)
                elif kind == 1:
                    for j in range(4):
                        b(k, u, side * 0.13, z + 0.03 + j * 0.03, 0.2, 0.18, 0.027, rng.choice((TEAL, SAND, LINEN, FABRIC)))
                else:
                    for at, tone in ((-0.04, m), (0.07, WALL)):
                        k.tube("Tin", (u + at, side * 0.13, z + 0.03), (u + at, side * 0.13, z + 0.14), 0.042, tone, sides=10)
                u += 0.27


@piece("counter")
def counter(k):
    # Service counter with a till; staff stand behind it (+Y).
    b(k, 0, 0, 0.08, 2.4, 0.6, 0.94, WALNUT, 0.01)
    b(k, 0, 0.03, 0, 2.3, 0.5, 0.08, BLACK)
    for i in range(38):
        b(k, -1.16 + i * 2.32 / 37, -0.31, 0.12, 0.035, 0.03, 0.86, OAK)
    b(k, 0, -0.02, 1.02, 2.5, 0.72, 0.045, "CA_Terrazzo", 0.012)
    b(k, 0, -0.325, 0.095, 2.3, 0.012, 0.018, LIGHT)
    b(k, 0.7, 0.05, 1.065, 0.2, 0.16, 0.02, BLACK, 0.005)
    tip(b(k, 0.7, 0.05, 1.1, 0.34, 0.02, 0.24, BLACK, 0.006), (0.7, 0.05, 1.1), 0.3)
    tip(face(k, 0.7, 0.0395, 1.115, 0.31, 0.21, SCREEN), (0.7, 0.05, 1.1), 0.3)
    b(k, 0.36, -0.12, 1.065, 0.08, 0.14, 0.025, BLACK, 0.008)
    face(k, 0.36, -0.1905, 1.07, 0.05, 0.012, GREEN)
    b(k, -0.7, 0.0, 1.065, 0.44, 0.32, 0.02, OAK, 0.004)
    for i in range(3):
        b(k, -0.82 + i * 0.12, 0.0, 1.085, 0.1, 0.2, 0.13, (TEAL, SAND, LINEN)[i], 0.005)


@piece("stall")
def stall(k):
    # A stand in the hall: table, awning with a scalloped edge, sample boards.
    for sx in (-1, 1):
        for sy, h in ((-0.38, 2.1), (0.38, 2.4)):
            b(k, sx * 1.1, sy, 0, 0.055, 0.055, h, OAK, 0.005)
        k.tube("Rafter", (sx * 1.1, -0.72, 1.98), (sx * 1.1, 0.42, 2.42), 0.022, OAK, sides=8)
    n = 10
    for i in range(n):
        x0, x1 = -1.2 + i * 2.4 / n, -1.2 + (i + 1) * 2.4 / n
        m = TEAL if i % 2 else LINEN
        k.mesh("Awning", [(x0, -0.75, 1.99), (x1, -0.75, 1.99), (x1, 0.44, 2.45), (x0, 0.44, 2.45), (x0, -0.75, 2.01), (x1, -0.75, 2.01), (x1, 0.44, 2.47), (x0, 0.44, 2.47)],
               [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6)], m)
        xm = (x0 + x1) / 2
        k.mesh("Scallop", [(x0, -0.755, 2.0), (x0, -0.755, 1.86), (xm, -0.755, 1.8), (x1, -0.755, 1.86), (x1, -0.755, 2.0), (x0, -0.745, 2.0), (x0, -0.745, 1.86), (xm, -0.745, 1.8), (x1, -0.745, 1.86), (x1, -0.745, 2.0)],
               [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)], m)
    b(k, 0, 0, 0.12, 2.1, 0.62, 0.7, WALNUT, 0.008)
    b(k, 0, -0.05, 0.84, 2.24, 0.78, 0.045, OAK, 0.008)
    b(k, 0, -0.32, 0.2, 1.9, 0.012, 0.5, TEAL)
    face(k, 0, -0.3275, 0.5, 0.8, 0.05, SIGN)
    face(k, 0, -0.3275, 0.38, 0.5, 0.03, SIGN)
    for i in range(3):
        x = -0.72 + i * 0.5
        tip(b(k, x, 0.02, 0.885, 0.38, 0.025, 0.28, BLACK, 0.006), (x, 0.02, 0.885), -0.25)
        tip(face(k, x, 0.0065, 0.9, 0.35, 0.25, SCREEN), (x, 0.02, 0.885), -0.25)
        for j in range(3):
            tip(face(k, x - 0.04 * j, 0.0055, 1.09 - j * 0.06, 0.2 - 0.05 * j, 0.025, (CYAN, GREEN, WARM)[(i + j) % 3]), (x, 0.02, 0.885), -0.25)
    for i in range(6):
        b(k, 0.72 + (i % 3) * 0.13, -0.15 + (i // 3) * 0.17, 0.885, 0.11, 0.14, 0.08, (SAND, TEAL, LINEN)[i % 3], 0.005)
    for i in range(7):
        k.lathe("Bulb", [(0, -0.05), (0.025, -0.035), (0.03, -0.015), (0.012, 0.01), (0, 0.01)], LIGHT, center=(-0.96 + i * 0.32, -0.6, 1.96), sides=8)


@piece("easel-screen")
def easel_screen(k):
    for s in (-1, 1):
        k.tube("Leg", (s * 0.42, -0.12, 0), (s * 0.12, 0.05, 1.75), 0.017, OAK, sides=8)
    k.tube("Leg", (0, 0.48, 0), (0, 0.07, 1.7), 0.017, OAK, sides=8)
    parts = [b(k, 0, -0.03, 0.72, 0.72, 0.035, 1.0, BLACK, 0.008), face(k, 0, -0.0485, 0.74, 0.68, 0.96, SCREEN)]
    for i in range(4):
        parts.append(face(k, 0, -0.0495, 1.42 - i * 0.2, 0.52 - 0.07 * (i % 2), 0.1 if i == 0 else 0.03, (CYAN, SIGN, SIGN, WARM)[i]))
    b(k, 0, -0.06, 0.68, 0.7, 0.09, 0.025, OAK, 0.004)
    for p in parts:
        tip(p, (0, 0, 0.72), -0.09)


@piece("trophy-stand")
def trophy_stand(k):
    b(k, 0, 0, 0, 0.56, 0.56, 0.04, BLACK, 0.006)
    b(k, 0, 0, 0.04, 0.48, 0.48, 0.95, WALNUT, 0.01, taper=(0.9, 0.9))
    b(k, 0, 0, 0.99, 0.5, 0.5, 0.03, BLACK, 0.006)
    face(k, 0, -0.232, 0.6, 0.22, 0.1, GOLD)
    k.lathe("Cup", [(0, 0), (0.1, 0), (0.1, 0.03), (0.03, 0.06), (0.024, 0.16), (0.05, 0.2), (0.13, 0.3), (0.155, 0.46), (0.145, 0.46), (0.11, 0.31), (0, 0.24)], GOLD, center=(0, 0, 1.02), sides=24)
    for s in (-1, 1):
        ring(k, (s * 0.155, 0, 1.39), 0.065, 0.011, GOLD, 14, "XZ", math.pi * 1.15, -math.pi / 2 - 0.1 if s > 0 else math.pi / 2 - 0.35)
    b(k, 0, -0.2, 1.015, 0.36, 0.02, 0.012, LIGHT)


@piece("vending")
def vending(k):
    b(k, 0, 0, 0.05, 0.95, 0.75, 1.85, TEAL, 0.02, seg=2)
    b(k, 0, 0, 0, 0.86, 0.66, 0.05, BLACK)
    b(k, -0.12, -0.372, 0.45, 0.62, 0.02, 1.35, INK, 0.006)
    rng = random.Random(3)
    for r in range(5):
        b(k, -0.12, -0.385, 0.52 + r * 0.25, 0.58, 0.012, 0.012, LIGHT if r == 4 else STEEL)
        for i in range(6):
            k.tube("Can", (-0.36 + i * 0.096, -0.395, 0.535 + r * 0.25), (-0.36 + i * 0.096, -0.395, 0.68 + r * 0.25), 0.033, rng.choice((SAND, WALL, "CA_Banner", GREEN, WARM)), sides=8)
    b(k, 0.34, -0.378, 1.05, 0.2, 0.012, 0.5, BLACK, 0.004)
    face(k, 0.34, -0.3855, 1.38, 0.15, 0.11, SCREEN)
    for i in range(9):
        b(k, 0.295 + (i % 3) * 0.045, -0.387, 1.14 + (i // 3) * 0.05, 0.03, 0.006, 0.032, WALL)
    b(k, -0.12, -0.378, 0.18, 0.6, 0.012, 0.18, BLACK, 0.004)


# ------------------------------------------------------------------ building services
@piece("ups-cabinet")
def ups_cabinet(k):
    b(k, 0, 0, 0.06, 0.82, 0.8, 1.94, WALL, 0.008)
    b(k, 0, 0, 0, 0.76, 0.72, 0.06, BLACK)
    b(k, 0, -0.405, 0.1, 0.78, 0.012, 1.86, WALL, 0.004)
    for r in range(2):
        for i in range(9):
            b(k, 0, -0.414, 0.2 + r * 0.55 + i * 0.045, 0.6, 0.01, 0.022, BLACK)
    b(k, 0, -0.414, 1.42, 0.34, 0.01, 0.24, BLACK, 0.004)
    face(k, 0, -0.4205, 1.45, 0.29, 0.18, SCREEN)
    for i in range(5):
        face(k, -0.1 + i * 0.05, -0.4215, 1.49, 0.03, 0.03 + 0.02 * i, GREEN)
    face(k, 0.28, -0.4205, 1.6, 0.03, 0.03, GREEN)
    face(k, 0.28, -0.4205, 1.54, 0.03, 0.03, WARM)
    b(k, 0.34, -0.42, 0.95, 0.03, 0.03, 0.2, STEEL, 0.006)
    face(k, 0, -0.4125, 1.8, 0.78, 0.025, WARM)


@piece("pump-unit")
def pump_unit(k):
    b(k, 0, 0, 0, 1.8, 1.0, 0.12, "CA_Concrete", 0.012)
    b(k, 0, 0, 0.12, 1.6, 0.7, 0.05, BLACK, 0.006)
    # Motor with cooling fins, coupling, pump volute, risers with a valve wheel and a gauge.
    k.tube("Motor", (-0.7, 0, 0.5), (-0.1, 0, 0.5), 0.2, TEAL, sides=18)
    for i in range(7):
        k.tube("Fin", (-0.63 + i * 0.07, 0, 0.5), (-0.615 + i * 0.07, 0, 0.5), 0.225, TEAL, sides=18)
    b(k, -0.4, 0, 0.17, 0.4, 0.26, 0.16, BLACK)
    b(k, -0.4, 0, 0.68, 0.2, 0.18, 0.1, STEEL, 0.008)
    k.tube("Shaft", (-0.1, 0, 0.5), (0.2, 0, 0.5), 0.05, CHROME, sides=10)
    k.tube("Volute", (0.16, 0, 0.5), (0.42, 0, 0.5), 0.27, TEAL, sides=20)
    k.tube("Inlet", (0.42, 0, 0.5), (0.72, 0, 0.5), 0.1, STEEL, sides=14)
    k.tube("Riser", (0.29, 0, 0.7), (0.29, 0, 2.8), 0.085, STEEL, sides=14)
    k.tube("Riser", (0.72, 0, 0.42), (0.72, 0, 2.8), 0.085, STEEL, sides=14)
    for x, z in ((0.29, 0.95), (0.29, 1.9), (0.72, 0.8), (0.72, 1.9), (0.29, 2.55), (0.72, 2.55)):
        k.tube("Flange", (x, 0, z), (x, 0, z + 0.05), 0.13, STEEL, sides=14)
    for x in (0.29, 0.72):
        k.tube("Stem", (x, -0.08, 1.35), (x, -0.24, 1.35), 0.014, CHROME, sides=6)
        ring(k, (x, -0.24, 1.35), 0.1, 0.012, "CA_Banner", 16, "XZ")
        b(k, x, -0.24, 1.34, 0.19, 0.012, 0.018, "CA_Banner")
    k.tube("Gauge", (0.29, -0.08, 1.7), (0.29, -0.13, 1.7), 0.06, CHROME, sides=16)
    k.tube("Dial", (0.29, -0.13, 1.7), (0.29, -0.132, 1.7), 0.052, WALL, sides=16)
    b(k, 0.29, -0.133, 1.7, 0.006, 0.002, 0.04, "CA_Banner")


@piece("pipe-run", hanging=True)
def pipe_run(k):
    # Three insulated pipes on hangers, 3 m long; z = 0 is the underside.
    for y, r, m in ((-0.28, 0.1, STEEL), (0.0, 0.1, TEAL), (0.25, 0.065, STEEL)):
        k.tube("Pipe", (-1.5, y, 0.12), (1.5, y, 0.12), r, m, sides=14, caps=False)
        for x in (-0.75, 0.75):
            k.tube("Band", (x - 0.03, y, 0.12), (x + 0.03, y, 0.12), r + 0.012, BLACK, sides=14)
    for x in (-1.1, 1.1):
        b(k, x, 0, -0.02, 0.05, 0.86, 0.035, BLACK)
        for y in (-0.41, 0.41):
            k.tube("Rod", (x, y, 0), (x, y, 0.9), 0.007, STEEL, sides=5, caps=False)


@piece("turnstile")
def turnstile(k):
    # Security gate: cabinet with card reader, glass wing across the lane on its east side.
    b(k, -0.42, 0, 0, 0.24, 1.2, 0.98, STEEL, 0.02, seg=2)
    b(k, -0.42, 0, 0.98, 0.26, 1.22, 0.025, BLACK, 0.01)
    b(k, -0.42, 0.42, 1.005, 0.13, 0.18, 0.02, INK, 0.005)
    b(k, -0.42, 0.42, 1.022, 0.09, 0.02, 0.004, GREEN)
    b(k, -0.42, -0.606, 0.72, 0.1, 0.012, 0.1, GREEN, 0.004)
    b(k, -0.42, 0, 0.1, 0.245, 0.9, 0.02, CYAN)
    # The wing stands open along the lane.
    b(k, -0.275, 0.1, 0.22, 0.014, 0.5, 0.66, GLASS)
    k.tube("Hinge", (-0.285, 0.36, 0.2), (-0.285, 0.36, 0.9), 0.022, CHROME, sides=10)


@piece("video-wall", hanging=True)
def video_wall(k):
    # Ten panels, two rows; back on the wall at y = 0, z = 0 is the middle.
    w, h = 1.16, 0.66
    rng = random.Random(17)
    b(k, 0, -0.03, -h - 0.04, w * 5 + 0.1, 0.06, h * 2 + 0.08, BLACK, 0.008)
    for r in range(2):
        for c in range(5):
            x, z = (c - 2) * w, (r - 1) * h
            face(k, x, -0.0615, z + 0.006, w - 0.012, h - 0.012, SCREEN)
            kind = (r * 5 + c) % 4
            if kind == 0:
                chart(k, x, -0.0628, z, w, h)
            elif kind == 1:
                code(k, x, -0.0628, z, w, h, rng, rows=8)
            elif kind == 2:
                # A map of sites and links.
                pts = [(x + rng.uniform(-0.45, 0.45), z + rng.uniform(0.12, 0.55)) for _ in range(6)]
                for i, (u, v) in enumerate(pts):
                    face(k, u, -0.0632, v, 0.035, 0.035, (CYAN, GREEN, WARM)[i % 3])
                for (u, v), (s, t) in zip(pts, pts[1:]):
                    k.tube("Link", (u, -0.063, v + 0.017), (s, -0.063, t + 0.017), 0.003, CYAN, sides=3, caps=False)
            else:
                for i in range(18):
                    face(k, x - 0.46 + i * 0.054, -0.0628, z + 0.14, 0.03, 0.1 + 0.32 * abs(math.sin(i * 0.7) * math.cos(i * 0.31)), (CYAN, VIOLET)[i % 7 == 0])


# ------------------------------------------------------------------ comfort and nature
@piece("phone-booth")
def phone_booth(k):
    b(k, 0, 0, 0, 1.05, 1.05, 0.08, BLACK, 0.01)
    b(k, 0, 0, 2.15, 1.05, 1.05, 0.12, BLACK, 0.01)
    b(k, 0, 0.49, 0.08, 1.05, 0.07, 2.07, TEAL, 0.008)
    for s in (-1, 1):
        b(k, s * 0.49, 0, 0.08, 0.07, 1.05, 2.07, TEAL, 0.008)
    b(k, 0, -0.5, 0.1, 0.9, 0.03, 2.03, GLASS)
    for s in (-1, 1):
        b(k, s * 0.44, -0.5, 0.08, 0.05, 0.05, 2.07, BLACK)
    k.tube("Pull", (0.34, -0.56, 0.9), (0.34, -0.56, 1.3), 0.013, CHROME, sides=8)
    b(k, 0, 0.3, 0.98, 0.9, 0.34, 0.03, OAK, 0.006)
    soft(k, 0, 0.05, 0.6, 0.36, 0.34, 0.09, FABRIC, 0.035)
    k.tube("Post", (0, 0.05, 0.08), (0, 0.05, 0.6), 0.025, BLACK, sides=8)
    b(k, 0, 0, 2.138, 0.5, 0.5, 0.013, LIGHT)


@piece("tree-indoor")
def tree_indoor(k):
    k.lathe("Tub", [(0, 0), (0.42, 0), (0.5, 0.05), (0.56, 0.5), (0.52, 0.5), (0.48, 0.42), (0, 0.42)], WALL, sides=24)
    k.lathe("Soil", [(0.48, 0.43), (0, 0.45)], "CA_Bark", sides=16)
    rng = random.Random(31)
    top = (0.04, 0.02, 2.2)
    k.tube("Trunk", (0, 0, 0.4), top, 0.055, "CA_Bark", r1=0.03, sides=8)
    ends = [top]
    for i in range(6):
        a = i * 1.05 + rng.uniform(-0.2, 0.2)
        start = (0.02, 0.01, 1.35 + 0.14 * i)
        end = (0.5 * math.cos(a), 0.5 * math.sin(a), 2.05 + 0.14 * i)
        k.tube("Branch", start, end, 0.022, "CA_Bark", r1=0.01, sides=5, caps=False)
        ends.append(end)
        ends.append(tuple((start[j] * 0.4 + end[j] * 0.6) for j in range(3)))
    for e in ends:
        for j in range(7):
            leaf(k, e, j * 0.9 + rng.uniform(-0.3, 0.3), rng.uniform(0.3, 0.46), rng.uniform(0.7, 1.3), rng.uniform(0.11, 0.16), "CA_LeafTip" if rng.random() < 0.3 else "CA_Leaves")


@piece("hanging-planter", hanging=True)
def hanging_planter(k):
    # z = 0 is the ceiling.
    for s in (-1, 1):
        k.tube("Wire", (s * 0.75, 0, -1.0), (s * 0.75, 0, 0), 0.004, STEEL, sides=5, caps=False)
    b(k, 0, 0, -1.2, 1.8, 0.28, 0.2, WALNUT, 0.008)
    rng = random.Random(14)
    for i in range(13):
        x = -0.84 + i * 0.14
        leaf(k, (x, 0, -1.03), rng.uniform(0, 6.28), rng.uniform(0.22, 0.36), 0.6, 0.06, "CA_Leaves")
        for s in (-1, 1):
            # Trailing stems over the edge.
            n = rng.randrange(3, 6)
            for j in range(n):
                z = -1.05 - j * 0.12
                leaf(k, (x + rng.uniform(-0.03, 0.03), s * 0.15, z), s * math.pi / 2 + rng.uniform(-0.7, 0.7), 0.13, 1.7, 0.06, "CA_LeafTip" if j == n - 1 else "CA_Leaves")


@piece("telescope")
def telescope(k):
    for i in range(3):
        a = i * math.tau / 3 + math.pi / 2
        k.tube("Leg", (0.42 * math.cos(a), 0.42 * math.sin(a), 0), (0.04 * math.cos(a), 0.04 * math.sin(a), 1.12), 0.018, OAK, sides=8)
    k.tube("Head", (0, 0, 1.08), (0, 0, 1.24), 0.04, BLACK, sides=12)
    k.tube("Tube", (0, 0.36, 1.2), (0, -0.44, 1.38), 0.05, WALL, r1=0.062, sides=18)
    k.tube("Hood", (0, -0.44, 1.38), (0, -0.56, 1.407), 0.072, BLACK, sides=18)
    k.tube("Lens", (0, -0.555, 1.405), (0, -0.565, 1.408), 0.06, SCREEN, sides=18)
    k.tube("Eye", (0, 0.36, 1.2), (0, 0.48, 1.173), 0.024, CHROME, sides=12)


@piece("city-model")
def city_model(k):
    # The city on a table: towers of the central square and the districts round it.
    b(k, 0, 0, 0.1, 2.3, 1.5, 0.62, WALNUT, 0.012)
    b(k, 0, 0, 0, 2.1, 1.3, 0.1, BLACK)
    b(k, 0, 0, 0.72, 2.4, 1.6, 0.05, BLACK, 0.01)
    b(k, 0, 0, 0.77, 2.26, 1.46, 0.012, WALL)
    b(k, 0, 0, 0.782, 2.26, 0.09, 0.003, INK)
    b(k, 0, 0, 0.782, 0.09, 1.46, 0.0032, INK)
    ring(k, (0, 0, 0.784), 0.27, 0.006, CYAN, 28)
    rng = random.Random(19)
    for i in range(3):
        b(k, 0, 0, 0.782 + i * 0.12, 0.15 - i * 0.03, 0.15 - i * 0.03, 0.13, OAK, 0.004)
    k.tube("Mast", (0, 0, 1.14), (0, 0, 1.3), 0.005, CYAN, sides=6)
    for qx in (-1, 1):
        for qy in (-1, 1):
            for i in range(4):
                for j in range(3):
                    x, y = qx * (0.22 + i * 0.25), qy * (0.17 + j * 0.21)
                    if math.hypot(x, y) < 0.36:
                        continue
                    if rng.random() < 0.2:
                        for t in range(3):
                            k.lathe("Tree", [(0, 0), (0.028, 0.02), (0.02, 0.06), (0, 0.075)], "CA_Leaves", center=(x + rng.uniform(-0.06, 0.06), y + rng.uniform(-0.05, 0.05), 0.782), sides=7)
                        continue
                    h = rng.uniform(0.05, 0.22)
                    b(k, x, y, 0.782, rng.uniform(0.1, 0.16), rng.uniform(0.09, 0.13), h, rng.choice((OAK, WALL, WALL, STEEL, TEAL)), 0.004)


# ------------------------------------------------------------------ arena
@piece("battle-desk")
def battle_desk(k):
    b(k, 0, 0, 0.7, 1.6, 0.76, 0.04, BLACK, 0.01)
    for s in (-1, 1):
        k.tube("Leg", (s * 0.72, -0.3, 0), (s * 0.66, 0.05, 0.7), 0.026, STEEL, sides=8)
        k.tube("Leg", (s * 0.72, 0.32, 0), (s * 0.66, 0.05, 0.7), 0.026, STEEL, sides=8)
    b(k, 0, 0.37, 0.24, 1.5, 0.03, 0.48, INK, 0.006)
    b(k, 0, 0.388, 0.44, 1.3, 0.008, 0.03, CYAN)
    b(k, 0, -0.381, 0.712, 1.5, 0.006, 0.012, CYAN)
    rng = random.Random(23)
    b(k, 0, 0.22, 0.74, 0.28, 0.2, 0.012, STEEL, 0.004)
    k.tube("Stand", (0, 0.24, 0.75), (0, 0.22, 1.05), 0.02, STEEL, sides=8)
    monitor(k, -0.06, 0.16, 0.87, 0.82, 0.38, content=code, rng=rng)
    monitor(k, 0.58, 0.08, 0.87, 0.36, 0.38, yaw=-0.45, content=chart)
    b(k, -0.05, -0.17, 0.74, 0.86, 0.34, 0.004, INK, 0.001)
    keyboard(k, -0.14, -0.17, 0.744)
    b(k, 0.2, -0.17, 0.744, 0.064, 0.108, 0.028, BLACK, 0.012, seg=2)
    # Computer on the desk with lit fans behind glass.
    b(k, -0.65, 0.12, 0.74, 0.21, 0.42, 0.44, BLACK, 0.008)
    b(k, -0.65, -0.092, 0.75, 0.19, 0.006, 0.42, INK)
    for i, m in enumerate((CYAN, VIOLET, CYAN)):
        ring(k, (-0.65, -0.098, 0.82 + i * 0.13), 0.052, 0.006, m, 14, "XZ")


@piece("arena-screen", hanging=True)
def arena_screen(k):
    # The big LED wall over the stage: z = 0 is the middle; the picture shows on both sides.
    w, h = 6.6, 2.5
    b(k, 0, 0, -h / 2 - 0.08, w + 0.16, 0.3, h + 0.16, BLACK, 0.02)
    for s in (-1, 1):
        y = lambda e: s * -(0.151 + e)
        start = len(k.parts)
        face(k, 0, -0.152, -h / 2, w, h, SCREEN)
        for i, m in enumerate((CYAN, WARM)):
            x = -1.75 + i * 3.5
            face(k, x, -0.154, 0.76, 2.6, 0.16, m)
            code(k, x, -0.154, -1.05, 2.7, 1.7, random.Random(40 + i), rows=11)
        face(k, 0, -0.154, -1.05, 0.02, 2.0, SIGN)
        k.mesh("Diamond", [(-0.22, -0.155, 0.1), (0, -0.155, -0.14), (0.22, -0.155, 0.1), (0, -0.155, 0.34)], [(0, 1, 2, 3)], GOLD)
        if s < 0:
            from mathutils import Matrix
            for p in k.parts[start:]:
                p.matrix_world = Matrix.Rotation(math.pi, 4, "Z") @ p.matrix_world
    b(k, 0, 0, -h / 2 - 0.16, w - 0.6, 0.06, 0.06, CYAN)
    for x in (-2.4, 0, 2.4):
        k.tube("Cable", (x, 0, h / 2 + 0.08), (x, 0, h / 2 + 1.95), 0.012, STEEL, sides=6, caps=False)


@piece("light-truss", hanging=True)
def light_truss(k):
    # 4 m along x; z = 0 is its top.
    q = 0.16
    for sy in (-1, 1):
        for z in (-0.04, -0.04 - 2 * q):
            k.tube("Chord", (-2, sy * q, z), (2, sy * q, z), 0.018, STEEL, sides=6)
    n = 8
    for i in range(n):
        x0, x1 = -2 + i * 4 / n, -2 + (i + 1) * 4 / n
        lo, hi = -0.04 - 2 * q, -0.04
        a, c = (lo, hi) if i % 2 else (hi, lo)
        for sy in (-1, 1):
            k.tube("Web", (x0, sy * q, a), (x1, sy * q, c), 0.009, STEEL, sides=5, caps=False)
    for i in range(5):
        x = -1.6 + i * 0.8
        s = (-1, 1)[i % 2]
        k.tube("Yoke", (x, 0, -0.36), (x, 0, -0.5), 0.012, BLACK, sides=6)
        p, d = (x, 0.06 * s, -0.5), (x, -0.14 * s, -0.78)
        k.tube("Lamp", p, d, 0.075, BLACK, r1=0.1, sides=12)
        e = tuple(d[j] + (d[j] - p[j]) * 0.02 for j in range(3))
        k.tube("Beam", d, e, 0.088, LIGHT, sides=12)


def main():
    ok.PIECES, ok.HANGING = PIECES, HANGING
    ok.main()


if __name__ == "__main__":
    main()
