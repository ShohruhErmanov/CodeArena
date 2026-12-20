"""Items of the district settings: signs, furniture, stalls, sports and office pieces.

Every function models one item at the origin with its front to -Y; district_settings.py moves it into place.
`item` is the entry of district-settings.layout.json, whose "pieces" hold the matching collision shapes.
"""
import json
import math

import ca_lib as ca
from city_kit import foliage
from mathutils import Matrix, Vector, noise

L = json.loads((ca.REPO / "src/features/world/config/district-settings.layout.json").read_text(encoding="utf8"))
CANVAS = ("CA_CanvasWarm", "CA_CanvasTeal", "CA_Banner")


def panel(k, pts, mat, both=False):
    """Flat polygon from explicit points; fabric gets a back too."""
    faces = [tuple(range(len(pts)))]
    k.mesh("Panel", pts, faces, mat)
    if both:
        k.mesh("Panel back", pts[::-1], faces, mat)


def label(k, text, z, y, height, width, mat="CA_Signage", rot=0.0):
    """One line of text; the cap height shrinks until it fits."""
    k.text("Label", text, (0, y, z), min(height, width / (0.98 * max(len(text), 1))), mat, rot_z=rot, depth=0, resolution=2)


# ------------------------------------------------------------------ shared
def banner_mast(k, rng, item):
    """Slim mast with a hanging banner: the same family in the plaza and around the arena."""
    k.tube("Foot", (0, 0, 0), (0, 0, 0.14), 0.24, "CA_Stone", sides=12)
    k.tube("Mast", (0, 0, 0.14), (0, 0, 6.2), 0.055, "CA_Metal", sides=8)
    k.tube("Tip", (0, 0, 6.2), (0, 0, 6.28), 0.08, "CA_Metal", sides=8)
    for z in (5.95, 2.5):
        k.box("Arm", (0.58, 0, z), (1.16, 0.04, 0.04), "CA_Metal")
    k.box("Cloth", (0.62, 0, 2.54), (0.98, 0.016, 3.41), "CA_Banner")
    k.box("Hem", (0.62, 0, 2.54), (0.98, 0.022, 0.5), "CA_Canvas")
    for side, rot in ((-1, 0), (1, math.pi)):
        k.text("Emblem", item["label"], (0.62, side * 0.012, 4.75), 0.34, "CA_Canvas", rot_z=rot, depth=0, resolution=2)
        for i, w in enumerate((0.5, 0.34, 0.42)):  # short lines, like code
            k.box("Line", (0.62, side * 0.011, 3.95 - i * 0.16), (w, 0.004, 0.05), "CA_Canvas")


def stone_bench(k, rng, item):
    k.box("Block", (0, 0, 0), (2.5, 0.56, 0.4), "CA_Stone", bevel=0.04)
    for i in range(3):
        k.box("Slat", (0, -0.17 + i * 0.17, 0.4), (2.3, 0.13, 0.05), "CA_Wood")
    k.box("Glow", (0, -0.284, 0.05), (2.1, 0.01, 0.03), "CA_AccentWarm")


def wayfinder(k, rng, item):
    """Blades point at the districts: `to` holds a name and where it lies. Placed with face 0."""
    k.tube("Foot", (0, 0, 0), (0, 0, 0.1), 0.2, "CA_Stone", sides=12)
    k.tube("Post", (0, 0, 0.1), (0, 0, 3.4), 0.06, "CA_Paint", sides=10)
    k.tube("Cap", (0, 0, 3.4), (0, 0, 3.46), 0.09, "CA_AccentWarm", sides=10)
    for i, (name, x, z) in enumerate(item["to"]):
        yaw = math.atan2(-(z - item["at"][1]), x - item["at"][0])
        turn = Matrix.Rotation(yaw, 4, "Z")
        w, h, y = 1.7, 0.3, 2.95 - i * 0.38
        outline = [(0.07, 0), (w, 0), (w + 0.17, h / 2), (w, h), (0.07, h)]
        verts = [turn @ Vector((a, side * 0.025, y + b)) for side in (-1, 1) for a, b in outline]
        n = len(outline)
        faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((j + 1) % n, j, n + j, n + (j + 1) % n) for j in range(n)]
        k.mesh("Blade", verts, faces, "CA_Paint")
        for side, rot in ((-1, 0), (1, math.pi)):
            k.text("Name", name, turn @ Vector((0.92, side * 0.03, y + h / 2)), min(0.13, 1.45 / (0.98 * len(name))), "CA_Signage",
                   rot_z=yaw + rot, depth=0, resolution=2)


def city_relief(k, rng, item):
    """Cast model of the city on a stone drum: orientation, and a place to stop behind the tower."""
    k.lathe("Drum", [(1.35, 0), (1.35, 0.06), (1.22, 0.12), (1.22, 0.74), (1.66, 0.82), (1.66, 0.9), (1.6, 0.93), (0, 0.93)], "CA_Stone", sides=36, smooth=False)
    k.tube("Lawn", (0, 0, 0.92), (0, 0, 0.934), 1.5, "CA_Leaves", sides=36)
    for a in (0, 1):
        k.box("Avenue", (0, 0, 0.93), (0.1, 2.94, 0.01) if a else (2.94, 0.1, 0.01), "CA_Ink")
    k.tube("Ring", (0, 0, 0.93), (0, 0, 0.942), 0.42, "CA_Ink", sides=24)
    k.tube("Plaza", (0, 0, 0.93), (0, 0, 0.95), 0.32, "CA_Stone", sides=24)
    k.box("Tower", (0, 0, 0.94), (0.15, 0.15, 0.52), "CA_Banner", bevel=0.01)
    k.box("Tower light", (0, 0, 1.46), (0.08, 0.08, 0.03), "CA_AccentWarm")
    for _ in range(52):
        a, r = rng.random() * math.tau, rng.uniform(0.52, 1.36)
        x, y = math.cos(a) * r, math.sin(a) * r
        if min(abs(x), abs(y)) < 0.14:
            continue
        k.box("House", (x, y, 0.93), (rng.uniform(0.08, 0.14), rng.uniform(0.08, 0.14), rng.uniform(0.05, 0.2)), "CA_Metal")


# ------------------------------------------------------------------ Tech District
def media_sign(k, rng, item):
    """Low media wall: dark frame, calm blue screen, the district's name."""
    k.box("Plinth", (0, 0, 0), (4.6, 0.6, 0.35), "CA_Concrete", bevel=0.04)
    k.box("Frame", (0, 0, 0.35), (4.4, 0.3, 2.1), "CA_Paint", bevel=0.03)
    k.box("Screen", (0, -0.152, 0.5), (4.16, 0.01, 1.8), "CA_Screen")
    for i, h in enumerate((0.3, 0.52, 0.4, 0.7, 0.58, 0.85, 0.66, 0.95, 0.78)):
        k.box("Column", (-1.72 + i * 0.2, -0.16, 0.62), (0.1, 0.006, h * 0.55), "CA_AccentBlue")
    for i in range(3):
        k.box("Row", (1.1, -0.16, 0.66 + i * 0.16), (1.5 - i * 0.35, 0.006, 0.05), "CA_GlassOpaque")
    label(k, item["label"], 1.72, -0.162, 0.36, 3.9)
    k.box("Light", (0, -0.31, 0.1), (4.2, 0.01, 0.04), "CA_AccentBlue")
    k.box("Back", (0, 0.152, 0.6), (4.0, 0.01, 1.6), "CA_Metal")


def led_gate(k, rng, item):
    """Portal over the path to the lab; a row of them draws the eye along it."""
    for s in (-1, 1):
        k.box("Foot", (s * 3.4, 0, 0), (0.5, 0.8, 0.16), "CA_Concrete", bevel=0.02)
        k.box("Post", (s * 3.4, 0, 0.16), (0.28, 0.56, 4.1), "CA_Paint", bevel=0.02)
        k.box("Inner light", (s * 3.252, 0, 0.3), (0.016, 0.06, 3.86), "CA_AccentBlue")
        for y in (-0.285, 0.285):
            k.box("Edge", (s * 3.4, y, 0.3), (0.1, 0.012, 3.8), "CA_Metal")
    k.box("Beam", (0, 0, 4.1), (7.08, 0.56, 0.3), "CA_Paint", bevel=0.02)
    k.box("Beam light", (0, 0, 4.085), (6.5, 0.06, 0.016), "CA_AccentBlue")
    for i in range(7):
        k.box("Fin", (-2.7 + i * 0.9, 0, 4.4), (0.05, 0.5, 0.16), "CA_Metal")


def totem(k, rng, item):
    """Building sign: a name and one line of light."""
    k.box("Foot", (0, 0, 0), (1.3, 0.5, 0.12), "CA_Concrete", bevel=0.02)
    k.box("Body", (0, 0, 0.12), (1.1, 0.24, 2.88), "CA_Paint", bevel=0.03)
    k.box("Screen", (0, -0.122, 1.05), (0.94, 0.01, 1.78), "CA_Screen")
    words = item["label"].split(" ")
    for i, word in enumerate(words):
        k.text("Word", word, (0, -0.142, 2.5 - i * 0.28), min(0.16, 0.84 / (0.98 * len(word))), "CA_Signage", depth=0, resolution=2)
    for i, w in enumerate((0.7, 0.5, 0.62, 0.36, 0.56)):
        k.box("Row", (-0.4 + w / 2, -0.14, 1.5 - i * 0.09), (w, 0.005, 0.03), "CA_AccentBlue" if i == 0 else "CA_GlassOpaque")
    for s in (-1, 1):
        k.box("Side light", (s * 0.555, 0, 0.3), (0.012, 0.06, 2.5), "CA_AccentBlue")


def solar_tree(k, rng, item):
    """Steel stem with a tilted canopy of hexagonal solar cells and a round seat."""
    k.lathe("Seat", [(0.95, 0.0), (0.95, 0.4), (0.9, 0.46), (0.1, 0.46)], "CA_Concrete", sides=18, smooth=False)
    k.lathe("Seat light", [(0.955, 0.06), (0.965, 0.06), (0.965, 0.1), (0.955, 0.1)], "CA_AccentBlue", sides=18)
    k.tube("Stem", (0, 0, 0.3), (0, 0, 4.2), 0.13, "CA_Metal", r1=0.08, sides=10)
    tilt = Matrix.Translation((0, 0, 4.45)) @ Matrix.Rotation(math.radians(16), 4, "X")
    cells = [(0, 0)] + [(1.32 * math.cos(math.radians(30 + 60 * i)), 1.32 * math.sin(math.radians(30 + 60 * i))) for i in range(6)]
    for cx, cy in cells:
        corners = [(math.cos(math.radians(60 * i)), math.sin(math.radians(60 * i))) for i in range(6)]
        rim = [tilt @ Vector((cx + 0.74 * a, cy + 0.74 * b, z)) for z in (0, 0.045) for a, b in corners]
        cell = [tilt @ Vector((cx + 0.68 * a, cy + 0.68 * b, 0.05)) for a, b in corners]
        k.mesh("Cell frame", rim, [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], "CA_Metal")
        k.mesh("Cell", cell, [(0, 1, 2, 3, 4, 5)], "CA_Screen")
        if cx or cy:
            k.tube("Rib", (0, 0, 4.0), tuple(tilt @ Vector((cx * 0.9, cy * 0.9, -0.01))), 0.035, "CA_Metal", sides=5, caps=False)


def data_rack(k, rng, item):
    """Outdoor edge node beside the data center: two cabinets with status lights."""
    k.box("Slab", (0, 0, 0), (2.1, 1.15, 0.12), "CA_Concrete", bevel=0.02)
    for s in (-0.47, 0.47):
        k.box("Cabinet", (s, 0, 0.12), (0.88, 0.92, 2.0), "CA_Paint", bevel=0.02)
        for i in range(9):
            k.box("Vent", (s, -0.465, 0.34 + i * 0.18), (0.7, 0.012, 0.07), "CA_Ink")
            k.box("Status", (s - 0.28 + rng.random() * 0.12, -0.474, 0.36 + i * 0.18), (0.035, 0.006, 0.025),
                  "CA_AccentBlue" if rng.random() < 0.75 else "CA_AccentWarm")
        k.box("Fan", (s, 0, 2.12), (0.6, 0.6, 0.1), "CA_Metal", bevel=0.01)


def work_pod(k, rng, item):
    """Open booth: timber lining, a table and two stools, warm strip under the roof."""
    k.box("Floor", (0, 0, 0), (3.1, 2.6, 0.06), "CA_Concrete")
    k.box("Back", (0, 1.2, 0.06), (3.0, 0.1, 2.5), "CA_Paint")
    k.box("Lining", (0, 1.14, 0.06), (2.76, 0.03, 2.4), "CA_Wood")
    for s in (-1, 1):
        k.box("Side", (s * 1.45, 0, 0.06), (0.1, 2.5, 2.5), "CA_Paint")
        k.box("Window", (s * 1.45, -0.2, 0.95), (0.11, 1.5, 1.0), "CA_GlassOpaque")
    k.box("Roof", (0, -0.1, 2.56), (3.2, 2.9, 0.12), "CA_Paint", bevel=0.02)
    k.box("Strip", (0, -1.4, 2.54), (2.6, 0.05, 0.02), "CA_AccentWarm")
    k.box("Table", (0, 0.25, 0.72), (1.5, 0.62, 0.05), "CA_Wood")
    k.box("Leg", (0, 0.25, 0.06), (0.1, 0.4, 0.66), "CA_Paint")
    k.box("Screen", (0, 1.1, 1.15), (1.3, 0.05, 0.74), "CA_Screen")
    for x in (-0.45, 0.45):
        k.tube("Stool", (x, -0.45, 0.06), (x, -0.45, 0.5), 0.18, "CA_CanvasTeal", sides=12)


def light_bench(k, rng, item):
    k.box("Seat", (0, 0, 0.14), (2.6, 0.54, 0.32), "CA_Concrete", bevel=0.05)
    k.box("Base", (0, 0, 0), (2.3, 0.36, 0.14), "CA_Paint")
    k.box("Glow", (0, -0.185, 0.05), (2.2, 0.012, 0.04), "CA_AccentBlue")


# ------------------------------------------------------------------ Learning District
def book_sign(k, rng, item):
    """Stone wall with a row of book spines on top."""
    k.box("Wall", (0, 0, 0), (4.4, 0.5, 1.2), "CA_Stone", bevel=0.04)
    label(k, item["label"], 0.72, -0.256, 0.26, 3.9, "CA_Ink")
    k.box("Light", (0, -0.255, 0.18), (3.9, 0.01, 0.03), "CA_AccentWarm")
    x = -2.0
    while x < 1.95:
        w, h = rng.uniform(0.07, 0.15), rng.uniform(0.24, 0.36)
        k.box("Spine", (x + w / 2, 0.02, 1.2), (w * 0.92, 0.26, h), rng.choice(("CA_CanvasWarm", "CA_CanvasTeal", "CA_Canvas", "CA_Banner", "CA_Wood")))
        x += w


def book(k, at, size, yaw, cover):
    """Closed book lying flat: two boards, a spine and the page block."""
    w, d, h = size
    m = Matrix.Translation(at) @ Matrix.Rotation(yaw, 4, "Z")

    def part(y, z, bw, bd, bh, mat):
        verts = [m @ Vector((a * bw / 2, y + b * bd / 2, z + c * bh)) for c in (0, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        k.mesh("Book", verts, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)
    part(0, 0, w, d, 0.05, cover)
    part(0, h - 0.05, w, d, 0.05, cover)
    part(d / 2 - 0.03, 0.05, w, 0.06, h - 0.1, cover)
    part(-0.04, 0.05, w - 0.12, d - 0.14, h - 0.1, "CA_Canvas")


def book_stack(k, rng, item):
    """The district's landmark: four giant books with an open one on top."""
    k.box("Plinth", (0, 0, 0), (2.5, 1.9, 0.2), "CA_Stone", bevel=0.04)
    z = 0.2
    for size, yaw, cover in (((2.1, 1.5, 0.42), 0.08, "CA_CanvasTeal"), ((1.95, 1.42, 0.34), -0.16, "CA_CanvasWarm"),
                             ((1.8, 1.3, 0.4), 0.2, "CA_Banner"), ((1.6, 1.2, 0.28), -0.05, "CA_Wood")):
        book(k, (0, 0, z), size, yaw, cover)
        z += size[2]

    def page(x):
        return 0.3 * math.sin(math.pi * min(1, x / 0.85) * 0.82 + 0.35)
    for s in (-1, 1):  # open pages, curved
        for j in range(5):
            x0, x1 = j * 0.17, (j + 1) * 0.17
            pts = [(s * x0, -0.55, z + page(x0)), (s * x1, -0.55, z + page(x1)), (s * x1, 0.55, z + page(x1)), (s * x0, 0.55, z + page(x0))]
            panel(k, pts if s > 0 else pts[::-1], "CA_Canvas", both=True)
        for i in range(4):
            y = -0.36 + i * 0.22
            for j in range(1, 4):
                x0, x1 = j * 0.17, (j + 1) * 0.17
                pts = [(s * x0, y, z + page(x0) + 0.008), (s * x1, y, z + page(x1) + 0.008), (s * x1, y + 0.05, z + page(x1) + 0.008), (s * x0, y + 0.05, z + page(x0) + 0.008)]
                panel(k, pts if s > 0 else pts[::-1], "CA_Ink")
    k.box("Glow", (0, -0.955, 0.06), (2.1, 0.01, 0.03), "CA_AccentWarm")


def pergola(k, rng, item):
    """Open-air library: timber frame, planted beams and three book shelves."""
    for x in (-6.6, -2.2, 2.2, 6.6):
        for y in (-1.1, 1.1):
            if y > 0 and abs(x) < 3:
                continue
            k.box("Foot", (x, y, 0), (0.26, 0.26, 0.12), "CA_Stone")
            k.box("Post", (x, y, 0.12), (0.16, 0.16, 2.68), "CA_Wood")
    for y in (-1.1, 1.1):
        k.box("Beam", (0, y, 2.8), (13.8, 0.14, 0.2), "CA_Wood")
    for i in range(24):
        k.box("Rafter", (-6.67 + i * 0.58, 0, 3.0), (0.07, 2.9, 0.14), "CA_Wood")
    k.box("Warm line", (0, -1.02, 2.79), (13.2, 0.03, 0.02), "CA_AccentWarm")
    covers = ("CA_CanvasWarm", "CA_CanvasTeal", "CA_Canvas", "CA_Banner", "CA_Paint")
    for x in (-4.4, 0, 4.4):
        k.box("Shelf back", (x, 1.05, 0.1), (3.2, 0.04, 1.9), "CA_Wood")
        for e in (-1.58, 1.58):
            k.box("Shelf side", (x + e, 1.05, 0), (0.06, 0.42, 2.04), "CA_Wood")
        for i in range(5):
            z = 0.1 + i * 0.47
            k.box("Board", (x, 1.05, z), (3.14, 0.4, 0.04), "CA_Wood")
            if i == 4:
                continue
            u = -1.48
            while u < 1.2:  # a few volumes per box
                w, h = rng.uniform(0.12, 0.3), rng.uniform(0.26, 0.38)
                if rng.random() < 0.86:
                    k.box("Books", (x + u + w / 2, 0.95, z + 0.04), (w * 0.94, 0.2, h), rng.choice(covers))
                u += w
    for x in (-5.5, -1.2, 3.1, 5.8):
        foliage(k, (x, rng.uniform(-0.6, 0.6), 3.2), (1.0, 0.8, 0.24), rng, 1, 16, 1)


def study_table(k, rng, item):
    k.box("Top", (0, 0, 0.7), (2.2, 0.82, 0.06), "CA_Wood", bevel=0.015)
    for x in (-0.85, 0.85):
        k.box("Leg", (x, 0, 0), (0.08, 0.62, 0.7), "CA_Paint")
    for y in (-0.74, 0.74):
        k.box("Seat", (0, y, 0.4), (2.0, 0.32, 0.05), "CA_Wood")
        for x in (-0.75, 0.75):
            k.box("Seat leg", (x, y, 0), (0.06, 0.26, 0.4), "CA_Paint")
    for x, y, yaw in ((-0.55, -0.16, 0.2), (0.5, 0.18, 2.9)):  # open notebooks
        m = Matrix.Translation((x, y, 0.765)) @ Matrix.Rotation(yaw, 4, "Z")
        for s in (-1, 1):
            pts = [m @ Vector(p) for p in ((0, -0.13, 0), (s * 0.19, -0.13, 0.012), (s * 0.19, 0.13, 0.012), (0, 0.13, 0))]
            panel(k, pts if s > 0 else pts[::-1], "CA_Canvas")
    k.tube("Lamp", (0, 0, 0.76), (0, 0, 1.12), 0.018, "CA_Paint", sides=6)
    k.lathe("Shade", [(0.15, 1.08), (0.05, 1.2)], "CA_CanvasWarm", sides=12)
    k.tube("Bulb", (0, 0, 1.07), (0, 0, 1.1), 0.1, "CA_AccentWarm", sides=10)


def code_board(k, rng, item):
    """Blackboard with abstract lines of code: shapes only, nothing to read."""
    for x in (-1.95, 1.95):
        k.box("Post", (x, 0, 0), (0.12, 0.16, 2.5), "CA_Wood")
    k.box("Board", (0, 0, 0.7), (3.8, 0.08, 1.7), "CA_Ink")
    for z in (0.64, 2.4):
        k.box("Rail", (0, 0, z), (3.9, 0.14, 0.08), "CA_Wood")
    rows = ((0, (0.5, 0.9)), (1, (0.7, 0.3, 0.6)), (2, (1.1, 0.4)), (2, (0.4, 0.8, 0.3)), (1, (0.6,)), (0, (0.25,)))
    for side in (-1, 1):  # mirrored on the back so both sides read left to right
        for i, (indent, parts) in enumerate(rows):
            x = -1.6 + indent * 0.35
            for j, w in enumerate(parts):
                k.box("Code", (-side * (x + w / 2), side * 0.043, 2.12 - i * 0.24), (w, 0.006, 0.07), ("CA_Canvas", "CA_CanvasWarm", "CA_CanvasTeal")[(i + j) % 3])
                x += w + 0.12


def amphitheatre(k, rng, item):
    """Three half-round steps around a timber stage, open to the front."""
    n, a0, a1 = 18, math.radians(5), math.radians(175)
    ring = [(math.cos(a0 + (a1 - a0) * i / n), math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    faces = []
    for i in range(n):
        a, b = i * 4, i * 4 + 4
        faces += [(a, a + 1, b + 1, b), (a + 1, a + 2, b + 2, b + 1), (a + 2, a + 3, b + 3, b + 2)]
    faces += [(3, 2, 1, 0), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)]
    for r, h in ((5.2, 0.42), (6.2, 0.84), (7.2, 1.26)):
        for name, r0, r1, z0, z1, mat in (("Tier", r, r + 1, 0, h, "CA_Stone"), ("Seat", r - 0.03, r + 0.5, h, h + 0.05, "CA_Wood")):
            k.mesh(name, [(x * q, y * q, z) for x, y in ring for q, z in ((r0, z0), (r0, z1), (r1, z1), (r1, z0))], faces, mat)
        k.mesh("Seat light", [(x * (r - 0.01), y * (r - 0.01), z) for x, y in ring for z in (h - 0.07, h - 0.04)],
               [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)], "CA_AccentWarm")
    k.tube("Stage", (0, 0, 0), (0, 0, 0.1), 2.6, "CA_Wood", sides=36)


# ------------------------------------------------------------------ Competition District
def scoreboard(k, rng, item):
    """Idle display: the arena's name and empty digits. Nothing is being played yet."""
    for x in (-2.5, 2.5):
        k.box("Foot", (x, 0, 0), (0.9, 0.8, 0.2), "CA_Concrete", bevel=0.03)
        k.tube("Post", (x, 0.08, 0.2), (x, 0.08, 1.4), 0.13, "CA_Metal", sides=10)
    k.box("Housing", (0, 0, 1.3), (6.2, 0.42, 3.3), "CA_Paint", bevel=0.05)
    k.box("Display", (0, -0.212, 1.45), (5.9, 0.012, 3.0), "CA_Ink")
    label(k, item["label"], 3.98, -0.222, 0.38, 5.2)
    k.box("Rule", (0, -0.222, 3.58), (5.5, 0.008, 0.03), "CA_AccentViolet")
    for x in (-1.65, 1.65):
        k.box("Panel", (x, -0.222, 1.7), (2.2, 0.008, 1.6), "CA_Screen")
        for s in (-0.45, 0.45):
            k.box("Dash", (x + s, -0.23, 2.44), (0.56, 0.008, 0.11), "CA_Signage")
    for z in (2.15, 2.72):
        k.box("Colon", (0, -0.222, z), (0.15, 0.008, 0.15), "CA_Signage")
    k.box("Back", (0, 0.215, 1.6), (5.6, 0.02, 2.7), "CA_Metal")
    label(k, item["label"], 3.0, 0.232, 0.38, 5.2, "CA_Ink", rot=math.pi)


def floodlight(k, rng, item):
    k.box("Foot", (0, 0, 0), (0.9, 0.9, 0.3), "CA_Concrete", bevel=0.04)
    k.tube("Mast", (0, 0, 0.3), (0, 0, 10), 0.14, "CA_Metal", r1=0.09, sides=10)
    k.box("Frame", (0, -0.05, 9.2), (2.5, 0.1, 1.35), "CA_Paint")
    for i in range(3):
        for j in range(2):
            k.box("Lamp", (-0.8 + i * 0.8, -0.16, 9.3 + j * 0.62), (0.62, 0.14, 0.48), "CA_Paint")
            k.box("Lens", (-0.8 + i * 0.8, -0.235, 9.34 + j * 0.62), (0.54, 0.012, 0.4), "CA_Signage")


def podium(k, rng, item):
    for x, h, number, mat in ((0, 0.95, "1", "CA_CanvasWarm"), (-1.2, 0.68, "2", "CA_Banner"), (1.2, 0.48, "3", "CA_CanvasTeal")):
        k.box("Step", (x, 0, 0), (1.18, 1.2, h), "CA_Stone", bevel=0.03)
        k.box("Face", (x, -0.605, 0.06), (1.02, 0.02, h - 0.14), mat)
        k.text("Place", number, (x, -0.62, h * 0.5), min(0.34, h * 0.45), "CA_Canvas", depth=0, resolution=2)


def bleacher(k, rng, item):
    for i in range(3):
        y, z = -0.9 + i * 0.8, 0.42 + i * 0.4
        k.box("Seat", (0, y, z - 0.06), (8, 0.42, 0.07), "CA_Wood", bevel=0.01)
        k.box("Riser", (0, y + 0.24, 0), (7.9, 0.04, z), "CA_Metal")
        for x in (-3.8, -1.27, 1.27, 3.8):
            k.box("Leg", (x, y, 0), (0.07, 0.5, z - 0.06), "CA_Paint")


def duel_desks(k, rng, item):
    """Two desks facing each other: the head-to-head format, switched off."""
    for s in (-1, 1):
        x = s * 1.5
        k.box("Desk", (x, 0, 0.72), (0.8, 1.7, 0.05), "CA_Wood", bevel=0.01)
        for y in (-0.75, 0.75):
            k.box("Leg", (x, y, 0), (0.6, 0.07, 0.72), "CA_Paint")
        k.box("Front", (x - s * 0.37, 0, 0.2), (0.03, 1.5, 0.5), "CA_Banner" if s < 0 else "CA_CanvasWarm")
        k.box("Stand", (x - s * 0.2, 0, 0.77), (0.14, 0.3, 0.2), "CA_Metal")
        k.box("Monitor", (x - s * 0.2, 0, 0.94), (0.05, 0.86, 0.5), "CA_Paint")
        k.box("Picture", (x - s * 0.17, 0, 0.97), (0.012, 0.8, 0.44), "CA_Screen")
        k.box("Keyboard", (x + s * 0.14, 0, 0.77), (0.16, 0.46, 0.025), "CA_Ink")
        k.tube("Chair foot", (s * 2.45, 0, 0), (s * 2.45, 0, 0.44), 0.05, "CA_Metal", sides=8)
        k.box("Chair seat", (s * 2.45, 0, 0.44), (0.46, 0.48, 0.07), "CA_Paint", bevel=0.02)
        k.box("Chair back", (s * 2.68, 0, 0.52), (0.07, 0.46, 0.62), "CA_Paint", bevel=0.02)


# ------------------------------------------------------------------ Company District
def reflecting_pool(k, rng, item):
    hw, hd = L["pieces"]["reflecting-pool"]["box"][0][2:4]
    for s in (-1, 1):
        k.box("Long rim", (s * (hw - 0.22), 0, 0), (0.44, hd * 2, 0.48), "CA_Stone", bevel=0.03)
        k.box("Short rim", (0, s * (hd - 0.22), 0), (hw * 2 - 0.88, 0.44, 0.48), "CA_Stone", bevel=0.03)
        k.box("Rim light", (s * (hw + 0.006), 0, 0.05), (0.012, hd * 2 - 0.5, 0.03), "CA_AccentWarm")
    k.box("Water", (0, 0, 0), (hw * 2 - 0.88, hd * 2 - 0.88, 0.4), "CA_Water")


def steel_sculpture(k, rng, item):
    """Rising stack of turning frames: steady growth, in polished steel."""
    k.box("Base", (0, 0, 0), (1.1, 1.1, 0.5), "CA_Stone", bevel=0.03)
    z, t, h = 0.5, 0.11, 0.2
    for i in range(11):
        s = 1.5 - i * 0.075
        m = Matrix.Translation((0, 0, z)) @ Matrix.Rotation(i * math.radians(11), 4, "Z")
        outer = [(-s / 2, -s / 2), (s / 2, -s / 2), (s / 2, s / 2), (-s / 2, s / 2)]
        inner = [(x * (1 - 2 * t / s), y * (1 - 2 * t / s)) for x, y in outer]
        verts = [m @ Vector((x, y, q)) for q in (0, h) for ring in (outer, inner) for x, y in ring]
        faces = []
        for j in range(4):
            n = (j + 1) % 4
            faces += [(j, n, 8 + n, 8 + j), (4 + n, 4 + j, 12 + j, 12 + n), (8 + j, 8 + n, 12 + n, 12 + j), (n, j, 4 + j, 4 + n)]
        k.mesh("Frame", verts, faces, "CA_Metal")
        if i < 10:
            for x, y in outer[::2]:
                p = m @ Vector((x * 0.86, y * 0.86, h))
                k.tube("Link", p, p + Vector((0, 0, 0.14)), 0.03, "CA_Metal", sides=5, caps=False)
        z += h + 0.14
    k.box("Crown", (0, 0, z - 0.14), (0.24, 0.24, 0.06), "CA_AccentWarm")


def steel_sign(k, rng, item):
    k.box("Base", (0, 0, 0), (4.6, 0.56, 0.4), "CA_Stone", bevel=0.03)
    k.box("Body", (0, 0, 0.4), (4.3, 0.26, 1.24), "CA_Paint", bevel=0.02)
    k.box("Cap", (0, 0, 1.64), (4.36, 0.32, 0.05), "CA_Metal")
    k.box("Side", (-2.0, -0.136, 0.4), (0.22, 0.02, 1.24), "CA_Metal")
    k.text("Label", item["label"], (0.12, -0.134, 1.1), 0.22, "CA_Signage", depth=0, resolution=2)
    k.box("Line", (0.12, -0.134, 0.68), (3.4, 0.008, 0.025), "CA_AccentWarm")


def flag_pole(k, rng, item):
    k.tube("Base", (0, 0, 0), (0, 0, 0.3), 0.16, "CA_Stone", sides=12)
    k.tube("Pole", (0, 0, 0.3), (0, 0, 8), 0.05, "CA_Metal", r1=0.035, sides=8)
    k.tube("Ball", (0, 0, 8), (0, 0, 8.1), 0.07, "CA_Metal", sides=8)
    n, w, h = 8, 1.9, 1.2
    verts = [(0.05 + w * i / n, 0.16 * math.sin(i * 0.95) * i / n, 6.6 + z - 0.05 * i / n) for i in range(n + 1) for z in (0, h)]
    faces = [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(n)]
    mat = CANVAS[item["style"]] if item["style"] else "CA_Canvas"
    k.mesh("Flag", verts, faces, mat, smooth=True)
    k.mesh("Flag back", verts, [f[::-1] for f in faces], mat, smooth=True)


def hedge(k, rng, item):
    """Clipped hedge in a low stone tray."""
    k.box("Tray", (0, 0, 0), (3.2, 0.72, 0.28), "CA_Stone", bevel=0.02)
    nx, verts = 16, []
    section = ((-0.27, 0.28), (-0.29, 0.6), (-0.25, 0.92), (0.0, 0.96), (0.25, 0.92), (0.29, 0.6), (0.27, 0.28))
    for i in range(nx + 1):
        for y, z in section:
            verts.append((-1.48 + 2.96 * i / nx + rng.uniform(-0.02, 0.02), y + rng.uniform(-0.03, 0.03), z + rng.uniform(-0.025, 0.025)))
    faces = [(i * 7 + j + 1, i * 7 + j, i * 7 + j + 7, i * 7 + j + 8) for i in range(nx) for j in range(6)]
    faces += [tuple(range(7)), tuple(range(nx * 7 + 6, nx * 7 - 1, -1))]
    k.mesh("Hedge", verts, faces, "CA_Leaves", smooth=True)
    for mat in ("CA_LeafTip", "CA_Leaves"):  # loose leaves soften the outline
        lv, lf = [], []
        for _ in range(60):
            side = rng.choice((-1, 0, 1))
            p = Vector((rng.uniform(-1.45, 1.45), side * 0.3 if side else rng.uniform(-0.25, 0.25), rng.uniform(0.35, 0.9) if side else 0.97))
            a = Vector((rng.uniform(-1, 1), rng.uniform(-0.3, 0.3), rng.uniform(-1, 1))).normalized() * 0.06
            b = Vector((rng.uniform(-1, 1), side, 0.4)).normalized() * 0.07
            i = len(lv)
            lv += [p - a, p + b, p + a]
            lf += [(i, i + 1, i + 2), (i + 2, i + 1, i)]
        k.mesh("Leaves", lv, lf, mat)


def meeting_pod(k, rng, item):
    """Open pavilion for an informal meeting: steel frame, timber ceiling, round table."""
    for x in (-1.6, 1.6):
        for y in (-1.6, 1.6):
            k.box("Post", (x, y, 0), (0.12, 0.12, 2.7), "CA_Paint")
    k.box("Roof", (0, 0, 2.7), (3.9, 3.9, 0.16), "CA_Facade", bevel=0.03)
    k.box("Ceiling", (0, 0, 2.66), (3.6, 3.6, 0.04), "CA_Wood")
    k.box("Light", (0, 0, 2.64), (1.5, 0.1, 0.02), "CA_AccentWarm")
    k.tube("Table", (0, 0, 0.7), (0, 0, 0.75), 0.62, "CA_Wood", sides=20)
    k.tube("Table leg", (0, 0, 0), (0, 0, 0.7), 0.06, "CA_Metal", sides=8)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        k.box("Chair", (math.cos(a) * 0.98, math.sin(a) * 0.98, 0), (0.42, 0.42, 0.44), "CA_Banner" if i % 2 else "CA_Canvas", rot_z=a, bevel=0.03)


# ------------------------------------------------------------------ Marketplace
def market_arch(k, rng, item):
    """Gate over the boulevard: timber columns, a light truss and the name."""
    for s in (-1, 1):
        x = s * 8.7
        k.box("Foot", (x, 0, 0), (0.8, 0.8, 0.5), "CA_Stone", bevel=0.04)
        k.box("Column", (x, 0, 0.5), (0.5, 0.5, 5.7), "CA_Wood", bevel=0.03)
        for i in range(3):
            k.box("Band", (x, 0, 1.4 + i * 1.5), (0.54, 0.54, 0.08), "CA_Paint")
        for y in (-0.36, 0.36):
            k.box("Lantern", (x, y, 2.5), (0.22, 0.2, 0.5), "CA_AccentWarm")
            k.box("Lantern cap", (x, y, 3.0), (0.3, 0.28, 0.05), "CA_Paint")
    for z in (5.2, 6.05):
        k.box("Chord", (0, 0, z), (18.2, 0.16, 0.14), "CA_Paint")
    for i in range(17):
        x0, up = -8.5 + i, i % 2 == 0
        k.tube("Brace", (x0, 0, 5.3 if up else 6.08), (x0 + 1, 0, 6.08 if up else 5.3), 0.03, "CA_Paint", sides=4, caps=False)
    for side in (-1, 1):
        k.box("Board", (0, side * 0.16, 5.02), (7.6, 0.08, 1.22), "CA_Paint", bevel=0.03)
        label(k, item["label"], 5.66, side * 0.206, 0.6, 6.8, rot=0 if side < 0 else math.pi)
        k.box("Board light", (0, side * 0.204, 5.14), (6.9, 0.008, 0.03), "CA_AccentWarm")


def string_lights(k, rng, item):
    """Two bowed lines of bulbs between poles on either side of the boulevard."""
    for s in (-1, 1):
        k.tube("Foot", (s * 8.4, 0, 0), (s * 8.4, 0, 0.4), 0.13, "CA_Paint", sides=8)
        k.tube("Pole", (s * 8.4, 0, 0.4), (s * 8.4, 0, 5), 0.05, "CA_Paint", sides=6)
    n = 20
    for bow in (-3.4, 3.4):
        pts = [Vector((-8.4 + 16.8 * i / n, bow * math.sin(math.pi * i / n), 4.95 - 0.95 * math.sin(math.pi * i / n))) for i in range(n + 1)]
        for a, b in zip(pts, pts[1:]):
            k.tube("Wire", a, b, 0.012, "CA_Ink", sides=3, caps=False)
        for p in pts[1:-1]:
            k.lathe("Bulb", [(0.0, -0.13), (0.05, -0.08), (0.025, -0.01)], "CA_AccentWarm", center=p, sides=6)


def stall(k, rng, item):
    """Market stall with a striped awning; plain boxes stand in for goods."""
    colour = CANVAS[item["style"]]
    for x in (-1.55, 1.55):
        for y, h in ((-0.95, 2.25), (0.8, 2.75)):
            k.box("Post", (x, y, 0), (0.09, 0.09, h), "CA_Wood")
    n = 8
    for i in range(n):  # awning: slope and a pointed front edge
        x0, x1 = -1.85 + 3.7 * i / n, -1.85 + 3.7 * (i + 1) / n
        mat = colour if i % 2 == 0 else "CA_Canvas"
        panel(k, [(x0, -1.35, 2.2), (x1, -1.35, 2.2), (x1, 0.95, 2.85), (x0, 0.95, 2.85)], mat, both=True)
        panel(k, [(x0, -1.35, 2.0), ((x0 + x1) / 2, -1.35, 1.92), (x1, -1.35, 2.0), (x1, -1.35, 2.2), (x0, -1.35, 2.2)], mat, both=True)
    k.box("Counter", (0, -0.55, 0), (3.1, 0.6, 0.86), "CA_Wood", bevel=0.02)
    k.box("Counter top", (0, -0.57, 0.86), (3.3, 0.78, 0.06), "CA_Wood", bevel=0.01)
    k.box("Front cloth", (0, -0.858, 0.1), (2.9, 0.012, 0.68), colour)
    for z in (0.5, 1.3):
        k.box("Back shelf", (0, 0.72, z), (3.0, 0.36, 0.05), "CA_Wood")
        for i in range(9):
            if rng.random() < 0.8:
                k.box("Box", (-1.3 + i * 0.32, 0.7, z + 0.05), (0.24, 0.24, rng.uniform(0.18, 0.42)), rng.choice(("CA_CanvasWarm", "CA_CanvasTeal", "CA_Canvas", "CA_Wood")))
    k.box("Back", (0, 0.88, 0.1), (3.1, 0.03, 1.9), "CA_Wood")
    for x in (-1.15, -0.35, 0.45, 1.2):  # trays on the counter
        k.box("Tray", (x, -0.6, 0.92), (0.62, 0.46, 0.1), "CA_Paint")
        for i in range(6):
            mat = rng.choice(("CA_CanvasWarm", "CA_CanvasTeal", "CA_Canvas", "CA_Banner"))
            k.box("Goods", (x - 0.2 + (i % 3) * 0.2, -0.7 + (i // 3) * 0.2, 1.0), (0.14, 0.14, rng.uniform(0.08, 0.2)), mat)
    k.box("Lamp", (0, -0.9, 2.2), (2.6, 0.06, 0.03), "CA_AccentWarm")


def plinth(k, rng, item):
    """Display plinth with a neutral object: cubes, a sphere or a ring."""
    k.box("Foot", (0, 0, 0), (1.0, 1.0, 0.1), "CA_Paint")
    k.box("Body", (0, 0, 0.1), (0.84, 0.84, 0.76), "CA_Facade", bevel=0.03)
    k.box("Glow", (0, 0, 0.86), (0.7, 0.7, 0.02), "CA_AccentWarm")
    if item["style"] == 0:
        for i in range(3):
            k.box("Cube", (0, 0, 0.9 + i * 0.22), (0.4 - i * 0.09, 0.4 - i * 0.09, 0.2), CANVAS[i], rot_z=i * 0.4, bevel=0.015)
    elif item["style"] == 1:
        profile = [(0.28 * math.sin(math.pi * i / 10), 1.2 - 0.28 * math.cos(math.pi * i / 10)) for i in range(11)]
        k.lathe("Sphere", profile, "CA_Metal", sides=20)
        k.tube("Stand", (0, 0, 0.88), (0, 0, 0.95), 0.12, "CA_Paint", sides=12)
    else:
        n = 20
        ring = [(0.3 * math.cos(i * math.tau / n), 0, 1.26 + 0.3 * math.sin(i * math.tau / n)) for i in range(n + 1)]
        for a, b in zip(ring, ring[1:]):
            k.tube("Ring", a, b, 0.055, "CA_CanvasTeal", sides=8, caps=False)
        k.box("Stand", (0, 0, 0.88), (0.24, 0.14, 0.05), "CA_Paint")


def cafe_set(k, rng, item):
    """Parasol, round table and three chairs."""
    colour = CANVAS[item["style"]]
    k.tube("Foot", (0, 0, 0), (0, 0, 0.06), 0.3, "CA_Paint", sides=14)
    k.tube("Pole", (0, 0, 0.06), (0, 0, 2.6), 0.025, "CA_Metal", sides=6)
    k.tube("Table", (0, 0, 0.7), (0, 0, 0.74), 0.42, "CA_Wood", sides=18)
    n, r = 8, 1.45
    for i in range(n):
        a, b = i * math.tau / n, (i + 1) * math.tau / n
        mat = colour if i % 2 == 0 else "CA_Canvas"
        p, q = (r * math.cos(a), r * math.sin(a)), (r * math.cos(b), r * math.sin(b))
        panel(k, [(0, 0, 2.62), (*p, 2.2), (*q, 2.2)], mat, both=True)
        panel(k, [(*p, 2.2), (*p, 2.08), (*q, 2.08), (*q, 2.2)], mat, both=True)
    for i in range(3):
        a = 0.5 + i * math.tau / 3
        c, s = math.cos(a), math.sin(a)
        x, y = c * 0.82, s * 0.82
        k.box("Chair seat", (x, y, 0.42), (0.38, 0.38, 0.04), "CA_Wood", rot_z=a)
        k.box("Chair back", (x + c * 0.18, y + s * 0.18, 0.46), (0.03, 0.36, 0.4), "CA_Wood", rot_z=a)
        for u, v in ((-0.16, -0.16), (0.16, -0.16), (0.16, 0.16), (-0.16, 0.16)):
            k.box("Chair leg", (x + u * c - v * s, y + u * s + v * c, 0), (0.03, 0.03, 0.42), "CA_Paint")


ITEMS = {name.replace("_", "-"): globals()[name] for name in (
    "banner_mast", "stone_bench", "wayfinder", "city_relief", "media_sign", "led_gate", "totem", "solar_tree", "data_rack",
    "work_pod", "light_bench", "book_sign", "book_stack", "pergola", "study_table", "code_board", "amphitheatre",
    "scoreboard", "floodlight", "podium", "bleacher", "duel_desks", "reflecting_pool", "steel_sculpture", "steel_sign",
    "flag_pole", "hedge", "meeting_pod", "market_arch", "string_lights", "stall", "plinth", "cafe_set")}
