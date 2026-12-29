"""Furniture of the dearer homes, and everything a player can buy for a home. One named node per piece.

    node scripts/blender/run-blender.mjs scripts/blender/home_furniture.py .cache/assets/home-furniture.glb assets-src/blender/home-furniture.blend

The second file beside starter_home.py, whose helpers, materials and conventions it shares: Blender metres, front faces -Y
(three.js +Z), origin on the floor under the middle; pieces for a wall have their back at y = 0 and their middle at z = 0.
What can be bought carries its code of backend/src/config/homes.ts as its name. Sizes of what stands on the floor are
repeated in src/features/interiors/pieceSizes.ts; tests/assets/offices.test.ts compares them.
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import starter_home as home
import office_kit as kit
import ca_lib as ca

home.PIECES.clear()
home.HANGING.clear()
paint, piece, b, soft, tube, tip = home.paint, home.piece, home.b, home.soft, home.tube, kit.tip
OAK, WALNUT, WHITE, INK, STEEL, GREY = home.OAK, home.WALNUT, home.WHITE, home.INK, home.STEEL, home.GREY
BRASS, STONE, LINEN, GREEN = "#c2a064", "#d9d6cf", "#d6cdbd", "#5f7a68"
LEAVES = ("#3f7a48", "#4f8f55", "#2f6640")


def bar(k, a, c, r=0.012, color=INK, sides=8):
    return tube(k, a, c, r, paint(color, True), sides=sides)


def stand(obj, at, angle, axis):
    """Turns a part made at the origin and puts it somewhere."""
    obj.matrix_world = Matrix.Translation(Vector(at)) @ Matrix.Rotation(angle, 4, axis)


def books(k, rng, x, y, z, width, colors=("#4d6c8c", "#b9694a", "#e0c069", "#5c7f63", "#ece9e2", "#2f3b4c")):
    end = x + width
    while x < end - 0.02:
        t = rng.uniform(0.02, 0.045)
        b(k, x + t / 2, y, z, t - 0.002, rng.uniform(0.15, 0.19), rng.uniform(0.17, 0.24), paint(rng.choice(colors)))
        x += t


# ------------------------------------------------------------------ the homes' own
@piece("large-bed")
def large_bed(k):
    w, d = 1.8, 2.15
    b(k, 0, -0.02, 0.1, w, d - 0.06, 0.18, WALNUT, 0.014)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b(k, sx * (w / 2 - 0.12), sy * (d / 2 - 0.18), 0, 0.08, 0.08, 0.11, paint(INK))
    # Upholstered headboard in four panels.
    for i in range(4):
        soft(k, -0.675 + i * 0.45, d / 2 - 0.06, 0.2, 0.445, 0.1, 0.86, paint(GREEN), 0.035)
    soft(k, 0, -0.06, 0.27, w - 0.08, d - 0.2, 0.22, paint(WHITE), 0.07)
    soft(k, 0, -0.36, 0.37, w - 0.01, d - 0.76, 0.17, paint(LINEN), 0.075)
    soft(k, 0, 0.33, 0.44, w - 0.02, 0.26, 0.13, paint("#f4f2ec"), 0.055)
    soft(k, 0, -0.78, 0.52, w - 0.02, 0.5, 0.04, paint("#8c5a44"), 0.018)
    for s in (-1, 1):
        tip(soft(k, s * 0.43, 0.78, 0.49, 0.74, 0.4, 0.15, paint("#f4f2ec"), 0.07), (s * 0.43, 0.78, 0.5), 0.3)
        tip(soft(k, s * 0.4, 0.6, 0.55, 0.5, 0.13, 0.32, paint(GREEN if s > 0 else "#c98f4e"), 0.055), (s * 0.4, 0.6, 0.55), -0.45)


@piece("kitchen")
def kitchen(k):
    # From the left: a tall fridge, 2.35 m of worktop with sink and hob, cupboards and a hood above.
    d, left, right = 0.62, -1.5, 1.5
    front = -d / 2
    b(k, left + 0.325, 0.01, 0.08, 0.65, d - 0.03, 2.02, paint("#dfe1e0"), 0.008)
    b(k, left + 0.325, front + 0.012, 0.1, 0.63, 0.02, 0.7, paint(STEEL, True), 0.006)
    b(k, left + 0.325, front + 0.012, 0.82, 0.63, 0.02, 1.26, paint(STEEL, True), 0.006)
    bar(k, (left + 0.58, front - 0.03, 0.95), (left + 0.58, front - 0.03, 1.55), 0.01)
    bar(k, (left + 0.58, front - 0.03, 0.45), (left + 0.58, front - 0.03, 0.74), 0.01)
    x0 = left + 0.65
    w = right - x0
    mid = (x0 + right) / 2
    b(k, 0, 0.05, 0, 2.98, d - 0.14, 0.09, paint(INK))
    b(k, mid, 0.015, 0.08, w, d - 0.05, 0.8, paint(WHITE), 0.004)
    b(k, mid, 0, 0.88, w, d, 0.035, paint(STONE), 0.006)
    n = 4
    for i in range(n):
        x = x0 + w * (i + 0.5) / n
        rows = ((0.1, 0.36), (0.47, 0.39)) if i % 2 else ((0.1, 0.76),)
        for z, h in rows:
            b(k, x, front + 0.02, z, w / n - 0.012, 0.022, h, paint(GREEN), 0.004)
            bar(k, (x - 0.07, front, z + h - 0.05), (x + 0.07, front, z + h - 0.05), 0.006, BRASS, 6)
        b(k, x, 0.13, 1.45, w / n - 0.008, 0.33, 0.65, paint(WHITE), 0.004)
        b(k, x, -0.042, 1.455, w / n - 0.014, 0.018, 0.64, OAK, 0.004)
    b(k, mid, d / 2 - 0.012, 0.915, w, 0.014, 0.535, paint("#e9e4d8"))
    for i in range(1, 5):
        b(k, mid, d / 2 - 0.02, 0.915 + i * 0.107, w, 0.003, 0.004, paint("#c9c2b2"))
    # Sink and tap, hob, pot, board.
    b(k, x0 + 0.42, -0.01, 0.9145, 0.54, 0.4, 0.004, paint(STEEL, True))
    b(k, x0 + 0.42, -0.01, 0.918, 0.47, 0.33, 0.003, paint("#5b636c", True))
    bar(k, (x0 + 0.42, 0.23, 0.915), (x0 + 0.42, 0.23, 1.2), 0.012, BRASS)
    bar(k, (x0 + 0.42, 0.23, 1.2), (x0 + 0.42, 0.04, 1.18), 0.01, BRASS)
    b(k, right - 0.55, -0.01, 0.9145, 0.58, 0.46, 0.006, paint("#14171b"), 0.002)
    for x, y in ((-0.7, 0.1), (-0.4, 0.1), (-0.7, -0.12), (-0.4, -0.12)):
        k.lathe("Ring", [(0.07, 0.9212), (0.08, 0.9212)][::-1], paint("#59616b"), center=(right + x, y, 0), sides=18)
    k.lathe("Pot", [(0, 0), (0.1, 0), (0.105, 0.02), (0.105, 0.12), (0.095, 0.125), (0.02, 0.145), (0.02, 0.165), (0, 0.165)], paint("#b9694a"), center=(right - 0.4, 0.1, 0.92), sides=18)
    for s in (-1, 1):
        bar(k, (right - 0.4 + s * 0.1, 0.1, 1.0), (right - 0.4 + s * 0.145, 0.1, 1.0), 0.008, INK, 6)
    b(k, right - 0.04, 0.24, 0.915, 0.05, 0.02, 0.02, OAK)


@piece("kitchen-island")
def kitchen_island(k):
    b(k, 0, 0.1, 0, 1.6, 0.5, 0.09, paint(INK))
    b(k, 0, 0.1, 0.09, 1.7, 0.58, 0.79, paint(GREEN), 0.006)
    for i in range(18):
        b(k, -0.82 + i * 1.64 / 17, -0.195, 0.1, 0.05, 0.02, 0.77, WALNUT)
    b(k, 0, 0, 0.88, 1.8, 0.8, 0.04, paint(STONE), 0.01)
    k.lathe("Bowl", [(0, 0.01), (0.06, 0), (0.15, 0.08), (0.143, 0.085), (0.055, 0.018), (0, 0.018)], WALNUT, center=(-0.35, 0.05, 0.92), sides=20)
    for i, c in enumerate(("#c9563c", "#d8a13c", "#7f9f4a")):
        k.lathe("Fruit", [(0, 0), (0.035, 0.012), (0.042, 0.042), (0.03, 0.074), (0, 0.08)], paint(c), center=(-0.35 + 0.055 * math.cos(i * 2.1), 0.05 + 0.055 * math.sin(i * 2.1), 0.945), sides=10)


@piece("bar-stool")
def bar_stool(k):
    kit.legs4(k, 0.26, 0.26, 0.64, 0.015, paint(INK, True), 0.05)
    for s in (-1, 1):
        bar(k, (-0.16, s * 0.16, 0.25), (0.16, s * 0.16, 0.25), 0.009)
        bar(k, (s * 0.16, -0.16, 0.25), (s * 0.16, 0.16, 0.25), 0.009)
    k.lathe("Seat", [(0, 0.63), (0.17, 0.63), (0.185, 0.65), (0.185, 0.68), (0.16, 0.7), (0, 0.69)], WALNUT, sides=24)


@piece("dining-table")
def dining_table(k):
    b(k, 0, 0, 0.71, 1.7, 0.85, 0.035, OAK, 0.012, seg=2)
    b(k, 0, 0, 0.64, 1.4, 0.6, 0.07, OAK, 0.004)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tube(k, (sx * 0.74, sy * 0.33, 0), (sx * 0.67, sy * 0.28, 0.7), 0.018, OAK, r1=0.03, sides=10)
    k.lathe("Vase", [(0, 0), (0.05, 0), (0.075, 0.08), (0.03, 0.2), (0.038, 0.23)], paint("#6f8fa8"), center=(0.1, 0, 0.745), sides=16)
    rng = random.Random(4)
    for i in range(9):
        kit.leaf(k, (0.1, 0, 0.95), i * 2.4, rng.uniform(0.2, 0.3), rng.uniform(0.3, 0.7), 0.045, paint(rng.choice(LEAVES)))


@piece("dining-chair")
def dining_chair(k):
    for sx in (-1, 1):
        tube(k, (sx * 0.2, -0.2, 0), (sx * 0.18, -0.17, 0.43), 0.013, OAK, r1=0.018, sides=8)
        tube(k, (sx * 0.2, 0.22, 0), (sx * 0.18, 0.18, 0.44), 0.014, OAK, r1=0.018, sides=8)
        tube(k, (sx * 0.18, 0.18, 0.44), (sx * 0.2, 0.25, 0.82), 0.018, OAK, r1=0.013, sides=8)
    b(k, 0, 0, 0.4, 0.4, 0.4, 0.03, OAK, 0.006)
    soft(k, 0, -0.005, 0.425, 0.43, 0.42, 0.045, paint(LINEN), 0.02)
    tip(soft(k, 0, 0.225, 0.66, 0.42, 0.028, 0.17, OAK, 0.012), (0, 0.225, 0.7), -0.16)


@piece("home-sofa")
def home_sofa(k):
    w, fabric = 2.2, paint("#7d8a8c")
    for sx in (-1, 1):
        for sy in (-0.34, 0.34):
            tube(k, (sx * 0.96, sy, 0), (sx * 0.96, sy, 0.14), 0.02, WALNUT, sides=8)
    soft(k, 0, 0, 0.13, w, 0.9, 0.16, fabric, 0.04)
    for s in (-1, 1):
        soft(k, s * 0.475, -0.06, 0.28, 0.94, 0.72, 0.17, fabric, 0.06)
        tip(soft(k, s * 0.475, 0.27, 0.42, 0.93, 0.18, 0.38, fabric, 0.075), (0, 0.27, 0.42), -0.2)
        soft(k, s * (w / 2 - 0.085), 0, 0.15, 0.17, 0.9, 0.46, fabric, 0.055)
    soft(k, 0, 0.4, 0.15, w, 0.1, 0.6, fabric, 0.045)
    tip(soft(k, -0.76, 0.08, 0.46, 0.42, 0.13, 0.4, paint("#c98f4e"), 0.055), (-0.76, 0.08, 0.46), -0.42)
    tip(soft(k, 0.72, 0.08, 0.46, 0.42, 0.13, 0.4, paint(LINEN), 0.055, 0.12), (0.72, 0.08, 0.46), -0.4)


@piece("low-table")
def low_table(k):
    b(k, 0, 0, 0.35, 1.1, 0.55, 0.03, WALNUT, 0.012, seg=2)
    b(k, 0, 0, 0.13, 0.94, 0.42, 0.018, OAK, 0.005)
    kit.legs4(k, 0.96, 0.42, 0.35, 0.016, WALNUT)
    b(k, -0.28, 0.02, 0.38, 0.3, 0.22, 0.018, paint("#4d6c8c"), 0.003, 0.2)
    b(k, -0.27, 0.02, 0.398, 0.26, 0.19, 0.015, paint("#e0c069"), 0.003, 0.05)
    k.lathe("Tray", [(0, 0), (0.13, 0), (0.14, 0.02), (0.13, 0.02), (0.122, 0.008), (0, 0.008)], paint(BRASS, True), center=(0.25, 0, 0.38), sides=24)
    k.lathe("Candle", [(0, 0), (0.035, 0), (0.035, 0.08), (0, 0.08)], paint(WHITE), center=(0.27, 0.02, 0.388), sides=14)


@piece("television")
def television(k):
    # The picture hangs in front of the set: 1.4 by 0.79 m, its middle 1.05 m above the floor (TV_GLASS in src/features/interiors/plans/home.ts).
    w, d = 1.8, 0.42
    b(k, 0, 0.01, 0.1, w, d - 0.02, 0.36, OAK, 0.008)
    for i in range(3):
        b(k, -0.6 + i * 0.6, -d / 2 + 0.01, 0.115, 0.585, 0.018, 0.33, paint(WHITE), 0.004)
        b(k, -0.6 + i * 0.6, -d / 2 - 0.002, 0.4, 0.1, 0.01, 0.01, paint(INK))
    for sx in (-1, 1):
        for sy in (-1, 1):
            b(k, sx * 0.8, sy * 0.14, 0, 0.04, 0.04, 0.11, paint(INK))
    b(k, 0, 0.02, 0.46, 0.5, 0.2, 0.015, paint("#1a1d22"), 0.005)
    b(k, 0, 0.05, 0.47, 0.1, 0.04, 0.2, paint("#1a1d22"))
    b(k, 0, 0.03, 0.635, 1.44, 0.04, 0.83, paint("#101216"), 0.008)
    b(k, 0.66, -0.02, 0.46, 0.16, 0.13, 0.05, paint("#1a1d22"), 0.01)
    k.lathe("Vase", [(0, 0), (0.05, 0), (0.06, 0.06), (0.025, 0.12), (0.03, 0.14)], paint("#c9563c"), center=(-0.82, 0, 0.46), sides=14)


@piece("fireplace")
def fireplace(k):
    w, d, stone = 1.6, 0.5, paint(STONE)
    b(k, 0, 0, 0, w, d, 0.05, paint("#5b5f63"), 0.006)
    for s in (-1, 1):
        b(k, s * 0.62, 0.05, 0.05, 0.36, d - 0.1, 1.0, stone, 0.008)
        b(k, s * 0.62, -0.155, 0.12, 0.26, 0.012, 0.86, paint("#e6e3dc"), 0.006)
    b(k, 0, 0.05, 0.72, 0.9, d - 0.1, 0.33, stone, 0.004)
    b(k, 0, 0.03, 1.05, w, d - 0.06, 0.07, stone, 0.014, seg=2)
    b(k, 0, 0.2, 0.05, 0.9, 0.08, 0.68, paint("#2a2523"))
    for s in (-1, 1):
        b(k, s * 0.43, 0.04, 0.05, 0.03, 0.34, 0.68, paint("#3a322e"))
    # Logs on a grate, and the fire.
    for i in range(5):
        bar(k, (-0.24 + i * 0.12, -0.1, 0.12), (-0.24 + i * 0.12, 0.12, 0.12), 0.008, INK, 6)
    for y, z, r in ((-0.04, 0.17, 0.05), (0.07, 0.17, 0.05), (0.02, 0.25, 0.042)):
        tube(k, (-0.28, y, z), (0.28, y + 0.02, z + 0.01), r, WALNUT, sides=9)
    rng = random.Random(2)
    for i in range(9):
        x, h = -0.24 + i * 0.06, rng.uniform(0.14, 0.32) * (1 - abs(i - 4) * 0.12)
        k.lathe("Flame", [(0, 0), (0.035, 0.03), (0.028, h * 0.5), (0, h)], paint("#ff9a3c" if i % 2 else "#ffc76a", glow=True), center=(x, -0.02 + rng.uniform(-0.03, 0.05), 0.24), sides=6)
    # On the mantelpiece.
    k.lathe("Vase", [(0, 0), (0.05, 0), (0.08, 0.09), (0.03, 0.22), (0.04, 0.25)], paint("#4d6c8c"), center=(-0.6, 0.02, 1.12), sides=16)
    for i, h in enumerate((0.2, 0.14)):
        k.lathe("Candle", [(0, 0), (0.026, 0), (0.026, h), (0, h)], paint(WHITE), center=(0.48 + i * 0.09, 0.02, 1.12), sides=12)
    books(k, rng, 0.05, 0.05, 1.12, 0.22)


@piece("piano")
def piano(k):
    w, d, case = 1.5, 0.62, paint("#1b1a1c")
    b(k, 0, 0.13, 0.03, w, 0.34, 1.17, case, 0.008)
    b(k, 0, 0.11, 1.18, w + 0.02, 0.4, 0.03, case, 0.008)
    b(k, 0, -0.17, 0.6, w, 0.27, 0.1, case, 0.008)
    b(k, 0, -0.05, 0.72, w - 0.1, 0.03, 0.12, case)
    b(k, 0, -0.06, 0.98, 0.7, 0.03, 0.02, case)
    tip(b(k, 0, -0.045, 1.0, 0.5, 0.012, 0.26, paint("#f1ede2"), 0.002), (0, -0.045, 1.0), -0.2)
    for s in (-1, 1):
        b(k, s * (w / 2 - 0.035), -0.17, 0.69, 0.07, 0.27, 0.06, case, 0.006)
        b(k, s * (w / 2 - 0.05), -0.25, 0.0, 0.07, 0.07, 0.6, case, 0.006)
        b(k, s * (w / 2 - 0.05), 0.0, 0, 0.08, 0.58, 0.05, case, 0.006)
    n, span = 35, w - 0.16
    b(k, 0, -0.19, 0.7, span, 0.17, 0.012, paint(INK))
    for i in range(n):
        x = -span / 2 + (i + 0.5) * span / n
        b(k, x, -0.2, 0.708, span / n - 0.003, 0.15, 0.014, paint("#f6f3ea"))
        if i % 7 not in (2, 6) and i < n - 1:
            b(k, x + span / n / 2, -0.17, 0.72, 0.02, 0.09, 0.014, paint("#17171a"))
    for i in range(3):
        b(k, -0.08 + i * 0.08, -0.08, 0.06, 0.03, 0.1, 0.012, paint(BRASS, True), 0.004)


@piece("piano-stool")
def piano_stool(k):
    kit.legs4(k, 0.44, 0.24, 0.42, 0.018, paint("#1b1a1c"))
    b(k, 0, 0, 0.4, 0.52, 0.32, 0.05, paint("#1b1a1c"), 0.006)
    soft(k, 0, 0, 0.44, 0.5, 0.3, 0.06, paint("#6b2f2a"), 0.025)


# ------------------------------------------------------------------ what can be bought: at the desk
@piece("workstation")
def workstation(k):
    # A tall tower: a glass side would need its own material, so the lit fans sit in the front.
    for sx in (-1, 1):
        for sy in (-1, 1):
            b(k, sx * 0.09, sy * 0.19, 0, 0.035, 0.06, 0.02, paint(INK))
    b(k, 0, 0.01, 0.02, 0.24, 0.47, 0.48, paint("#e4e5e3"), 0.01)
    b(k, 0, -0.232, 0.03, 0.225, 0.02, 0.46, paint("#17191d"), 0.006)
    for i in range(3):
        z = 0.1 + i * 0.145
        k.parts.append(tip(ring(k, 0.05, 0.062, z), (0, -0.243, z), math.pi / 2))
    b(k, 0.0, 0.0, 0.5, 0.16, 0.3, 0.004, paint("#17191d"))
    b(k, 0.09, -0.15, 0.5, 0.02, 0.02, 0.006, paint("#7dc8ff", glow=True))


def ring(k, inner, outer, z, color="#8ad8ff"):
    k.lathe("Fan", [(inner, 0), (outer, 0), (outer, 0.006), (inner, 0.006)], paint(color, glow=True), center=(0, -0.243, z), sides=22)
    return k.parts.pop()


@piece("second-monitor")
def second_monitor(k):
    # Upright: the picture is 33 by 58 cm, its middle 34 cm above the desk and 1.2 cm before the middle (SECOND_GLASS in the same file).
    b(k, 0, 0.006, 0.035, 0.352, 0.03, 0.61, paint("#1a1d22"), 0.006)
    b(k, 0, 0.035, 0.24, 0.16, 0.035, 0.2, paint("#1a1d22"), 0.01)
    b(k, 0, 0.065, 0, 0.05, 0.02, 0.36, paint(STEEL, True), 0.004)
    b(k, 0, 0.05, 0, 0.22, 0.17, 0.012, paint(STEEL, True), 0.005)


@piece("ergonomic-chair")
def ergonomic_chair(k):
    dark, mesh = paint(INK), paint("#5a6672")
    kit.castors(k, 0.3, mat=paint(STEEL, True))
    bar(k, (0, 0, 0.09), (0, 0, 0.42), 0.026, STEEL, 10)
    b(k, 0, 0.02, 0.39, 0.26, 0.26, 0.05, dark, 0.012)
    soft(k, 0, -0.02, 0.44, 0.52, 0.5, 0.075, mesh, 0.035)
    back = [soft(k, 0, 0.25, 0.56, 0.48, 0.035, 0.5, dark, 0.016), soft(k, 0, 0.228, 0.6, 0.41, 0.03, 0.42, mesh, 0.014), soft(k, 0, 0.2, 0.6, 0.34, 0.05, 0.13, dark, 0.022),
            b(k, 0, 0.29, 0.4, 0.07, 0.03, 0.72, dark, 0.008), soft(k, 0, 0.25, 1.09, 0.3, 0.06, 0.13, mesh, 0.028)]
    for p in back:
        tip(p, (0, 0.24, 0.5), -0.14)
    for s in (-1, 1):
        b(k, s * 0.27, 0.05, 0.42, 0.04, 0.05, 0.24, dark, 0.008)
        b(k, s * 0.2, 0.05, 0.41, 0.17, 0.05, 0.025, dark)
        soft(k, s * 0.28, -0.03, 0.655, 0.09, 0.27, 0.03, dark, 0.013)


@piece("coffee-machine")
def coffee_machine(k):
    red, steel = paint("#a93d2f"), paint(STEEL, True)
    b(k, 0, 0.02, 0, 0.24, 0.32, 0.045, red, 0.008)
    b(k, 0, 0.12, 0.04, 0.24, 0.12, 0.32, red, 0.012)
    b(k, 0, 0.0, 0.25, 0.24, 0.3, 0.12, red, 0.016, seg=2)
    b(k, 0, -0.06, 0.045, 0.19, 0.15, 0.008, steel, 0.002)
    k.lathe("Head", [(0, 0), (0.035, 0), (0.035, 0.03), (0, 0.03)], steel, center=(0, -0.08, 0.222), sides=16)
    tube(k, (0, -0.1, 0.225), (0, -0.21, 0.215), 0.012, paint(INK), sides=8)
    tube(k, (0.09, -0.12, 0.27), (0.1, -0.15, 0.12), 0.006, steel, sides=6)
    k.lathe("Gauge", [(0, 0), (0.022, 0), (0.022, 0.006), (0, 0.006)], paint(WHITE), center=(0, 0, 0), sides=16)
    stand(k.parts[-1], (-0.06, -0.152, 0.31), math.pi / 2, "X")
    k.lathe("Cup", [(0, 0), (0.024, 0), (0.033, 0.055), (0.028, 0.055), (0.02, 0.008), (0, 0.008)], paint(WHITE), center=(0, -0.08, 0.053), sides=14)
    for x in (-0.07, 0.0, 0.07):
        k.lathe("Cup", [(0, 0), (0.024, 0), (0.033, 0.055), (0.028, 0.055), (0.02, 0.008), (0, 0.008)], paint(WHITE), center=(x, 0.06, 0.37), sides=12)


# ------------------------------------------------------------------ to sit on
@piece("reading-chair")
def reading_chair(k):
    leather = paint("#8c5a3c")
    kit.legs4(k, 0.5, 0.52, 0.2, 0.016, WALNUT, 0.06)
    soft(k, 0, 0, 0.19, 0.68, 0.7, 0.12, leather, 0.05)
    soft(k, 0, -0.04, 0.29, 0.54, 0.62, 0.13, leather, 0.055)
    tip(soft(k, 0, 0.3, 0.28, 0.66, 0.14, 0.76, leather, 0.06), (0, 0.3, 0.28), -0.2)
    for s in (-1, 1):
        tip(soft(k, s * 0.33, 0.32, 0.66, 0.1, 0.26, 0.4, leather, 0.045), (s * 0.33, 0.3, 0.28), -0.2)
        soft(k, s * 0.35, 0.0, 0.26, 0.1, 0.62, 0.3, leather, 0.045)
    tip(soft(k, 0.02, 0.16, 0.42, 0.38, 0.12, 0.3, paint("#e0c069"), 0.05), (0, 0.16, 0.42), -0.35)


@piece("loveseat")
def loveseat(k):
    w, fabric = 1.5, paint("#4f6f7a")
    kit.legs4(k, 1.24, 0.56, 0.15, 0.018, OAK, 0.03)
    soft(k, 0, 0, 0.14, w, 0.8, 0.15, fabric, 0.045)
    for s in (-1, 1):
        soft(k, s * 0.31, -0.05, 0.28, 0.61, 0.66, 0.16, fabric, 0.06)
        soft(k, s * (w / 2 - 0.07), 0, 0.15, 0.14, 0.8, 0.42, fabric, 0.055)
    tip(soft(k, 0, 0.31, 0.3, w - 0.1, 0.17, 0.5, fabric, 0.075), (0, 0.31, 0.3), -0.14)
    tip(soft(k, -0.42, 0.1, 0.44, 0.36, 0.12, 0.34, paint("#c98f4e"), 0.05), (-0.42, 0.1, 0.44), -0.4)
    tip(soft(k, 0.44, 0.1, 0.44, 0.36, 0.12, 0.34, paint(LINEN), 0.05), (0.44, 0.1, 0.44), -0.4)


# ------------------------------------------------------------------ on the floor
@piece("round-rug")
def round_rug(k):
    rings = ((0.95, "#7d8f84"), (0.8, "#e6ddcb"), (0.62, "#7d8f84"), (0.42, "#e6ddcb"), (0.2, "#c98f4e"))
    for i, (r, c) in enumerate(rings):
        k.lathe("Ring", [(r, 0), (r, 0.006 + i * 0.0022), (0, 0.006 + i * 0.0022)], paint(c), sides=48)


@piece("woven-rug")
def woven_rug(k):
    w, d = 2.4, 1.6
    b(k, 0, 0, 0, w, d, 0.007, paint("#a34e3a"), 0.002)
    b(k, 0, 0, 0.001, w - 0.16, d - 0.16, 0.0085, paint("#e8dcc4"))
    b(k, 0, 0, 0.002, w - 0.24, d - 0.24, 0.0098, paint("#2f4a5c"))
    # Stepped diamonds in a row, as woven ones are.
    for i in range(3):
        x = -0.72 + i * 0.72
        for j, c in enumerate(("#e8dcc4", "#a34e3a", "#d8a13c")):
            for step in range(4 - j):
                s = 4 - j - step
                b(k, x, 0, 0.003 + j * 0.0014, 0.085 * s * 1.6, 0.12 * (step + 1) * 2, 0.0098, paint(c))
    for s in (-1, 1):
        for i in range(32):
            b(k, s * (w / 2 + 0.03), -d / 2 + 0.025 + i * (d - 0.05) / 31, 0, 0.06, 0.012, 0.004, paint("#e8dcc4"))


# ------------------------------------------------------------------ green things
@piece("monstera")
def monstera(k):
    kit.pot(k, 0.19, 0.34, paint("#b9694a"))
    rng = random.Random(9)
    for i in range(13):
        yaw, up, out = i * 2.4, rng.uniform(0.55, 1.05), rng.uniform(0.12, 0.3)
        c, s = math.cos(yaw), math.sin(yaw)
        tipx = (out * c, out * s, up)
        tube(k, (0.03 * c, 0.03 * s, 0.28), tipx, 0.007, paint("#4f7a4a"), sides=5)
        blade(k, tipx, yaw, rng.uniform(0.24, 0.33), paint(rng.choice(LEAVES)))


def blade(k, base, yaw, size, mat):
    """A broad leaf with cut edges, hanging out from its stalk."""
    outline = [(0, 0), (0.12, 0.3), (0.34, 0.44), (0.36, 0.2), (0.52, 0.42), (0.55, 0.17), (0.72, 0.33), (0.76, 0.12), (1.0, 0.02)]
    c, s = math.cos(yaw), math.sin(yaw)
    pts = [(base[0], base[1], base[2])]

    def at(u, v):
        x, y, z = u * size, v * size, base[2] + size * (0.1 * u - 0.55 * u * u) - abs(v) * size * 0.18
        return (base[0] + x * c - y * s, base[1] + x * s + y * c, z)
    ribs = [at(u, 0) for u, _ in outline]
    for side in (1, -1):
        edge = [at(u, side * v) for u, v in outline]
        first = len(pts)
        pts += ribs + edge
        n = len(outline)
        faces = [(first + i, first + i + 1, first + n + i + 1, first + n + i) for i in range(n - 1)]
        if side < 0:
            faces = [f[::-1] for f in faces]
        k.mesh("Leaf", pts[first:], [tuple(j - first for j in f) for f in faces], mat, smooth=True)
        k.mesh("Under", [(x, y, z - 0.002) for x, y, z in pts[first:]], [tuple(j - first for j in f)[::-1] for f in faces], mat, smooth=True)


@piece("olive-tree")
def olive_tree(k):
    k.lathe("Pot", [(0, 0), (0.17, 0), (0.22, 0.06), (0.2, 0.36), (0.18, 0.36), (0.17, 0.32), (0, 0.32)], paint("#cfc8ba"), sides=22)
    k.lathe("Soil", [(0.17, 0.325), (0, 0.325)], paint("#4a3a2c"), sides=14)
    rng = random.Random(21)
    tube(k, (0, 0, 0.3), (0.03, 0.01, 0.85), 0.024, paint("#8a7a63"), r1=0.019, sides=7)
    tube(k, (0.03, 0.01, 0.85), (-0.02, 0, 1.2), 0.019, paint("#8a7a63"), r1=0.012, sides=7)
    greens = ("#7f9474", "#93a688", "#6b8262")
    for i in range(24):
        yaw, z = i * 2.4, rng.uniform(0.9, 1.35)
        reach, rise = rng.uniform(0.18, 0.34), rng.uniform(0.1, 0.42)
        c, s = math.cos(yaw), math.sin(yaw)
        a, e = (0, 0, z - 0.1), (reach * c, reach * s, z + rise)
        tube(k, a, e, 0.005, paint("#8a7a63"), sides=4)
        for j in range(5):
            t = 0.35 + 0.16 * j
            p = tuple(u + (v - u) * t for u, v in zip(a, e))
            kit.leaf(k, p, yaw + (1.1 if j % 2 else -1.1) + rng.uniform(-0.3, 0.3), 0.1, 0.8, 0.026, paint(rng.choice(greens)))


# ------------------------------------------------------------------ light
@piece("floor-lamp")
def floor_lamp(k):
    for i in range(3):
        a = i * math.tau / 3 + 0.5
        tube(k, (0.2 * math.cos(a), 0.2 * math.sin(a), 0), (0.02 * math.cos(a), 0.02 * math.sin(a), 1.22), 0.011, OAK, r1=0.014, sides=8)
    bar(k, (0, 0, 1.18), (0, 0, 1.34), 0.012, BRASS)
    k.lathe("Shade", [(0.21, 1.3), (0.17, 1.6)], paint("#ffe9c8", glow=True), sides=28)
    k.lathe("Inside", [(0.168, 1.6), (0.208, 1.3)], paint("#ffe9c8", glow=True), sides=28)


@piece("arc-lamp")
def arc_lamp(k):
    k.lathe("Foot", [(0, 0), (0.17, 0), (0.17, 0.05), (0.16, 0.06), (0, 0.06)], paint(STONE), sides=28)
    pts = [(0, 0, 0.05)]
    for i in range(13):
        a = i / 12 * math.pi * 0.62
        pts.append((0, -0.62 * (1 - math.cos(a)), 1.45 + 0.62 * math.sin(a)))
    for p, q in zip(pts, pts[1:]):
        bar(k, p, q, 0.012, BRASS)
    x, y, z = pts[-1]
    k.lathe("Shade", [(0.19, -0.17), (0.17, -0.08), (0.1, -0.01), (0.03, 0.02), (0, 0.02)], paint(BRASS, True), center=(0, y, z), sides=26)
    k.lathe("Inside", [(0.095, -0.015), (0.165, -0.085), (0.186, -0.17)], paint("#f3e3c0"), center=(0, y, z), sides=26)
    k.lathe("Bulb", [(0, -0.15), (0.05, -0.13), (0.06, -0.09), (0.03, -0.03), (0, -0.03)], paint("#fff1da", glow=True), center=(0, y, z), sides=16)


# ------------------------------------------------------------------ on the wall
@piece("framed-print", hanging=True)
def framed_print(k):
    w, h = 0.64, 0.84
    for s in (-1, 1):
        b(k, s * (w / 2 - 0.012), -0.013, -h / 2, 0.024, 0.026, h, OAK, 0.002)
    for z in (-h / 2, h / 2 - 0.024):
        b(k, 0, -0.013, z, w - 0.04, 0.026, 0.024, OAK, 0.002)
    kit.face(k, 0, -0.01, -h / 2 + 0.01, w - 0.02, h - 0.02, paint("#f3eee2"))
    # Sun over dunes.
    disc = [(0.11 * math.cos(a * math.tau / 28), -0.012, 0.12 + 0.11 * math.sin(a * math.tau / 28)) for a in range(28)]
    k.mesh("Sun", disc, [tuple(range(28))], paint("#d2703f"))
    for i, c in enumerate(("#e0b978", "#a5764f", "#4d5b52")):
        n, low, pts = 16, -0.33, []
        for j in range(n + 1):
            x = -0.24 + 0.48 * j / n
            pts.append((x, -0.0125 - i * 0.0006, low))
        for j in range(n + 1):
            x = -0.24 + 0.48 * j / n
            pts.append((x, -0.0125 - i * 0.0006, 0.02 - i * 0.1 + 0.05 * math.sin(x * 9 + i * 2.2)))
        k.mesh("Dune", pts, [(j, j + 1, n + 2 + j, n + 1 + j) for j in range(n)], paint(c))


@piece("wood-relief", hanging=True)
def wood_relief(k):
    # Laths of three depths and two woods that make a wave.
    n = 26
    b(k, 0, -0.008, -0.33, 1.1, 0.016, 0.66, paint("#3a3029"))
    for i in range(n):
        x = -0.53 + i * 1.06 / (n - 1)
        wave = 0.13 * math.sin(i * 0.42)
        for z0, z1, mat, depth in ((-0.31, wave - 0.06, WALNUT, 0.03), (wave - 0.05, wave + 0.05, paint(BRASS, True), 0.02), (wave + 0.06, 0.31, OAK, 0.04 + 0.012 * math.cos(i * 0.8))):
            b(k, x, -0.016 - depth / 2, z0, 0.034, depth, z1 - z0, mat)


# ------------------------------------------------------------------ to look at
@piece("aquarium")
def aquarium(k):
    w, d = 1.0, 0.42
    b(k, 0, 0, 0.06, w, d, 0.66, WALNUT, 0.008)
    b(k, 0, 0.02, 0, w - 0.06, d - 0.08, 0.07, paint(INK))
    for s in (-1, 1):
        b(k, s * 0.245, -d / 2 - 0.004, 0.08, 0.48, 0.014, 0.62, OAK, 0.004)
        bar(k, (s * 0.04, -d / 2 - 0.022, 0.42), (s * 0.04, -d / 2 - 0.022, 0.56), 0.006, BRASS, 6)
    # Everything in the water stands before a lit back: glass and water need no see-through material.
    b(k, 0, 0, 0.72, w - 0.02, d - 0.02, 0.03, paint(INK))
    b(k, 0, 0, 1.2, w - 0.02, d - 0.02, 0.06, paint(INK), 0.006)
    b(k, 0, d / 2 - 0.03, 0.75, w - 0.04, 0.02, 0.45, paint("#2d8fae", glow=True))
    for sx in (-1, 1):
        for sy in (-1, 1):
            b(k, sx * (w / 2 - 0.02), sy * (d / 2 - 0.02), 0.74, 0.016, 0.016, 0.47, paint(STEEL, True))
    b(k, 0, 0, 0.75, w - 0.05, d - 0.06, 0.04, paint("#d9c69a"))
    rng = random.Random(5)
    for x, r in ((-0.28, 0.08), (-0.18, 0.05), (0.26, 0.09)):
        k.lathe("Stone", [(0, 0), (r, 0), (r * 0.95, r * 0.5), (r * 0.5, r * 1.1), (0, r * 1.2)], paint("#6b7075"), center=(x, 0.03, 0.78), sides=9)
    for i in range(20):
        x = rng.choice((-0.38, -0.05, 0.08, 0.4)) + rng.uniform(-0.05, 0.05)
        kit.leaf(k, (x, rng.uniform(-0.05, 0.1), 0.78), rng.uniform(0, math.tau), rng.uniform(0.18, 0.36), 0.25, 0.025, paint(rng.choice(LEAVES)))
    for i, c in enumerate(("#ff8a3c", "#ffd35a", "#ff8a3c", "#e9f2f5", "#ffd35a")):
        x, y, z, s = -0.34 + i * 0.17, rng.uniform(-0.1, 0.04), rng.uniform(0.92, 1.12), (1 if i % 2 else -1)
        k.lathe("Fish", [(0, -0.045), (0.014, -0.02), (0.018, 0.01), (0, 0.045)], paint(c), sides=8, scale=(0.6, 1))
        stand(k.parts[-1], (x, y, z), s * math.pi / 2, "Y")
        k.mesh("Tail", [(x - s * 0.04, y, z), (x - s * 0.075, y, z + 0.022), (x - s * 0.075, y, z - 0.022)], [(0, 1, 2) if s > 0 else (0, 2, 1)], paint(c))


@piece("telescope")
def telescope(k):
    for i in range(3):
        a = i * math.tau / 3 + math.pi / 2
        tube(k, (0.34 * math.cos(a), 0.34 * math.sin(a), 0), (0.03 * math.cos(a), 0.03 * math.sin(a), 1.02), 0.014, OAK, r1=0.02, sides=8)
        bar(k, (0.19 * math.cos(a), 0.19 * math.sin(a), 0.45), (0, 0, 0.45), 0.006, BRASS, 6)
    bar(k, (0, 0, 0.98), (0, 0, 1.12), 0.028, INK, 12)
    c, s = math.cos(0.5), math.sin(0.5)
    along = lambda t: (0, -t * c, 1.16 + t * s)
    white, dark = paint("#eceae4"), paint(INK, True)
    for a, e, r, mat in ((-0.4, 0.42, 0.05, white), (0.42, 0.56, 0.062, dark), (-0.46, -0.4, 0.054, dark), (-0.56, -0.46, 0.022, dark), (-0.02, 0.04, 0.057, paint(BRASS, True))):
        tube(k, along(a), along(e), r, mat, sides=20)
    p, q = along(-0.3), along(-0.05)
    tube(k, (0.0, p[1] - 0.04, p[2] + 0.075), (0.0, q[1] - 0.04, q[2] + 0.075), 0.014, dark, sides=8)


# ------------------------------------------------------------------ output
def main():
    glb, blend = sys.argv[sys.argv.index("--") + 1:][:2]
    ca.new_scene("CodeArena | home furniture")
    kit.PIECES, kit.HANGING = home.PIECES, home.HANGING
    objects = kit.build()
    bpy.context.view_layer.update()
    ca.save_blend(blend)
    ca.studio((14, -5, 0.6), (14, -26, 15), 32, (2000, 1100))
    ca.render(Path(glb).with_suffix(".png"))
    scene = kit.cycles(48)
    scene.world.light_settings.distance = 0.5
    for o in objects:
        kit.occlusion(o, o.name not in home.HANGING)
        home.finish(o)
    home.export(objects, glb, "home_furniture.py")


if __name__ == "__main__":
    main()
