"""The nine buildings that can be entered with E, one GLB each, plus one GLB with all of them seen from afar.

    blender --background --factory-startup --python landmark_buildings.py -- <out.glb> <out.blend> <building-id | far>

Building ids, footprints and heights belong to src/features/world/config/buildings.ts: walls stay inside the
footprint (it is also the collider) and doors are in the middle of the south side. tests/assets/landmarks.test.ts
checks it. Every building stands on its own origin, front to -Y (three.js +Z). Far nodes are named <id>_Far.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import ca_lib as ca  # noqa: E402
from landmark_parts import (Block, band, books, canopy, chiller, corners, curtain, doors, glow_line, greens, parapet,  # noqa: E402
                            railing, rod, room, sign, slope, small_tree, tower_floor)


# ------------------------------------------------------------------ Central Plaza
def developer_tower(k):
    """Slender tower in three steps with a lit crown. The stone round the south portal and its canopy are in city-streets.glb."""
    k.vol(20, 20).solid(0, 0.6, "CA_Stone", bevel=0.05)
    k.vol(14.6, 14.6).solid(0.6, 4.6, "CA_Interior")
    k.vol(19, 19)
    for side in (1, 2, 3):
        room(k, side, -8.5, 8.5, 9.0, 1.6, 0.66, 4.6, 8)
        for u in (-5, 5):
            books(k, side, u - 1.6, u + 1.6, 7.75, 0.7, 4)
    for s in (-1, 1):
        room(k, 0, min(s * 3.8, s * 8.5), max(s * 3.8, s * 8.5), 9.0, 1.6, 0.66, 4.6, 2)
    k.bar(0, 0, 8.4, 0.6, 7.6, 1.1, 4.0, "CA_Interior")
    portal(k)
    corners(k, 0.6, 4.6, 1.0, "CA_Stone")
    for side in range(4):
        for u in (-4.25, 0, 4.25):
            if side or u:
                k.bar(side, u, 9.5, 0.6, 0.55, 0.5, 4.0, "CA_Stone")
    band(k, 4.6, 1.4, "CA_Paint", bevel=0.05)
    glow_line(k, 4.66, 0.02, mat="CA_Signage")
    # The letters stand on the terrace edge: on the band below, the entrance canopy would hide them.
    for side in (0, 2):
        k.bar(side, 0, 9.36, 6.41, 7.2, 0.1, 0.08, "CA_Metal")
        sign(k, side, 0, 9.3, 7.02, "CODEARENA", 1.05)
    parapet(k, 6.0, 0.35, 0.3, "CA_Stone", floor="CA_Paving")
    for side in range(4):
        railing(k, side, -9.1, 9.1, 9.3, 6.35)
    for x0, x1, y0, y1 in ((-8.8, -2.6, -8.8, -7.6), (2.6, 8.8, -8.8, -7.6), (-8.8, -2.6, 7.6, 8.8), (2.6, 8.8, 7.6, 8.8),
                           (-8.8, -7.6, -5.4, 5.4), (7.6, 8.8, -5.4, 5.4)):
        greens(k, x0, x1, y0, y1, 6.1, 1.0)
    tiers = ((12.6, 6.1, 22.3, 4), (10.9, 22.3, 38.5, 4), (9.2, 38.5, 50.65, 3))
    for i, (w, z0, z1, floors) in enumerate(tiers):
        k.vol(w, w)
        tower_floor(k, z0, z1, (6, 6), floors, post=0.7, post_mat="CA_Paint", lit=0.34, fin=(0.2, 0.34), slab=0.5, slab_mat="CA_Paint", inset=0.42)
        for side in range(4):  # one quiet light line up each edge
            k.pane(side, w / 2 - 0.35, w / 2 + 0.015, z0 + 0.3, 0.07 if not k.far else 0.14, z1 - z0 - 0.6, "CA_AccentBlue")
        band(k, z1, 0.3, "CA_Facade", 0.12, 0.03)
        glow_line(k, z1 - 0.08, 0.1)
        if i < 2:
            e, n = w / 2 - 0.1, tiers[i + 1][0] / 2 + 0.12
            for x0, x1, y0, y1 in ((-e, e, -e, -n), (-e, e, n, e), (-e, -n, -n, n), (n, e, -n, n)):
                greens(k, x0, x1, y0, y1, z1 + 0.3, 0.8, 0.3, "CA_Facade")
    # Crown: a lantern behind pale fins.
    k.vol(7.0, 7.0).solid(50.95, 57.4, "CA_WindowLit", shrink=0.8)
    k.vol(8.3, 8.3)
    n = 5 if k.far else 9
    for side in range(4):
        for i in range(n):
            k.bar(side, -4.0 + i * 8 / (n - 1), 4.15, 50.95, 0.2, 0.5, 7.3, "CA_Facade")
        k.bar(side, 0, 4.22, 53.0, 3.5, 0.2, 2.7, "CA_Paint")
        sign(k, side, 0, 4.22, 54.35, "CA", 1.5)
    band(k, 57.4, 0.35, "CA_Paint", -0.35)
    for z in (51.6, 58.0):
        for side in range(4):
            k.bar(side, 0, 4.2, z, 8.4 if side % 2 == 0 else 7.6, 0.4, 0.25, "CA_Facade")
    k.tube("Spire", (0, 0, 57.7), (0, 0, 62.5), 0.2, "CA_Metal", r1=0.09, sides=6 if k.far else 10)
    k.tube("Beacon", (0, 0, 62.5), (0, 0, 63), 0.16, "CA_AccentBlue", sides=6 if k.far else 10)


def portal(k):
    """Glass screen and doors between the stone piers of city_streets.entrance."""
    if k.far:
        k.pane(0, 0, 9.3, 0.62, 5.9, 3.35, "CA_WindowLit")
        for u in (-2.9, -1.4, 0, 1.4, 2.9):
            k.pane(0, u, 9.36, 0.62, 0.14, 3.35, "CA_Paint")
        return
    k.pane(0, 0, 8.46, 0.62, 5.9, 3.35, "CA_WindowLit")
    k.bar(0, 0, 8.62, 0.62, 2.0, 0.14, 1.05, "CA_Wood")
    k.pane(0, 0, 9.28, 0.64, 5.9, 3.3, "CA_Glass")
    for u in (-2.9, -2.1, 2.1, 2.9):
        k.bar(0, u, 9.36, 0.62, 0.08, 0.14, 3.33, "CA_Paint")
    k.bar(0, 0, 9.35, 3.62, 5.9, 0.12, 0.09, "CA_Paint")
    doors(k, 0, 0, 9.3, 0.62)


# ------------------------------------------------------------------ Tech District
def innovation_hub(k):
    """Glass floors stepping back from the arrival corner, every step a planted terrace."""
    k.vol(20, 14)
    k.box("Base", (0.85, 1.6, 0), (17.1, 9.9, 5.4), "CA_Concrete")
    room(k, 0, -9.0, 9.0, 6.6, 3.0, 0.1, 5.3, 8, transom=2.9)
    room(k, 3, -6.0, 6.0, 9.6, 1.8, 0.1, 5.3, 5, transom=2.9)
    for side, u0, u1 in ((1, -6, 6), (2, -9, 9)):
        curtain(k, side, u0, u1, k.half(side) - 0.35, 0.8, 5.4, 5 if side == 1 else 8, 1, lit=0.5, fin_mat="CA_Paint")
        k.bar(side, 0, k.half(side) - 0.2, 0, u1 - u0, 0.3, 0.8, "CA_Concrete")
    corners(k, 0, 5.4, 0.8, "CA_Stone")
    if not k.far:  # lobby: desk, sofas, pin board
        k.bar(0, -3.4, 4.6, 0.1, 2.6, 0.7, 1.05, "CA_Wood", bevel=0.03)
        for u in (3.6, 5.6, 7.6):
            k.bar(0, u, 5.4, 0.1, 1.5, 0.8, 0.45, "CA_CanvasTeal", bevel=0.05)
        for u in (3.0, 4.2, 5.4, 6.6, 7.8):
            k.bar(0, u, 3.75, 1.5, 0.9, 0.06, 1.2, "CA_Screen" if u in (4.2, 6.6) else "CA_Canvas")
        books(k, 3, -5, 4.4, 7.95, 0.1, 5)
    doors(k, 0, 0, 6.6, 0.1)
    canopy(k, 0, 0, 6.6, 3.1, 5, 1.0)
    band(k, 5.4, 0.6, "CA_Facade", bevel=0.04)
    glow_line(k, 5.36, -0.1)
    sign(k, 0, -3.7, 6.6, 6.62, "INNOVATION HUB", 0.85, depth=0.14)
    sign(k, 3, 0.4, 9.6, 6.62, "INNOVATION HUB", 0.72, depth=0.14)
    if not k.far:
        for side, u, w in ((0, -3.7, 10.6), (3, 0.4, 9.2)):  # rail the letters stand on
            k.bar(side, u, k.half(side) - 0.36, 6.0, w, 0.08, 0.16, "CA_Paint")
    railing(k, 0, 2.2, 9.8, 6.8, 6.0)
    steps = ((17, 12, 1.5, 1.0, 6.0, 12.0, 2, (8, 6)), (13, 10, 3.5, 2.0, 12.0, 18.0, 2, (6, 5)), (9, 8, 5.5, 3.0, 18.0, 22.9, 1, (6, 5)))
    for i, (w, d, x, y, z0, z1, floors, bays) in enumerate(steps):
        k.vol(w, d, x, y)
        wood = i == 2
        tower_floor(k, z0, z1 - 0.5, bays, floors, post=0.4, lit=0.75 if wood else 0.38, fin=(0.1, 0.22), slab=0.3,
                    fin_mat="CA_Wood" if wood else "CA_Facade", post_mat="CA_Wood" if wood else "CA_Facade")
        band(k, z1 - 0.5, 0.5, "CA_Wood" if wood else "CA_Facade", 0 if wood else -0.02, 0.03)
        if wood:
            break
        nw, nd, nx, ny = steps[i + 1][:4]
        left, front = x - w / 2, y - d / 2
        inner_x, inner_y = nx - nw / 2, ny - nd / 2
        greens(k, left + 0.4, left + 1.5, front + 1.8, y + d / 2 - 0.8, z1, 1.0)
        greens(k, inner_x + 0.5, x + w / 2 - 2.0, front + 0.35, front + 1.2, z1, 0.9)
        for t in (0.3, 0.75):
            small_tree(k, (left + 1.6 + inner_x) / 2 + 0.6, inner_y + t * nd, z1, 2.8)
        railing(k, 0, -w / 2 + 0.1, w / 2 - 0.1, d / 2 - 0.12, z1)
        railing(k, 3, -d / 2 + 0.1, d / 2 - 0.1, w / 2 - 0.12, z1)
    k.vol(10, 5, 1.5, -4.5)
    greens(k, -9.6, -8.2, -4.6, 6.2, 6.0, 1.0)  # terrace of the base
    k.vol(9, 8, 5.5, 3)
    for i in range(3):  # solar rows
        y = 0.6 + i * 2.2
        slope(k, [(1.8, y, 23.0), (9.2, y, 23.0), (9.2, y + 1.7, 23.9), (1.8, y + 1.7, 23.9)], "CA_GlassOpaque")
        slope(k, [(9.2, y + 1.7, 22.95), (1.8, y + 1.7, 22.95), (1.8, y + 1.7, 23.9), (9.2, y + 1.7, 23.9)], "CA_Metal")


def cloud_data_center(k):
    """Closed dark volume that shows how it works: racks in the lobby, cooling bays on the flanks, chillers on the roof."""
    k.vol(16, 24)
    k.box("Core", (0, 1.8, 0), (14.6, 19.8, 11), "CA_Ink")
    k.box("Upper", (0, -10.0, 4.6), (14.6, 3.6, 6.4), "CA_Ink")
    room(k, 0, -7.0, 7.0, 11.6, 3.3, 0.1, 4.5, 6, back="CA_Ink", far="CA_Screen", walls="CA_Paint")
    corners(k, 0, 11, 0.9, "CA_Paint")
    if not k.far:
        for u in (-6.0, -4.8, -3.6, 2.4, 3.6, 4.8, 6.0):  # racks behind the glass
            k.bar(0, u, 10.2, 0.12, 1.0, 1.1, 2.9, "CA_Paint", bevel=0.02)
            for r in range(9):
                k.pane(0, u, 10.215, 0.4 + r * 0.28, 0.8, 0.1, "CA_Metal")
                k.pane(0, u - 0.3 + 0.1 * k.rng.randrange(4), 10.225, 0.43 + r * 0.28, 0.16, 0.04, "CA_AccentBlue" if k.rng.random() < 0.7 else "CA_AccentWarm")
        k.bar(0, 0, 8.4, 0.1, 3.4, 0.06, 2.8, "CA_Screen")
        k.bar(0, 0, 9.6, 0.1, 2.0, 0.6, 1.05, "CA_Metal", bevel=0.03)
    doors(k, 0, 0, 11.6, 0.1)
    canopy(k, 0, 0, 11.6, 3.0, 5, 0.9)
    band_z = 4.5
    k.bar(0, 0, 12, band_z, 15.98, 0.6, 6.5, "CA_Paint", bevel=0.03)
    ribs = 8 if k.far else 26
    for i in range(ribs):
        u = -7.6 + i * 15.2 / (ribs - 1)
        if k.far:
            k.pane(0, u, 12.04, band_z + 0.4, 0.2, 5.7, "CA_Metal")
        elif abs(u) > 5.4:
            k.bar(0, u, 12.08, band_z + 0.4, 0.12, 0.1, 5.7, "CA_Metal")
    for z in (5.4, 9.9):
        k.pane(0, 0, 12.03, z, 10.4, 0.07, "CA_AccentBlue")
    sign(k, 0, 0, 12, 7.9, "DATA CENTER", 1.05)
    sign(k, 0, 0, 12, 6.4, "CLOUD INFRASTRUCTURE", 0.32, "CA_Metal", 0.04)
    for side in (1, 3):
        k.bar(side, 0, 7.95, 0, 22.2, 0.7, 1.0, "CA_Concrete")
        k.bar(side, 0, 8.0, 7.8, 22.2, 0.7, 3.2, "CA_Paint", bevel=0.03)
        k.pane(side, 0, 8.02, 8.3, 21.6, 0.08 if not k.far else 0.2, "CA_AccentBlue")
        k.bar(side, 0, 7.3, 0, 22.2, 0.1, 7.8, "CA_Ink")
        for i in range(6):
            k.bar(side, -11.1 + i * 4.44, 7.97, 1.0, 0.5, 0.72, 6.8, "CA_Concrete")
        for i in range(5):  # cooling bays
            u = -8.88 + i * 4.44
            if k.far:
                for j in range(3):
                    k.pane(side, u, 7.6, 1.3 + j * 2.2, 3.8, 1.2, "CA_Metal")
                continue
            for j in range(13):
                blade = k.bar(side, u, 7.75, 1.15 + j * 0.5, 3.94, 0.42, 0.06, "CA_Metal")
                blade.rotation_euler = (math.radians(-28), 0, blade.rotation_euler.z)
    k.bar(2, 0, 12, 0, 14.2, 0.6, 11, "CA_Paint")
    for u in (-4.4, 0, 4.4):  # service gates
        k.pane(2, u, 12.02, 0.1, 3.2, 3.6, "CA_Metal")
        if not k.far:
            for j in range(9):
                k.bar(2, u, 12.06, 0.3 + j * 0.38, 3.2, 0.05, 0.05, "CA_Paint")
    k.vol(15.6, 23.6)
    parapet(k, 11, 0.35, 0.3, "CA_Paint")
    for side in range(4):  # screen around the chillers
        n = 5 if k.far else round(k.span(side) / 0.9)
        for i in range(n + 1):
            if k.far:
                break
            k.bar(side, (i / n - 0.5) * (k.span(side) - 0.5), k.half(side) - 0.05, 11.35, 0.1, 0.08, 0.55, "CA_Metal")
        k.bar(side, 0, k.half(side), 11.9, k.span(side) - 0.3, 0.12, 0.1, "CA_Metal")
    for i in range(5):
        for x in (-3.6, 3.6):
            chiller(k, x, -8.4 + i * 4.2, 11.1, 4.4, 2.4, 0.8)


def open_source_lab(k):
    """Two timber-clad wings either side of a tall winter garden; north-light roof turned to the street."""
    k.vol(18, 18)
    for s in (-1, 1):
        k.vol(5.6, 18, s * 6.2, 0)
        k.solid(0, 12.6, "CA_Concrete", shrink=0.7)
        for side in (0, 1 if s > 0 else 3, 2):
            half, o = k.span(side) / 2, k.half(side)
            k.bar(side, 0, o, 0, 2 * half, 0.4, 0.9, "CA_Concrete")
            curtain(k, side, -half + 0.3, half - 0.3, o - 0.3, 0.9, 12.6, 4 if side % 2 == 0 else 12, 3, lit=0.42,
                    fin=(0.16, 0.28), fin_mat="CA_Wood", slab=0.55, slab_mat="CA_Concrete", slab_out=0.2)  # 2 cm behind the corner posts
            for u in (-half + 0.15, half - 0.15):
                k.bar(side, u, o, 0.9, 0.3, 0.35, 11.7, "CA_Concrete")
    k.vol(18, 18)
    # Winter garden
    room(k, 0, -3.4, 3.4, 8.5, 6.5, 0.1, 12.4, 4, back="CA_Wood", transom=2.9, far="CA_Interior")
    k.bar(2, 0, 8.5, 0, 6.8, 5.9, 12.6, "CA_Concrete")
    if not k.far:
        for z in (6.0, 9.2):
            k.bar(0, 0, 8.54, z, 6.8, 0.14, 0.1, "CA_Paint")
        for z in (4.4, 8.2):  # galleries along the back wall
            k.bar(0, 0, 4.0, z, 6.8, 2.0, 0.24, "CA_Facade")
            k.bar(0, 0, 4.02, z + 1.05, 6.8, 0.05, 0.06, "CA_Metal")
            k.bar(0, 0, 3.96, z - 0.04, 6.0, 0.08, 0.04, "CA_AccentWarm")
            for u in (-2.2, 0, 2.2):
                k.pane(0, u, 2.04, z + 0.4, 1.5, 2.2, "CA_WindowLit")
        for u in (-2.2, 2.2):
            k.pane(0, u, 2.04, 0.5, 1.5, 2.6, "CA_WindowLit")
        for x, y, h in ((-2.2, -6.6, 5.6), (2.3, -6.2, 4.6)):
            k.tube("Tub", (x, y, 0.1), (x, y, 0.65), 0.75, "CA_Stone", sides=14)
            small_tree(k, x, y, 0.6, h)
    doors(k, 0, 0, 8.5, 0.1)
    k.bar(0, 0, 9.3, 3.15, 7.4, 1.1, 0.9, "CA_Paint", bevel=0.03)
    k.bar(0, 0, 9.2, 3.12, 6.8, 0.8, 0.03, "CA_AccentWarm")
    sign(k, 0, 0, 9.3, 3.6, "OPEN SOURCE LAB", 0.46)
    band(k, 12.6, 0.4, "CA_Facade", bevel=0.03)
    for i in range(4):  # saw-tooth roof, glass to the south
        y0 = -8.6 + i * 4.3
        y1 = y0 + 4.3
        slope(k, [(-8.6, y0 + 0.5, 15.7), (8.6, y0 + 0.5, 15.7), (8.6, y1, 13.0), (-8.6, y1, 13.0)], "CA_Metal")
        slope(k, [(-8.6, y0, 13.0), (8.6, y0, 13.0), (8.6, y0 + 0.5, 15.7), (-8.6, y0 + 0.5, 15.7)], "CA_WindowLit")
        for x in (-8.6, 8.6):
            tri = [(x, y0, 13.0), (x, y1, 13.0), (x, y0 + 0.5, 15.7)]
            slope(k, tri if x > 0 else tri[::-1], "CA_Wood")
        bars = 5 if k.far else 13
        for j in range(bars):
            x = -8.5 + j * 17 / (bars - 1)
            rod(k, (x, y0 - 0.03, 13.0), (x, y0 + 0.47, 15.72), 0.12, 0.1, "CA_Paint")
        k.box("Ridge", (0, y0 + 0.5, 15.66), (17.4, 0.24, 0.16), "CA_Facade")


# ------------------------------------------------------------------ Learning District
def learning_academy(k):
    """Library under four gables that stand like open books."""
    k.vol(22, 16).solid(0, 0.12, "CA_Stone")
    k.box("Core", (-1.1, 1.2, 0), (18.6, 12.0, 5.5), "CA_Concrete")
    room(k, 0, -10.2, 10.2, 7.4, 2.5, 0.14, 4.7, 8)
    room(k, 1, -7.2, 7.2, 10.4, 2.1, 0.14, 4.7, 6)
    for u0, u1 in ((-9.9, -6.4), (-6.0, -2.6), (2.6, 6.0), (6.4, 9.9)):
        books(k, 0, u0, u1, 5.15, 0.14, 7)
    for u0, u1 in ((-6.8, -3.6), (-3.2, 0), (0.4, 3.6), (4.0, 7.0)):
        books(k, 1, u0, u1, 8.6, 0.14, 7)
    if not k.far:
        k.bar(0, 0, 5.8, 0.14, 2.6, 0.6, 1.05, "CA_Wood", bevel=0.03)
        for u in (-7.6, -4.6, 4.6, 7.6):  # reading tables
            k.bar(0, u, 6.9, 0.8, 1.9, 0.8, 0.07, "CA_Wood")
            k.bar(0, u, 6.7, 0.14, 1.3, 0.1, 0.66, "CA_Paint")
            k.bar(0, u, 6.55, 1.2, 0.3, 0.2, 0.12, "CA_AccentWarm")
    doors(k, 0, 0, 7.4, 0.14)
    for side in (0, 1):  # stone colonnade
        n = 8 if side == 0 else 6
        for i in range(n + 1):
            u = (i / n - 0.5) * (k.span(side) - 0.7)
            if side == 0 and i == n // 2:
                continue
            k.bar(side, u, k.half(side), 0, 0.5, 0.55, 4.7, "CA_Stone", bevel=0.02)
    for side in (2, 3):
        curtain(k, side, -k.span(side) / 2 + 0.6, k.span(side) / 2 - 0.6, k.half(side) - 0.4, 0.9, 4.7, 8 if side == 2 else 6, 1, lit=0.45, fin_mat="CA_Stone", fin=(0.4, 0.35))
        k.bar(side, 0, k.half(side) - 0.1, 0, k.span(side) - 0.4, 0.5, 0.9, "CA_Stone")
    corners(k, 0, 4.7, 0.7, "CA_Stone")
    band(k, 4.7, 0.9, "CA_Stone", bevel=0.04)
    glow_line(k, 4.66, -0.2, sides=(0, 1))
    for side in (0, 1):
        sign(k, side, 0, k.half(side), 5.15, "LEARNING ACADEMY", 0.52, "CA_Ink", 0.06)
    k.vol(21, 15)
    tower_floor(k, 5.6, 9.8, (12, 9), 1, post=0.5, post_mat="CA_Wood", lit=0.62, fin=(0.16, 0.34), fin_mat="CA_Wood", slab=0.5, slab_mat="CA_Stone")
    k.vol(22, 16)
    band(k, 9.8, 0.3, "CA_Facade", bevel=0.03)
    for i in range(4):  # gables, ridge running north-south
        x0, x1 = -11 + i * 5.5, -5.5 + i * 5.5
        mid, z0, z1 = (x0 + x1) / 2, 10.1, 13.9
        slope(k, [(x0, -8, z0), (mid, -8, z1), (mid, 8, z1), (x0, 8, z0)], "CA_Paint")
        slope(k, [(x1, 8, z0), (mid, 8, z1), (mid, -8, z1), (x1, -8, z0)], "CA_Paint")
        for side in (0, 2):
            u = mid if side == 0 else -mid
            tri = [k.at(side, u + a, 7.55, z) for a, z in ((-2.35, z0), (2.35, z0), (0, z1 - 0.45))]
            slope(k, tri, "CA_WindowLit")
            for a in (-1, 1):
                rod(k, k.at(side, u + a * 2.75, 7.75, z0), k.at(side, u, 7.75, z1), 0.4, 0.42, "CA_Wood")
            if not k.far:
                for a in (-1.55, -0.78, 0, 0.78, 1.55):
                    h = (z1 - z0 - 0.5) * (1 - abs(a) / 2.4)
                    k.bar(side, u + a, 7.7, z0, 0.1, 0.16, h, "CA_Wood")
                k.bar(side, u, 7.68, z0 + 1.5, 2.6, 0.1, 0.09, "CA_Wood")
        if not k.far:
            for s in (-1, 1):  # skylights in the slopes
                for y in (-4.4, 0, 4.4):
                    a, b = 0.35, 0.72
                    px = [mid + s * 2.75 * (1 - t) for t in (a, b)]
                    pz = [z0 + (z1 - z0) * t + 0.04 for t in (a, b)]
                    quad = [(px[0], y - 0.9, pz[0]), (px[0], y + 0.9, pz[0]), (px[1], y + 0.9, pz[1]), (px[1], y - 0.9, pz[1])]
                    slope(k, quad if s > 0 else quad[::-1], "CA_GlassOpaque")


# ------------------------------------------------------------------ Competition District
def coding_arena(k):
    """Round arena: lit concourse, leaning ribs around a pale bowl, a display band and two gates."""
    k.vol(26, 26)
    sides = 24 if k.far else 48
    k.lathe("Plinth", [(12.6, 0), (12.6, 0.5), (12.2, 0.56), (11.0, 0.56)], "CA_Stone", sides=sides, smooth=False)
    k.lathe("Concourse", [(11.0, 0.5), (11.0, 4.3)], "CA_WindowLit", sides=sides)
    k.lathe("Soffit", [(11.0, 4.3), (12.05, 4.34)], "CA_Wood", sides=sides)
    k.lathe("Bowl", [(11.7, 5.02), (12.3, 7.9)], "CA_Bark" if k.far else "CA_Ink", sides=sides, smooth=False)
    k.lathe("Ledge", [(12.05, 4.34), (12.05, 4.95), (11.7, 5.02)], "CA_Facade", sides=sides, smooth=False)
    k.lathe("Display", [(12.34, 7.9), (12.42, 9.5)], "CA_Screen", sides=sides)
    k.lathe("Rim", [(12.42, 9.5), (12.6, 9.55), (12.6, 10.5), (12.2, 10.6), (7.6, 11.2)], "CA_Facade", sides=sides, smooth=False)
    k.lathe("Rim light", [(12.63, 9.6), (12.63, 9.68 if not k.far else 9.8)], "CA_AccentViolet", sides=sides)
    k.lathe("Roof", [(7.6, 11.2), (7.4, 11.3), (5.2, 11.63), (2.6, 11.83), (0.0, 11.9)], "CA_Canvas", sides=sides)
    gates = (0, 1.467)  # the door, and the gate that faces the arrival point
    near_gate = lambda a, r: any(abs((a / (math.pi / 2) - g + 2) % 4 - 2) < r for g in gates)  # noqa: E731
    ribs = 24 if k.far else 48
    for i in range(ribs):
        a = i * math.tau / ribs
        s, c = math.sin(a), -math.cos(a)
        if not near_gate(a, 0.2):
            if not k.far:
                rod(k, (11.06 * s, 11.06 * c, 0.5), (11.06 * s, 11.06 * c, 4.3), 0.1, 0.12, "CA_Paint")
            if i % 2 == 0:
                low, high = ((12.35, 0.5), (12.86, 9.5))
                obj = rod(k, (low[0] * s, low[0] * c, low[1]), (high[0] * s, high[0] * c, high[1]), 0.3, 0.55, "CA_Metal")
                turn_rib(obj, a)
        if not k.far:  # roof trusses
            rod(k, (12.1 * s, 12.1 * c, 10.6), (7.6 * s, 7.6 * c, 11.22), 0.14, 0.1, "CA_Facade")
    if not k.far:
        for i in range(144):  # timber slats round the bowl
            a = (i + 0.5) * math.tau / 144
            s, c = math.sin(a), -math.cos(a)
            turn_rib(rod(k, (11.8 * s, 11.8 * c, 5.05), (12.32 * s, 12.32 * c, 7.85), 0.16, 0.16, "CA_Wood"), a)
        for i in range(60):  # lines of code running round the display
            a = i * math.tau / 60
            for row in range(3):
                if k.rng.random() < 0.3:
                    continue
                w = k.rng.uniform(0.25, 1.0)
                k.pane(a / (math.pi / 2), 0, 12.47, 8.25 + row * 0.36, w, 0.12, k.rng.choice(("CA_Signage", "CA_AccentBlue", "CA_Metal", "CA_Metal")))
        for i in range(12):
            a = i * math.tau / 12 + 0.13
            s, c = math.sin(a), -math.cos(a)
            for (r0, z0), (r1, z1) in (((7.4, 11.32), (5.2, 11.65)), ((5.2, 11.65), (2.6, 11.85)), ((2.6, 11.85), (0.05, 11.92))):
                rod(k, (r0 * s, r0 * c, z0), (r1 * s, r1 * c, z1), 0.12, 0.08, "CA_Facade")
    for gate in gates:
        k.bar(gate, 0, 11.1, 0, 7.2, 1.0, 5.9, "CA_Paint")
        room(k, gate, -2.9, 2.9, 12.35, 1.2, 0.1, 4.2, 4)
        for u in (-3.3, 3.3):
            k.bar(gate, u, 12.56, 0, 0.8, 1.8, 5.9, "CA_Paint", bevel=0.03)
        k.bar(gate, 0, 12.56, 4.2, 7.4, 1.8, 1.7, "CA_Paint", bevel=0.03)
        k.bar(gate, 0, 12.58, 4.24, 6.0, 0.06, 0.06, "CA_AccentViolet")
        sign(k, gate, 0, 12.56, 5.1, "CODING ARENA", 0.58)
        doors(k, gate, 0, 12.32, 0.1)


def turn_rib(obj, a):
    """Re-points a rib's broad side away from the centre."""
    from mathutils import Matrix, Vector
    m = obj.matrix_world
    z = (m.to_3x3() @ Vector((0, 0, 1))).normalized()
    out = Vector((math.sin(a), -math.cos(a), 0))
    x = out.cross(z).normalized()
    y = z.cross(x).normalized()
    obj.matrix_world = Matrix.Translation(m.translation) @ Matrix((x, y, z)).transposed().to_4x4()


# ------------------------------------------------------------------ Company District
def company_hq(k):
    """Formal office block: stone colonnade, bronze-toned grid, a garden cut out of the corner that faces the arrival."""
    k.vol(16, 16).solid(0, 0.3, "CA_Stone", bevel=0.03)
    k.vol(8.8, 8.8).solid(0.3, 8, "CA_Concrete")
    k.vol(16, 16)
    for side in range(4):
        room(k, side, -6.9, 6.9, 6.9, 2.4, 0.34, 7.8, 6, transom=3.0, walls=None)
        for i in range(6):
            u = -7.6 + i * 3.04
            k.bar(side, u, 8, 0.3, 0.62, 0.62, 7.7, "CA_Stone", bevel=0.03)
        if k.far:
            continue
        k.bar(side, 0, 4.62, 0.3, 5.0, 0.1, 7.4, "CA_Wood")
        for u in (-4.6, 4.6):
            k.bar(side, u, 5.9, 0.36, 2.0, 0.8, 0.45, "CA_Banner", bevel=0.05)
            k.bar(side, u, 4.66, 2.2, 2.4, 0.08, 1.6, "CA_Canvas")
        for z, h in ((5.2, 0.05), (2.6, 0.05)):
            k.bar(side, 0, 4.68, z, 4.6, 0.06, h, "CA_AccentWarm")
        k.bar(side, 0, 5.6, 0.36, 2.8, 0.6, 1.05, "CA_Stone", bevel=0.03)
    doors(k, 0, 0, 6.9, 0.34, h=2.9, w=2.6)
    canopy(k, 0, 0, 7.3, 3.5, 5.6, 0.8)
    band(k, 8, 1.1, "CA_Facade", bevel=0.04)
    glow_line(k, 7.97, -0.14)
    for side in (0, 2):
        sign(k, side, 0, 8, 8.55, "COMPANY HEADQUARTERS", 0.5, "CA_Ink", 0.06)
    grid = dict(post=0.5, post_mat="CA_Paint", fin=(0.12, 0.32), fin_mat="CA_Metal", slab=0.55, slab_mat="CA_Paint", inset=0.4, lit=0.3)
    k.vol(15.4, 15.4)
    tower_floor(k, 9.1, 16.5, (9, 9), 2, **grid)
    # The garden storey leaves out the north-west corner.
    k.vol(9.2, 15.4, 3.1, 0)
    tower_floor(k, 16.5, 20.2, (5, 9), 1, **{**grid, "lit": 0.7})
    k.vol(6.4, 9.2, -4.5, -3.1)
    tower_floor(k, 16.5, 20.2, (4, 5), 1, **{**grid, "lit": 0.7})
    k.box("Garden deck", (-4.6, 4.6, 16.5), (6.2, 6.2, 0.14), "CA_Wood")
    k.box("Garden ceiling", (-4.6, 4.6, 20.1), (6.2, 6.2, 0.1), "CA_Wood")
    k.box("Garden post", (-7.4, 7.4, 16.5), (0.4, 0.4, 3.7), "CA_Paint")
    greens(k, -7.5, -6.5, 1.8, 6.9, 16.6, 1.0)
    greens(k, -6.3, -1.8, 6.5, 7.5, 16.6, 1.0)
    for x, y in ((-5.2, 5.2), (-3.0, 3.6)):
        small_tree(k, x, y, 16.6, 3.1)
    if not k.far:
        k.box("Garden light", (-4.6, 4.6, 20.06), (4.0, 0.12, 0.04), "CA_AccentWarm")
        k.vol(15.4, 15.4)
        railing(k, 2, 1.6, 7.4, 7.66, 16.6)
        railing(k, 3, -7.4, -1.6, 7.66, 16.6)
    k.vol(15.4, 15.4)
    tower_floor(k, 20.2, 27.6, (9, 9), 2, **grid)
    band(k, 27.6, 0.4, "CA_Facade", 0.15, 0.03)
    glow_line(k, 27.55, 0.12)
    for side in range(4):  # open crown
        n = 6 if k.far else 18
        for i in range(n + 1):
            k.bar(side, (i / n - 0.5) * 14.8, 7.6, 28.0, 0.14, 0.36, 1.7, "CA_Metal")
        k.bar(side, 0, 7.7, 29.7, 15.4 if side % 2 == 0 else 14.6, 0.5, 0.3, "CA_Facade")
    k.box("Plant room", (1, 1, 28.0), (6, 5, 1.6), "CA_Paint")
    for x in (-4.6, -1.9):
        chiller(k, x, -4.4, 28.0)


# ------------------------------------------------------------------ Marketplace District
def developer_marketplace(k):
    """Glazed market hall under four timber vaults, open to both sides of the street."""
    k.vol(16, 12).solid(0, 0.12, "CA_Stone", bevel=0.02)
    hall_w, hall_d, top = 14.6, 10.4, 5.5
    if k.far:
        k.vol(hall_w, hall_d).solid(0.12, top, "CA_GlassOpaque")
    else:
        k.box("Store", (0, 0, 0.12), (4.6, 2.6, 3.4), "CA_Wood")
        k.box("Store top", (0, 0, 3.52), (4.8, 2.8, 0.12), "CA_Paint")
        k.vol(4.6, 2.6)
        for side in (0, 2):
            books(k, side, -2.2, 2.2, 1.62, 0.12, 6, pitch=0.54)
        for x in (-5.4, 5.4):  # display islands
            for y in (-3.0, 0, 3.0):
                k.box("Island", (x, y, 0.12), (2.2, 1.1, 0.8), "CA_Wood", bevel=0.03, segments=1)
                k.box("Island top", (x, y, 0.92), (2.3, 1.2, 0.06), "CA_Canvas")
                for i in range(6):
                    s = k.rng.uniform(0.16, 0.36)
                    k.box("Goods", (x - 0.85 + i * 0.34, y + k.rng.uniform(-0.25, 0.25), 0.98), (s, s, s * k.rng.uniform(0.7, 1.5)), k.rng.choice(("CA_CanvasWarm", "CA_CanvasTeal", "CA_Banner", "CA_Metal")))
        for x in (-5.4, -1.8, 1.8, 5.4):  # pendant lamps
            for y in (-3.4, 3.4):
                k.tube("Cord", (x, y, 3.5), (x, y, top), 0.015, "CA_Ink", sides=4, caps=False)
                k.tube("Lamp", (x, y, 3.2), (x, y, 3.5), 0.26, "CA_AccentWarm", r1=0.12, sides=10)
    k.vol(hall_w, hall_d)
    for side in range(4):
        span, o = k.span(side) / 2, k.half(side)
        if not k.far:
            k.pane(side, 0, o - 0.02, 0.12, 2 * span, top - 0.12, "CA_Glass")
        n = 8 if side % 2 == 0 else 6
        for i in range(n + 1):
            k.bar(side, (i / n - 0.5) * 2 * span, o + 0.05, 0.12, 0.09, 0.14, top - 0.12, "CA_Paint")
        for z in (0.12, 2.82, top - 0.1):
            k.bar(side, 0, o + 0.04, z, 2 * span, 0.12, 0.09, "CA_Paint")
    for side in (0, 2):
        doors(k, side, 0, hall_d / 2, 0.12)
    k.vol(16, 12)
    for side in (0, 2):
        for i in range(5):  # columns that fork under the roof
            u = (i - 2) * 3.9 if abs(i - 2) < 2 else (i - 2) * 3.82
            if i == 2:
                continue
            k.bar(side, u, 5.95, 0, 0.34, 0.34, 4.4, "CA_Wood", bevel=0.02)
            if not k.far:
                for e in (-1, 1):
                    if abs(u + e * 1.2) < 8:
                        rod(k, k.at(side, u, 5.78, 4.2), k.at(side, u + e * 1.2, 5.78, 5.5), 0.2, 0.22, "CA_Wood")
        for s in (-1, 1):  # striped awnings over the windows
            for i in range(8 if not k.far else 2):
                w = 5.2 / (8 if not k.far else 2)
                u = s * (4.6) - 2.6 + (i + 0.5) * w
                a, b = [k.at(side, u + e * w / 2, 5.3, 3.5) for e in (-1, 1)]
                c, d = [k.at(side, u + e * w / 2, 6.0, 2.95) for e in (1, -1)]
                mat = ("CA_CanvasWarm" if side == 0 else "CA_CanvasTeal") if i % 2 == 0 else "CA_Canvas"
                slope(k, [d, c, b, a], mat)
                slope(k, [a, b, c, d], mat)
    band(k, top, 0.75, "CA_Paint", bevel=0.04)
    glow_line(k, top - 0.02, -0.1)
    for side in (0, 2):
        sign(k, side, 0, 6, top + 0.38, "MARKETPLACE", 0.5)
    seg = 5 if k.far else 10
    for v in range(4):  # barrel vaults, axis north-south
        x, r, z0, rise = -6 + v * 4, 2.0, top + 0.75, 1.65
        arc = [(x - r * math.cos(math.pi * i / seg), z0 + rise * math.sin(math.pi * i / seg)) for i in range(seg + 1)]
        for (x0, za), (x1, zb) in zip(arc, arc[1:]):
            slope(k, [(x0, -6, za), (x1, -6, zb), (x1, 6, zb), (x0, 6, za)], "CA_Facade")
        for side in (0, 2):
            sx = 1 if side == 0 else -1
            inner = [(x + (px - x) * 0.9, z0 + (pz - z0) * 0.88) for px, pz in arc]
            fan = [(px, -sx * 5.8, pz) for px, pz in inner]
            slope(k, fan[::-1] if side == 0 else fan, "CA_WindowLit")
            ring = list(zip(arc, inner))
            for (o0, i0), (o1, i1) in zip(ring, ring[1:]):
                quad = [(i0[0], -sx * 6, i0[1]), (i1[0], -sx * 6, i1[1]), (o1[0], -sx * 6, o1[1]), (o0[0], -sx * 6, o0[1])]
                slope(k, quad if side == 0 else quad[::-1], "CA_Wood")
            if not k.far:
                for e in (-1.0, 0, 1.0):
                    h = rise * 0.88 * math.sqrt(1 - (e / 1.8) ** 2)
                    k.box("Vault bar", (x + e, -sx * 5.82, z0), (0.08, 0.08, h), "CA_Wood")


# ------------------------------------------------------------------ Backend District
def nodejs_building(k):
    """Dark glass tower with a green loop drawn round its corner: a request comes in, runs round and goes back out."""
    size, green = 12.18, "CA_AccentEmerald"
    k.vol(size, size).solid(0, 0.14, "CA_Stone", bevel=0.02)
    k.vol(7.4, 7.4).solid(0.14, 4.7, "CA_Interior")
    k.vol(size, size)
    for side in range(4):
        room(k, side, -5.3, 5.3, 5.8, 1.9, 0.2, 4.7, 6, transom=2.9, walls=None)
    corners(k, 0, 4.7, 0.8, "CA_Concrete")
    if not k.far:  # racks and a desk behind the glass
        for side in (1, 3):
            for i in range(6):
                u = -3.6 + i * 0.75
                k.bar(side, u, 4.9, 0.2, 0.66, 0.8, 2.2, "CA_Paint")
                for r in range(6):
                    k.pane(side, u, 4.915, 0.5 + r * 0.3, 0.5, 0.05, green if (r + i) % 3 else "CA_AccentCyan")
        k.bar(0, 0, 4.7, 0.2, 2.6, 0.6, 1.05, "CA_Wood", bevel=0.03)
    doors(k, 0, 0, 5.8, 0.2)
    canopy(k, 0, 0, 5.8, 3.3, 5.0, 0.75)
    sign(k, 0, 0, 6.42, 3.9, "NODE.JS", 0.62, green, 0.1)
    band(k, 4.7, 0.5, "CA_Paint", bevel=0.03)
    glow_line(k, 4.72, 0.012, mat=green, trim=0.4)
    grid = dict(post=0.55, post_mat="CA_Paint", lit=0.36, fin=(0.1, 0.28), fin_mat="CA_Metal", slab=0.45, slab_mat="CA_Paint", inset=0.3)
    k.vol(12, 12)
    tower_floor(k, 5.2, 30.4, (7, 7), 6, **grid)
    # The loop: one ribbon over the south and east faces, open at the corner where it comes back.
    for side, near in ((0, 1), (1, -1), (2, 1), (3, -1)):
        lo, hi, edge = 14.2, 29.4, 5.62
        for z in (lo, hi):
            k.bar(side, near * 0.95, 6.09, z, 9.94, 0.3, 0.42, green if side < 2 else "CA_Metal")
        k.bar(side, -near * 3.9, 6.08, lo + 0.42, 0.42, 0.3, hi - lo - 0.42, green if side < 2 else "CA_Metal")
        for i in range(3 if not k.far else 0):  # arrows along the ribbon
            u, z = near * (-1.5 + i * 2.2), hi + 0.13
            k.bar(side, u, 6.12, z, 0.7, 0.04, 0.16, "CA_Signage")
        k.pane(side, edge, 6.02, 5.6, 0.08 if not k.far else 0.16, 24.4, green)
    band(k, 30.4, 0.4, "CA_Facade", 0.06, 0.03)
    glow_line(k, 30.36, 0.03, mat=green)
    for x0, x1, y0, y1 in ((-5.8, 5.8, -5.8, -5.0), (-5.8, 5.8, 5.0, 5.8), (-5.8, -5.0, -4.9, 4.9), (5.0, 5.8, -4.9, 4.9)):
        greens(k, x0, x1, y0, y1, 30.8, 0.9, 0.35, "CA_Facade")
    k.vol(9.4, 9.4)
    tower_floor(k, 30.8, 39.2, (5, 5), 2, **{**grid, "lit": 0.6})
    band(k, 39.2, 0.4, "CA_Facade", 0.1, 0.03)
    # Crown: a lantern behind fins, the name on two sides.
    k.vol(6.4, 6.4).solid(39.6, 42.7, "CA_WindowLit")
    k.vol(8.4, 8.4)
    n = 5 if k.far else 11
    for side in range(4):
        for i in range(n):
            k.bar(side, -4.1 + i * 8.2 / (n - 1), 4.2, 39.6, 0.16, 0.45, 3.3, "CA_Facade")
        k.bar(side, 0, 4.24, 40.2, 7.4, 0.16, 2.1, "CA_Paint")
        sign(k, side, 0, 4.24, 41.25, "NODE.JS", 1.25, green, 0.14)
    band(k, 42.9, 0.3, "CA_Paint")
    if not k.far:
        chiller(k, -1.8, 1.2, 43.2, 2.2, 1.5, 0.5)
    k.tube("Mast", (2.2, 1.4, 43.2), (2.2, 1.4, 44.0), 0.07, "CA_Metal", sides=6)


BUILDINGS = {
    "developer-tower": developer_tower, "innovation-hub": innovation_hub, "cloud-data-center": cloud_data_center, "open-source-lab": open_source_lab,
    "learning-academy": learning_academy, "coding-arena": coding_arena, "company-hq": company_hq, "developer-marketplace": developer_marketplace,
    "nodejs-building": nodejs_building,
}


def build(name, far=False):
    block = Block(name + ("_Far" if far else ""), far, 1000 + list(BUILDINGS).index(name))
    BUILDINGS[name](block)
    return block


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(argv) != 3 or argv[2] not in (*BUILDINGS, "far"):
        raise SystemExit("usage: blender --background --python landmark_buildings.py -- <out.glb> <out.blend> <building-id | far>")
    ca.new_scene("CodeArena | " + argv[2])
    kits = [build(name, far=True) for name in BUILDINGS] if argv[2] == "far" else [build(argv[2])]
    ca.save_blend(argv[1])
    ca.export_glb([k.batch() for k in kits], argv[0])
