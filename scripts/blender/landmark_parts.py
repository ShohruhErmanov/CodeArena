"""Architectural parts shared by the eight landmark buildings (landmark_buildings.py).

A Block draws itself twice from the same code: in detail, and with `far` set as a light silhouette
in the same colours. Sides are numbered 0 front (-Y, three.js +Z), 1 east, 2 north, 3 west; fractions
give the directions between. `u` runs along a side, `out` is the distance of a part's outer face.
"""
import math
import random

import ca_lib as ca
from city_kit import foliage
from mathutils import Matrix, Vector

BOOKS = ("CA_CanvasWarm", "CA_CanvasTeal", "CA_Banner", "CA_Canvas", "CA_Wood")


class Block(ca.Kit):
    def __init__(self, name, far, seed):
        super().__init__(name)
        self.far, self.rng = far, random.Random(seed)
        self.windows = random.Random(seed)  # own sequence: both versions light the same windows
        self.vol(1, 1)

    def vol(self, w, d, x=0.0, y=0.0):
        """Sets the rectangle that the following parts refer to."""
        self.w, self.d, self.ox, self.oy = w, d, x, y
        return self

    def half(self, side):
        return (self.d if side % 2 == 0 else self.w) / 2

    def span(self, side):
        return self.w if side % 2 == 0 else self.d

    def at(self, side, u, out, z):
        a = side * math.pi / 2
        c, s = math.cos(a), math.sin(a)
        return (self.ox + c * u + s * out, self.oy + s * u - c * out, z)

    def bar(self, side, u, out, z, w, d, h, mat, bevel=0.0):
        """Box whose outer face is `out` from the centre and which reaches `d` inwards."""
        return self.box("Bar", self.at(side, u, out - d / 2, z), (w, d, h), mat, bevel=0 if self.far else bevel,
                        rot_z=side * math.pi / 2, segments=1)

    def pane(self, side, u, out, z, w, h, mat):
        pts = [self.at(side, u + a * w / 2, out, z + b * h) for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1))]
        return self.mesh("Pane", pts, [(0, 1, 2, 3)], mat)

    def solid(self, z0, z1, mat, shrink=0.0, bevel=0.0):
        return self.box("Solid", (self.ox, self.oy, z0), (self.w - shrink, self.d - shrink, z1 - z0), mat, bevel=0 if self.far else bevel, segments=1)

    def lit(self, chance):
        return "CA_WindowLit" if self.windows.random() < chance else "CA_GlassOpaque"


def curtain(k, side, u0, u1, out, z0, z1, bays, floors, lit=0.3, fin=(0.12, 0.2), fin_mat="CA_Facade", slab=0.35, slab_mat="CA_Facade", slab_out=0.1):
    """Windows in a grid, floor bands across and fins running through. `out` is the glass."""
    bw, fh, mid = (u1 - u0) / bays, (z1 - z0) / floors, (u0 + u1) / 2
    if k.far:
        k.pane(side, mid, out, z0, u1 - u0, z1 - z0, "CA_GlassOpaque")
        for f in range(floors):
            for b in range(bays):
                if k.lit(lit) == "CA_WindowLit":
                    k.pane(side, u0 + (b + 0.5) * bw, out + 0.03, z0 + f * fh + slab, bw, fh - slab, "CA_WindowLit")
            k.pane(side, mid, out + slab_out, z0 + f * fh, u1 - u0, slab, slab_mat)
        for i in range(bays + 1):
            k.pane(side, u0 + i * bw, out + fin[1], z0, fin[0], z1 - z0, fin_mat)
        return
    for f in range(floors):
        z = z0 + f * fh
        for b in range(bays):
            k.pane(side, u0 + (b + 0.5) * bw, out, z + slab, bw, fh - slab, k.lit(lit))
        k.bar(side, mid, out + slab_out, z, u1 - u0, slab_out + 0.06, slab, slab_mat)
    for i in range(bays + 1):
        k.bar(side, u0 + i * bw, out + fin[1], z0, fin[0], fin[1] + 0.06, z1 - z0, fin_mat)


def corners(k, z0, z1, size, mat, out=0.0, sides=(0, 1, 2, 3)):
    for side in sides:
        u, o = k.span(side) / 2 - size / 2 + out, k.half(side) + out
        k.bar(side, u, o, z0, size, size, z1 - z0, mat)


def tower_floor(k, z0, z1, bays, floors, post=0.5, post_mat="CA_Facade", inset=0.3, **grid):
    """A glazed volume on all four sides of the current rectangle; `bays` for the front and the flank."""
    w, d = k.w, k.d
    k.solid(z0, z1, "CA_Ink", shrink=2 * inset + 0.1)
    for side in range(4):
        half = k.span(side) / 2 - post
        curtain(k, side, -half, half, k.half(side) - inset, z0, z1, bays[side % 2], floors, **grid)
    corners(k, z0, z1, post, post_mat)
    k.vol(w, d, k.ox, k.oy)


def band(k, z, h, mat, out=0.0, bevel=0.0):
    """Slab over the whole rectangle."""
    k.box("Band", (k.ox, k.oy, z), (k.w + 2 * out, k.d + 2 * out, h), mat, bevel=0 if k.far else bevel, segments=1)


def glow_line(k, z, out, h=0.05, mat="CA_AccentWarm", sides=(0, 1, 2, 3), trim=0.3):
    for side in sides:
        k.pane(side, 0, k.half(side) + out, z, k.span(side) - trim, h * (2 if k.far else 1), mat)


def room(k, side, u0, u1, out, depth, z0, z1, bays, back="CA_WindowLit", transom=2.7, frame="CA_Paint", walls="CA_Wood", far="CA_WindowLit"):
    """A lit room behind clear glass. Open towards the front, so what stands in it is visible."""
    mid, w = (u0 + u1) / 2, u1 - u0
    if k.far:
        k.pane(side, mid, out, z0, w, z1 - z0, far)
        for i in range(bays + 1):
            k.pane(side, u0 + i * w / bays, out + 0.05, z0, 0.14, z1 - z0, frame)
        return
    k.pane(side, mid, out - depth, z0, w, z1 - z0, back)
    k.bar(side, mid, out, z0 - 0.06, w, depth, 0.08, "CA_Stone")
    k.bar(side, mid, out, z1 - 0.06, w, depth, 0.1, "CA_Interior")
    lights = max(2, round(w / 2.6))
    for i in range(lights):
        k.bar(side, u0 + (i + 0.5) * w / lights, out - 0.4, z1 - 0.09, 0.12, depth - 0.8, 0.03, "CA_AccentWarm")
    if walls:
        for u in (u0 + 0.05, u1 - 0.05):
            k.bar(side, u, out, z0, 0.1, depth, z1 - z0, walls)
    k.pane(side, mid, out - 0.02, z0, w, z1 - z0, "CA_Glass")
    for i in range(bays + 1):
        k.bar(side, u0 + i * w / bays, out + 0.04, z0, 0.08, 0.14, z1 - z0, frame)
    for z in (z0, z0 + transom, z1 - 0.1):
        if z < z1:
            k.bar(side, mid, out + 0.03, z, w, 0.12, 0.08, frame)


def doors(k, side, u, out, z0, h=2.7, w=2.4, frame="CA_Paint"):
    """Double door in front of a glazed room: heavier frame, long handles, a stone threshold."""
    if k.far:
        k.pane(side, u, out + 0.08, z0, w, h, "CA_WindowLit")
        return
    for e in (-w / 2, 0, w / 2):
        k.bar(side, u + e, out + 0.1, z0, 0.14 if e else 0.08, 0.22, h, frame)
    k.bar(side, u, out + 0.1, z0 + h, w + 0.14, 0.22, 0.16, frame)
    for e in (-0.17, 0.17):
        k.bar(side, u + e, out + 0.2, z0 + 0.7, 0.05, 0.06, 1.1, "CA_Metal")
    k.bar(side, u, out + 0.3, 0, w + 0.8, 0.7, z0 + 0.02, "CA_Stone")


def canopy(k, side, u, out, z, w, reach, mat="CA_Paint"):
    k.bar(side, u, out + reach, z, w, reach + 0.3, 0.18, mat, bevel=0.02)
    k.bar(side, u, out + reach - 0.12, z - 0.03, w - 0.4, reach - 0.1, 0.03, "CA_AccentWarm")


def sign(k, side, u, out, z, text, height, mat="CA_Signage", depth=0.08):
    """Raised letters, centred on z. From afar only the big ones are there, as flat plates."""
    if not k.far or height >= 0.9:
        k.text("Sign", text, k.at(side, u, out + depth / 2, z), height, mat, rot_z=side * math.pi / 2,
               depth=0 if k.far else depth, resolution=1 if k.far else 4 if height > 0.7 else 3)


def parapet(k, z, h, t, mat, floor="CA_Concrete", cap="CA_Metal"):
    k.box("Deck", (k.ox, k.oy, z), (k.w - 2 * t, k.d - 2 * t, 0.12), floor)
    for side in range(4):
        w = k.span(side) - (0 if side % 2 == 0 else 2 * t)
        k.bar(side, 0, k.half(side), z, w, t, h, mat)
        if not k.far:
            k.bar(side, 0, k.half(side) + 0.03, z + h, w + (0.06 if side % 2 == 0 else 0), t + 0.06, 0.06, cap)


def railing(k, side, u0, u1, out, z):
    if k.far:
        return
    w, mid = u1 - u0, (u0 + u1) / 2
    k.pane(side, mid, out, z + 0.08, w, 0.88, "CA_Glass")
    k.bar(side, mid, out + 0.03, z + 0.98, w, 0.07, 0.06, "CA_Metal")
    posts = max(1, round(w / 2.2))
    for i in range(posts + 1):
        k.bar(side, u0 + i * w / posts, out + 0.02, z, 0.05, 0.05, 1.0, "CA_Metal")


def greens(k, x0, x1, y0, y1, z, height=0.8, box=0.45, mat="CA_Stone"):
    """Planter bed with shrubs, in building coordinates."""
    w, d, x, y = x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2
    k.box("Planter", (x, y, z), (w, d, box), mat)
    if k.far:
        k.box("Shrubs", (x, y, z + box), (w - 0.1, d - 0.1, height * 0.6), "CA_Leaves", taper=(0.9, 0.7))
        return
    long, across = max(w, d), min(w, d)
    n = max(1, round(long / 1.5))
    for i in range(n):
        t = (i + 0.5) / n - 0.5
        size = (long / n * 0.62, across * 0.52, height * k.rng.uniform(0.5, 0.75))
        c = (x + t * w, y, z + box + size[2] * 0.4) if w >= d else (x, y + t * d, z + box + size[2] * 0.4)
        foliage(k, c, size if w >= d else (size[1], size[0], size[2]), k.rng, 1, 8, 2 if i % 2 else 1)


def small_tree(k, x, y, z, h):
    r = h * 0.3
    k.tube("Trunk", (x, y, z), (x, y, z + h * 0.55), 0.07, "CA_Bark", r1=0.04, sides=6, caps=False)
    if k.far:
        k.box("Crown", (x, y, z + h * 0.45), (r * 1.7, r * 1.7, h * 0.5), "CA_Leaves", taper=(0.6, 0.6))
    else:
        foliage(k, (x, y, z + h * 0.72), (r, r, h * 0.28), k.rng, 3, 8, 1)


def books(k, side, u0, u1, out, z, rows, pitch=0.5, depth=0.3):
    """Shelves filled with blocks of books."""
    if k.far:
        return
    w, mid = u1 - u0, (u0 + u1) / 2
    for u in (u0, u1):
        k.bar(side, u, out, z, 0.07, depth, rows * pitch + 0.07, "CA_Wood")
    for r in range(rows + 1):
        k.bar(side, mid, out, z + r * pitch, w, depth, 0.05, "CA_Wood")
    for r in range(rows):
        u = u0 + 0.08
        while u < u1 - 0.3:
            b = min(k.rng.uniform(0.18, 0.55), u1 - 0.06 - u)
            k.pane(side, u + b / 2, out - 0.05 - k.rng.random() * 0.06, z + r * pitch + 0.05, b - 0.02, pitch * k.rng.uniform(0.55, 0.82), k.rng.choice(BOOKS))
            u += b


def chiller(k, x, y, z, w=2.4, d=1.6, h=1.2):
    k.box("Chiller", (x, y, z), (w, d, h), "CA_Metal")
    if k.far:
        return
    for s in (-1, 1):
        k.tube("Fan", (x + s * w / 4, y, z + h), (x + s * w / 4, y, z + h + 0.08), min(w / 4, d / 2) * 0.8, "CA_Paint", sides=10)
        for i in range(int((h - 0.3) / 0.22)):
            k.box("Louvre", (x, y + s * (d / 2 + 0.02), z + 0.2 + i * 0.22), (w - 0.3, 0.04, 0.1), "CA_Paint")


def slope(k, pts, mat):
    """Flat polygon with a thickness-less back, for roofs seen from outside only."""
    return k.mesh("Slope", pts, [tuple(range(len(pts)))], mat)


def rod(k, a, b, w, d, mat):
    """Straight beam of rectangular section between two points."""
    a, b = Vector(a), Vector(b)
    axis = b - a
    turn = axis.to_track_quat("Z", "Y").to_matrix().to_4x4()
    verts = [(sx * w / 2, sy * d / 2, z) for z in (0, axis.length) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return k.mesh("Rod", verts, faces, mat, matrix=Matrix.Translation(a) @ turn)
