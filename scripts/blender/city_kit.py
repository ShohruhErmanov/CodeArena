"""Shared architecture and street furniture: two GLBs of reusable pieces.

    blender --background --factory-startup --python city_kit.py -- <out.glb> <out.blend> buildings|props

Buildings: four styles, each a Base (4.2 m, with entrance), a Storey (3.6 m) and a Roof (1 m parapet),
drawn on a 9 x 9 m footprint. The app stacks and scales them onto the existing city blocks, so walls
stay inside the footprint; only canopies and balconies above 2.6 m reach out, by at most 0.9 m.
Every piece stands on its own origin; fronts face -Y (three.js +Z).
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import ca_lib as ca  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Vector, noise  # noqa: E402

HALF, BASE_H, STOREY_H, ROOF_H = 4.5, 4.2, 3.6, 1.0
BAY = 2.7


class Piece(ca.Kit):
    def on(self, side, u, out, z, w, d, h, mat, bevel=0.0):
        """Box on facade `side` (0 front, then counter-clockwise): u along the wall, `out` its middle from the centre."""
        a = side * math.pi / 2
        c, s = math.cos(a), math.sin(a)
        return self.box("Part", (c * u + s * out, s * u - c * out, z), (w, d, h), mat, bevel=bevel, rot_z=a, segments=1)

    def pane(self, side, u, out, z, w, h, mat):
        """Single quad facing outward: glass needs no thickness."""
        a = side * math.pi / 2
        c, s = math.cos(a), math.sin(a)
        pts = [(u - w / 2, z), (u + w / 2, z), (u + w / 2, z + h), (u - w / 2, z + h)]
        return self.mesh("Pane", [(c * p + s * out, s * p - c * out, q) for p, q in pts], [(0, 1, 2, 3)], mat)


def lit(rng, chance=0.3):
    return "CA_WindowLit" if rng.random() < chance else "CA_GlassOpaque"


def entrance(k, width, head, glow=3.98, frame="CA_Paint"):
    """Glazed doors with a warm lobby behind them, a step and a canopy. Same everywhere, so it reads as 'door'."""
    k.pane(0, 0, glow, 0.1, width, head - 0.1, "CA_WindowLit")
    for x in (-width / 2, -0.95, 0, 0.95, width / 2):
        k.on(0, x, 4.06, 0, 0.09, 0.14, head, frame)
    k.on(0, 0, 4.06, 2.35, width, 0.14, 0.09, frame)
    for x in (-0.14, 0.14):
        k.on(0, x, 4.17, 0.9, 0.035, 0.05, 0.75, "CA_Metal")
    k.on(0, 0, 4.2, 0, width + 0.3, 0.6, 0.06, "CA_Stone")
    k.on(0, 0, 4.72, head + 0.02, width + 1.1, 1.3, 0.16, "CA_Paint", bevel=0.02)
    k.on(0, 0, 4.72, head, width + 0.7, 1.0, 0.03, "CA_AccentWarm")


# ------------------------------------------------------------------ A: pale stone grid
def a_base(k, rng):
    k.box("Core", (0, 0, 0), (8.0, 8.0, BASE_H), "CA_Concrete")
    for side in range(4):
        for x in (-4.1, 4.1) if side == 0 else (-4.1, -1.4, 1.4, 4.1):
            k.on(side, x, 4.2, 0, 0.8 if abs(x) > 2 else 0.5, 0.6, 3.6, "CA_Stone", bevel=0.02)
        k.on(side, 0, 4.2, 3.6, 9.0, 0.6, 0.6, "CA_Stone", bevel=0.02)
        for u in (-2.7, 0, 2.7):
            if side == 0 and u == 0:
                continue
            k.pane(side, u, 4.02, 0.5, 2.6, 3.1, lit(rng, 0.6 if side == 0 else 0.35))
            k.on(side, u, 4.14, 0, 2.7, 0.3, 0.5, "CA_Stone")
            k.on(side, u, 4.08, 2.5, 2.6, 0.1, 0.08, "CA_Paint")
    entrance(k, 2.7, 3.0, 4.02)
    k.pane(0, 0, 4.02, 3.1, 2.7, 0.5, "CA_GlassOpaque")


def a_storey(k, rng):
    k.box("Core", (0, 0, 0), (8.2, 8.2, STOREY_H), "CA_Concrete")
    for side in range(4):
        k.on(side, 0, 4.28, 0, 9.0, 0.44, 0.75, "CA_Facade")
        for x in (-4.2, -1.4, 1.4, 4.2):
            k.on(side, x, 4.25, 0.75, 0.6 if abs(x) > 2 else 0.55, 0.5, STOREY_H - 0.75, "CA_Facade")
        for u in (-2.8, 0, 2.8):
            k.pane(side, u, 4.12, 0.75, 2.3, STOREY_H - 0.75, lit(rng))
            k.on(side, u + (0.45 if u else 0), 4.15, 0.75, 0.07, 0.1, STOREY_H - 0.75, "CA_Paint")
            k.on(side, u, 4.42, 0.75, 2.2, 0.16, 0.06, "CA_Metal")


def a_roof(k, rng):
    parapet(k, "CA_Facade", 0.4)
    plant_room(k, -1.6, 1.4, 3.2, 2.6, 1.5)
    for x, y in ((1.8, -1.9), (2.9, -1.9), (1.8, 1.8)):
        fan(k, x, y)


# ------------------------------------------------------------------ B: timber and balconies
def b_base(k, rng):
    k.box("Core", (0, 0, 0), (8.2, 8.2, BASE_H), "CA_Concrete")
    for side in range(4):
        k.on(side, 0, 4.3, 3.7, 9.0, 0.4, 0.5, "CA_Concrete", bevel=0.02)
        for x in (-4.15, 4.15):
            k.on(side, x, 4.3, 0, 0.7, 0.4, 3.7, "CA_Concrete")
        for u in (-2.65, 2.65):
            k.pane(side, u, 4.12, 0.2, 2.1, 3.3, lit(rng, 0.6 if side == 0 else 0.3))
            k.on(side, u, 4.17, 0.2, 0.08, 0.12, 3.3, "CA_Paint")
            for e in (-1.15, 1.15):
                k.on(side, u + e, 4.2, 0, 0.2, 0.2, 3.7, "CA_Wood")
        if side:
            for i in range(7):
                k.on(side, -1.2 + i * 0.4, 4.17, 0, 0.2, 0.14, 3.7, "CA_Wood")
    entrance(k, 2.7, 3.0, 4.115)
    k.on(0, 0, 4.14, 3.1, 2.8, 0.12, 0.6, "CA_Wood")


def b_storey(k, rng):
    k.box("Core", (0, 0, 0), (8.5, 8.5, STOREY_H), "CA_Facade")
    for side in range(4):
        k.on(side, 0, 4.36, 0, 9.0, 0.28, 0.32, "CA_Concrete")
        for u in (-2.6, 1.5):
            k.pane(side, u, 4.262, 0.5, 2.1, 2.7, lit(rng, 0.34))
            for e in (-1.08, 0, 1.08):
                k.on(side, u + e, 4.3, 0.5, 0.08, 0.12, 2.7, "CA_Paint")
            for z in (0.44, 3.2):
                k.on(side, u, 4.3, z, 2.24, 0.16, 0.08, "CA_Paint")
        for i in range(6):  # timber screen between the windows
            k.on(side, -1.3 + i * 0.27, 4.32, 0.36, 0.12, 0.16, 3.2, "CA_Wood")
        k.on(side, 3.5, 4.31, 0.32, 1.6, 0.14, 3.28, "CA_Wood")
        if side % 2 == 0:  # balcony
            k.on(side, 1.5, 4.8, 0.14, 2.9, 1.1, 0.18, "CA_Concrete")
            k.on(side, 1.5, 5.31, 1.28, 2.9, 0.05, 0.06, "CA_Metal")
            k.on(side, 1.5, 5.31, 0.36, 2.84, 0.03, 0.9, "CA_GlassOpaque")
            for e in (-1.43, 1.43):
                k.on(side, 1.5 + e, 4.86, 1.28, 0.05, 0.9, 0.06, "CA_Metal")
                k.on(side, 1.5 + e, 5.31, 0.32, 0.05, 0.05, 1.0, "CA_Metal")


def b_roof(k, rng):
    parapet(k, "CA_Concrete", 0.3, floor="CA_Wood")
    for x, y, w, d in ((-2.7, 2.6, 2.4, 2.2), (2.6, 2.6, 2.2, 2.2), (-3.3, -2.4, 1.0, 2.8)):
        k.box("Bed", (x, y, 0.3), (w, d, 0.5), "CA_Concrete", bevel=0.02)
        k.box("Soil", (x, y, 0.8), (w - 0.2, d - 0.2, 0.03), "CA_LeafTip")
        foliage(k, (x, y, 1.0), (w * 0.38, d * 0.38, 0.5), rng, 1, 14)
    for x in (-0.4, 2.9):  # pergola
        for y in (-3.0, -0.4):
            k.box("Post", (x, y, 0.3), (0.12, 0.12, 2.3), "CA_Paint")
        k.box("Beam", (x, -1.7, 2.6), (0.12, 3.2, 0.16), "CA_Paint")
    for i in range(8):
        k.box("Slat", (1.25, -3.1 + i * 0.4, 2.76), (3.9, 0.1, 0.1), "CA_Wood")


# ------------------------------------------------------------------ C: curtain wall office
def c_base(k, rng):
    k.box("Core", (0, 0, 0), (7.4, 7.4, BASE_H), "CA_Concrete")
    for side in range(4):
        for u in (-2.5, 0, 2.5):
            if side == 0 and u == 0:
                continue
            k.pane(side, u, 3.72, 0.06, 2.4, 3.6, lit(rng, 0.7 if side == 0 else 0.4))
            for e in (-1.25, 1.25):
                k.on(side, u + e, 3.76, 0, 0.1, 0.14, 3.7, "CA_Paint")
        for x in (-4.2, -1.4, 1.4) if side else (-4.2, -1.75, 1.75):
            k.on(side, x, 4.2, 0, 0.4, 0.4, 3.6, "CA_Metal")
        k.on(side, 0, 4.1, 3.6, 9.0, 0.8, 0.6, "CA_Facade", bevel=0.03)
        k.on(side, 0, 4.3, 3.56, 8.2, 0.06, 0.04, "CA_AccentWarm")
    entrance(k, 2.5, 2.9)
    k.pane(0, 0, 3.9, 3.0, 2.5, 0.6, "CA_GlassOpaque")


def c_storey(k, rng):
    k.box("Core", (0, 0, 0), (8.5, 8.5, STOREY_H), "CA_Concrete")  # closes the shadow behind the glass
    for side in range(4):
        for i in range(6):
            u = -3.675 + i * 1.47
            k.pane(side, u, 4.36, 0.3, 1.47, STOREY_H - 0.3, lit(rng, 0.26))
            k.on(side, u - 0.735, 4.42, 0.3, 0.07, 0.16, STOREY_H - 0.3, "CA_Paint")
        k.on(side, 0, 4.38, 0, 8.96 if side % 2 == 0 else 8.5, 0.24, 0.3, "CA_Facade")
        k.on(side, 0, 4.4, 1.1, 8.8, 0.05, 0.05, "CA_Paint")
        k.on(side, 4.41, 4.41, 0.3, 0.16, 0.16, STOREY_H - 0.3, "CA_Paint")


def c_roof(k, rng):
    parapet(k, "CA_Facade", 0.24)
    for i in range(3):  # solar rows, tilted south
        for x in (-2.4, 0.2):
            panel = k.box("Solar", (x, -2.6 + i * 1.5, 0.75), (2.3, 1.2, 0.05), "CA_GlassOpaque")
            panel.matrix_world = Matrix.Translation((x, -2.6 + i * 1.5, 0.75)) @ Matrix.Rotation(math.radians(24), 4, "X")
            k.box("Rack", (x, -2.35 + i * 1.5, 0.3), (2.0, 0.06, 0.55), "CA_Metal")
    plant_room(k, 2.6, 2.2, 2.2, 2.6, 1.7)
    k.tube("Mast", (3.2, 2.6, 2.0), (3.2, 2.6, 5.6), 0.05, "CA_Metal", sides=6)
    k.box("Beacon", (3.2, 2.6, 5.6), (0.12, 0.12, 0.14), "CA_AccentWarm")


# ------------------------------------------------------------------ D: concrete workshop, strip windows
def d_base(k, rng):
    k.box("Core", (0, 0, 0), (8.3, 8.3, BASE_H), "CA_Concrete")
    for side in range(4):
        k.on(side, 0, 4.32, 0, 9.0 if side % 2 == 0 else 8.3, 0.36, 0.9 if side else 0.001, "CA_Concrete")
        k.on(side, 0, 4.32, 3.3, 9.0, 0.36, 0.9, "CA_Concrete", bevel=0.02)
        for x in (-4.2, 4.2):
            k.on(side, x, 4.32, 0, 0.6, 0.36, 3.3, "CA_Concrete")
        if side:
            k.pane(side, 0, 4.17, 0.9, 7.8, 2.4, lit(rng, 0.4))
            for i in range(5):
                k.on(side, -2.6 + i * 1.3, 4.2, 0.9, 0.08, 0.12, 2.4, "CA_Paint")
    for u in (-2.75, 2.75):  # shopfronts either side of the door
        k.pane(0, u, 4.17, 0.4, 2.3, 2.9, "CA_WindowLit")
        k.on(0, u, 4.24, 0, 2.5, 0.3, 0.4, "CA_Wood")
        for e in (-1.2, 0, 1.2):
            k.on(0, u + e, 4.21, 0.4, 0.09, 0.12, 2.9, "CA_Paint")
        k.on(0, u, 4.75, 2.95, 2.6, 0.9, 0.08, "CA_Wood")
    for x in (-1.5, 1.5):
        k.on(0, x, 4.3, 0, 0.34, 0.3, 3.3, "CA_Concrete")
    entrance(k, 2.6, 2.9, 4.165)


def d_storey(k, rng):
    k.box("Core", (0, 0, 0), (8.6, 8.6, STOREY_H), "CA_Concrete")
    for side in range(4):
        k.on(side, 0, 4.38, 0, 9.0 if side % 2 == 0 else 8.5, 0.24, 1.2, "CA_Concrete")
        for i in range(3):
            k.pane(side, -2.7 + i * 2.7, 4.31, 1.2, 2.7, 1.9, lit(rng, 0.36))
        for i in range(7):  # vertical fins
            k.on(side, -4.05 + i * 1.35, 4.4, 1.2, 0.1, 0.18, 1.9, "CA_Wood" if i % 2 else "CA_Paint")
        k.on(side, 0, 4.38, 3.1, 9.0 if side % 2 == 0 else 8.5, 0.24, 0.5, "CA_Facade")


def d_roof(k, rng):
    parapet(k, "CA_Concrete", 0.36)
    for i in range(3):  # north-light sheds
        y = -2.7 + i * 2.1
        k.mesh("Shed", [(-3.4, y, 0.3), (1.2, y, 0.3), (1.2, y + 1.8, 0.3), (-3.4, y + 1.8, 0.3), (-3.4, y + 1.7, 1.7), (1.2, y + 1.7, 1.7)],
               [(0, 1, 5, 4), (0, 4, 3), (1, 2, 5)], "CA_Metal")
        k.mesh("Shed glass", [(-3.4, y + 1.8, 0.3), (1.2, y + 1.8, 0.3), (1.2, y + 1.7, 1.7), (-3.4, y + 1.7, 1.7)], [(1, 0, 3, 2)], "CA_WindowLit")
    for y in (-2.2, 0.0, 2.2):
        fan(k, 2.7, y)


# ------------------------------------------------------------------ distant versions
WALL = {"A": "CA_Facade", "B": "CA_Facade", "C": "CA_Facade", "D": "CA_Concrete"}
WINDOWS = {  # (u, width) per side, sill and height of a storey
    "A": (((-2.8, 2.3), (0, 2.3), (2.8, 2.3)), 0.75, 2.85), "B": (((-2.6, 2.1), (1.5, 2.1)), 0.5, 2.7),
    "C": (((-2.9, 2.9), (0, 2.9), (2.9, 2.9)), 0.3, 3.3), "D": (((-2.7, 2.6), (0, 2.6), (2.7, 2.6)), 1.2, 1.9)}


def shell(k, h, mat, top=False):
    """Four walls on the footprint, without the hidden faces between storeys."""
    s = HALF
    verts = [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0), (-s, -s, h), (s, -s, h), (s, s, h), (-s, s, h)]
    k.mesh("Shell", verts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)] + ([(4, 5, 6, 7)] if top else []), mat)


def far(style, part):
    def make(k, rng):
        if part == "Roof":
            shell(k, 0.95, WALL[style], top=True)
            k.box("Plant room", (-1.2, 1.4, 0.9), (3, 2.4, 1.0), WALL[style])
            return
        columns, sill, height = WINDOWS[style]
        shell(k, STOREY_H if part == "Storey" else BASE_H, WALL[style] if part == "Storey" else "CA_Concrete")
        for side in range(4):
            for u, w in columns:
                if part == "Storey":
                    k.pane(side, u, HALF + 0.02, sill, w, height, lit(rng, 0.28))
                else:
                    k.pane(side, u, HALF + 0.02, 0.4, w, 3.0, lit(rng, 0.7 if side == 0 else 0.35))
            if style == "B":
                k.pane(side, 3.5, HALF + 0.02, 0.3, 1.6, 3.3, "CA_Wood")
    return make


# ------------------------------------------------------------------ roof parts and planting
def parapet(k, mat, t, floor="CA_Concrete"):
    k.box("Deck", (0, 0, 0), (8.7, 8.7, 0.3), floor)
    for side in range(4):
        k.on(side, 0, HALF - t / 2, 0, 9.0 if side % 2 == 0 else 9.0 - 2 * t, t, ROOF_H - 0.06, mat)
        k.on(side, 0, HALF - t / 2, ROOF_H - 0.06, 9.0 if side % 2 == 0 else 9.0 - 2 * t, t + 0.06, 0.06, "CA_Metal")


def plant_room(k, x, y, w, d, h):
    k.box("Plant room", (x, y, 0.3), (w, d, h), "CA_Facade", bevel=0.03)
    k.box("Plant cap", (x, y, 0.3 + h), (w + 0.16, d + 0.16, 0.08), "CA_Paint")
    for i in range(5):
        k.box("Louvre", (x, y - d / 2 - 0.03, 0.6 + i * 0.2), (w - 0.5, 0.05, 0.1), "CA_Paint")


def fan(k, x, y):
    k.box("Unit", (x, y, 0.3), (0.9, 0.9, 0.75), "CA_Metal", bevel=0.03)
    k.tube("Fan", (x, y, 1.05), (x, y, 1.13), 0.33, "CA_Paint", sides=10)


def foliage(k, centre, size, rng, clumps, leaves, subdivisions=2):
    """Noise-shaped clumps with loose leaves on the surface that catch the light."""
    c, s = Vector(centre), Vector(size)
    for n in range(clumps):
        if clumps == 1:
            off, scale = Vector((0, 0, 0)), 1.0
        else:
            a = n * 2.4 + rng.random() * 0.5
            r = 0 if n == 0 else 0.5
            off = Vector((math.cos(a) * r * s.x, math.sin(a) * r * s.y, (0.42 if n == 0 else rng.uniform(-0.32, 0.22)) * s.z))
            scale = 0.72 if n == 0 else rng.uniform(0.54, 0.66)
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=1)
        for v in bm.verts:
            v.co *= 1 + 0.3 * noise.noise(v.co * 2.3 + Vector((n * 7.1, rng.random() * 0.1, centre[0])))
            v.co.z *= 0.86 if v.co.z < 0 else 1
        verts = [c + off + Vector((v.co.x * s.x, v.co.y * s.y, v.co.z * s.z)) * scale for v in bm.verts]
        faces = [tuple(v.index for v in f.verts) for f in bm.faces]
        k.mesh("Crown", verts, faces, "CA_Leaves" if n % 3 else "CA_LeafTip", smooth=True)
        if leaves:  # same colour as their clump: they break up the outline without speckling it
            lv, lf = [], []
            for _ in range(leaves):
                f = bm.faces[rng.randrange(len(bm.faces))] if bm.faces.ensure_lookup_table() is None else None
                p = f.calc_center_median()
                nrm = p.normalized()
                p = c + off + Vector((p.x * s.x, p.y * s.y, p.z * s.z)) * scale * rng.uniform(1.0, 1.12)
                t = nrm.cross(Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)))).normalized()
                b = (nrm.cross(t) * 0.6 + nrm * rng.uniform(0.1, 0.7)).normalized()
                size_l = rng.uniform(0.08, 0.15) * (1 if s.x > 0.8 else 0.6)
                i = len(lv)
                lv += [p - b * size_l, p + t * size_l * 0.55, p + b * size_l, p - t * size_l * 0.55]
                lf.append((i, i + 1, i + 2, i + 3))
            k.mesh("Leaves", lv, lf, "CA_Leaves" if n % 3 else "CA_LeafTip", smooth=True)
        bm.free()


# ------------------------------------------------------------------ street furniture
def tree(k, rng, height, spread, clumps, leaves, subdivisions=2, sides=8):
    trunk = height * 0.45
    k.tube("Trunk", (0, 0, 0), (0.05, 0.02, trunk), 0.15, "CA_Bark", r1=0.09, sides=sides, caps=False)
    for i in range(3):
        a = i * 2.1 + 0.4
        k.tube("Branch", (0.05, 0.02, trunk - 0.25), (math.cos(a) * spread * 0.5, math.sin(a) * spread * 0.5, trunk + height * 0.2), 0.065, "CA_Bark", r1=0.03, sides=max(4, sides - 3), caps=False)
    foliage(k, (0, 0, height * 0.7), (spread, spread, height * 0.31), rng, clumps, leaves, subdivisions)


def grate(k):
    for a, b, w, d in ((0, -0.62, 1.4, 0.16), (0, 0.62, 1.4, 0.16), (-0.62, 0, 0.16, 1.08), (0.62, 0, 0.16, 1.08)):
        k.box("Grate frame", (a, b, 0), (w, d, 0.025), "CA_Paint")
    k.box("Soil", (0, 0, 0), (1.1, 1.1, 0.012), "CA_Bark")


def street_tree(k, rng):
    grate(k)
    tree(k, rng, 5.6, 1.75, 5, 45, sides=7)


def plaza_tree(k, rng):
    """Multi-stem tree in a round seat planter: the larger plaza tree."""
    k.lathe("Planter", [(0, 0.0), (1.22, 0.0), (1.3, 0.04), (1.3, 0.42), (1.26, 0.46), (1.0, 0.46), (0.98, 0.36), (0, 0.36)], "CA_Stone", sides=24, smooth=False)
    k.lathe("Seat", [(1.02, 0.46), (1.36, 0.46), (1.36, 0.53), (1.02, 0.53)], "CA_Wood", sides=24, smooth=False)
    k.lathe("Seat light", [(1.305, 0.36), (1.315, 0.36), (1.315, 0.4), (1.305, 0.4)], "CA_AccentWarm", sides=24)
    k.lathe("Soil", [(0, 0.4), (0.99, 0.4)][::-1], "CA_Leaves", sides=20)
    for part, n in (((0.45, 0.3, 0.5), 1), ((-0.5, 0.2, 0.5), 1), ((0.05, -0.55, 0.5), 1)):
        foliage(k, part, (0.34, 0.34, 0.28), rng, n, 12, 1)
    start = len(k.parts)
    tree(k, rng, 6.0, 2.1, 6, 60)
    for part in k.parts[start:]:
        part.matrix_world = Matrix.Translation((0, 0, 0.35)) @ part.matrix_world


def tree_lite(k, rng):
    """Few-triangle tree for the Low tier."""
    tree(k, rng, 5.6, 1.75, 3, 0, 2, 5)


def plaza_tree_lite(k, rng):
    k.lathe("Planter", [(1.3, 0.0), (1.3, 0.46), (0, 0.46)], "CA_Stone", sides=10, smooth=False)
    start = len(k.parts)
    tree(k, rng, 6.0, 2.1, 4, 0, 2, 5)
    for part in k.parts[start:]:
        part.matrix_world = Matrix.Translation((0, 0, 0.35)) @ part.matrix_world


def bush(k, rng):
    foliage(k, (0, 0, 0.26), (0.8, 0.65, 0.46), rng, 3, 40, 2)


def grass(k, rng):
    """Loose tuft, 0.9 m across."""
    verts, faces = [], []
    for _ in range(26):
        a, r = rng.random() * math.tau, 0.45 * math.sqrt(rng.random())
        p = Vector((math.cos(a) * r, math.sin(a) * r, 0))
        yaw, h, w = rng.random() * math.tau, rng.uniform(0.16, 0.34), 0.016
        side = Vector((math.cos(yaw), math.sin(yaw), 0)) * w
        lean = Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1), 0))
        i = len(verts)
        verts += [p - side, p + side, p + lean + Vector((0, 0, h))]
        faces.append((i, i + 1, i + 2))
    k.mesh("Blades", verts, faces, "CA_Blades", smooth=True)


def street_light(k, rng):
    """Arm reaches toward -Y, over the road."""
    k.tube("Base", (0, 0, 0), (0, 0, 0.5), 0.12, "CA_Paint", r1=0.1, sides=8)
    k.tube("Pole", (0, 0, 0.5), (0, 0, 5.75), 0.065, "CA_Paint", r1=0.05, sides=6)
    k.box("Arm", (0, -0.75, 5.7), (0.09, 1.7, 0.07), "CA_Paint")
    k.box("Head", (0, -1.2, 5.6), (0.26, 0.95, 0.1), "CA_Paint")
    k.box("Lamp", (0, -1.2, 5.575), (0.2, 0.82, 0.03), "CA_AccentWarm")


def plaza_lamp(k, rng):
    k.tube("Base", (0, 0, 0), (0, 0, 0.12), 0.16, "CA_Paint", sides=12)
    k.box("Post", (0, 0, 0.12), (0.13, 0.13, 3.3), "CA_Paint")
    for x, y, w, d in ((0, -0.07, 0.05, 0.014), (0, 0.07, 0.05, 0.014)):
        k.box("Line", (x, y, 1.9), (w, d, 1.3), "CA_AccentWarm")
    k.box("Cap", (0, 0, 3.42), (0.4, 0.4, 0.06), "CA_Paint")
    k.box("Glow", (0, 0, 3.4), (0.3, 0.3, 0.025), "CA_AccentWarm")


def traffic_light(k, rng):
    """Night mode: only the amber lens glows. Faces -Y."""
    k.tube("Pole", (0, 0, 0), (0, 0, 3.5), 0.065, "CA_Paint", sides=8)
    k.box("Housing", (0, -0.14, 2.45), (0.34, 0.2, 1.0), "CA_Paint", bevel=0.03)
    for i, mat in enumerate(("CA_Bark", "CA_AccentWarm", "CA_Bark")):
        z = 2.63 + i * 0.32
        k.tube("Lens", (0, -0.235, z), (0, -0.25, z), 0.105, mat, sides=12)
        k.box("Hood", (0, -0.31, z + 0.1), (0.26, 0.16, 0.02), "CA_Paint")
    k.box("Button", (0, -0.09, 1.05), (0.12, 0.08, 0.2), "CA_Paint")
    k.box("Button light", (0, -0.132, 1.13), (0.06, 0.01, 0.04), "CA_AccentWarm")


def bench(k, rng):
    """Sitter looks toward -Y."""
    for x in (-0.75, 0.75):
        k.box("Leg", (x, 0, 0), (0.09, 0.46, 0.4), "CA_Paint")
        k.box("Back post", (x, 0.21, 0.4), (0.07, 0.05, 0.45), "CA_Paint")
    for i in range(4):
        k.box("Seat slat", (0, -0.19 + i * 0.125, 0.4), (2.0, 0.1, 0.05), "CA_Wood")
    for i in range(2):
        k.box("Back slat", (0, 0.2, 0.58 + i * 0.15), (2.0, 0.04, 0.11), "CA_Wood")


def bin_(k, rng):
    k.box("Body", (0, 0, 0.05), (0.42, 0.42, 0.8), "CA_Paint", bevel=0.03)
    k.box("Slot", (0, -0.212, 0.66), (0.28, 0.01, 0.11), "CA_Paint")
    k.box("Lid", (0, 0, 0.85), (0.46, 0.46, 0.05), "CA_Wood")
    k.box("Panel", (0, -0.213, 0.2), (0.26, 0.01, 0.34), "CA_Wood")


def planter(k, rng):
    k.box("Box", (0, 0, 0), (2.4, 0.8, 0.5), "CA_Stone", bevel=0.04)
    k.box("Soil", (0, 0, 0.5), (2.2, 0.6, 0.02), "CA_Leaves")
    for x in (-0.75, 0, 0.75):
        foliage(k, (x, 0, 0.68), (0.42, 0.34, 0.34), rng, 1, 10, 2)


def bollard(k, rng):
    k.tube("Post", (0, 0, 0), (0, 0, 0.8), 0.075, "CA_Paint", sides=10)
    k.tube("Light", (0, 0, 0.8), (0, 0, 0.85), 0.07, "CA_AccentWarm", sides=10, caps=False)
    k.tube("Cap", (0, 0, 0.85), (0, 0, 0.89), 0.075, "CA_Paint", sides=10)


def pad(k, rng):
    """Paved plot under a building, drawn one size larger than the footprint."""
    k.mesh("Pad", [(-5.5, -5.5, 0), (5.5, -5.5, 0), (5.5, 5.5, 0), (-5.5, 5.5, 0)], [(0, 1, 2, 3)], "CA_Paving")


BUILDINGS = {f"{part}_{style.upper()}": globals()[f"{style}_{part.lower()}"] for style in "abcd" for part in ("Base", "Storey", "Roof")}
BUILDINGS |= {f"Storey2_{style.upper()}": globals()[f"{style}_storey"] for style in "abcd"}  # other windows lit
BUILDINGS["Pad"] = pad
BUILDINGS |= {f"Far_{part}_{style}": far(style, part) for style in "ABCD" for part in ("Base", "Storey", "Roof")}
PROPS = {
    "Street_Tree": street_tree, "Plaza_Tree": plaza_tree, "Tree_Lite": tree_lite, "Plaza_Tree_Lite": plaza_tree_lite, "Bush": bush, "Grass": grass,
    "Street_Light": street_light, "Plaza_Lamp": plaza_lamp, "Traffic_Light": traffic_light,
    "Bench": bench, "Bin": bin_, "Planter": planter, "Bollard": bollard,
}


def build(which):
    ca.new_scene("CodeArena | City kit " + which)
    kits = []
    for i, (name, make) in enumerate((BUILDINGS if which == "buildings" else PROPS).items()):
        kit = Piece(name)
        make(kit, random.Random(i * 31 + 7))
        kits.append(kit)
    return kits


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(argv) != 3 or argv[2] not in ("buildings", "props"):
        raise SystemExit("usage: blender --background --python city_kit.py -- <out.glb> <out.blend> buildings|props")
    built = build(argv[2])
    ca.save_blend(argv[1])
    ca.export_glb([k.batch() for k in built], argv[0])
