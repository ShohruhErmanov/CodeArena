"""Central Plaza and the street network: one static GLB in world coordinates.

    blender --background --factory-startup --python city_streets.py -- <out.glb> [<out.blend>]

Positions come from src/features/world/config/city-streets.layout.json, the file the app uses for
the drawn ground height, props and colliders. tests/assets/city-assets.test.ts checks that both agree.
Nodes: City_Ground (all flat paving: roads, pavements, markings, the plaza deck, the Tech District plate)
and City_Details (pools, tower entrance, district totems), the only part that casts shadows.
"""
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import ca_lib as ca  # noqa: E402

L = json.loads((ca.REPO / "src/features/world/config/city-streets.layout.json").read_text(encoding="utf8"))
ROAD, WALK, DECK = (L["heights"][k] for k in ("road", "walk", "deck"))
R_DECK, R_APRON = L["plaza"]["radius"], L["plaza"]["walkOuter"]
R_ROAD, R_WALK = L["ring"]["roadOuter"], L["ring"]["walkOuter"]
A_ROAD, A_WALK, A_END = (L["avenue"][k] for k in ("road", "walk", "end"))
S_ROAD, S_WALK = L["street"]["road"], L["street"]["walk"]
SQ = L["square"]
GRID_START = 36.0  # avenues are cut from the ring up to here, then a rectilinear grid takes over
MARK = ROAD + 0.018
KERB = 0.16


class Sheet:
    """Flat and upright faces of one material, in three.js axes; becomes one part."""

    def __init__(self, kit, name, mat):
        self.kit, self.name, self.mat, self.v, self.f = kit, name, mat, [], []

    def poly(self, points, y):
        """Horizontal polygon facing up."""
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
        pts = points if area < 0 else points[::-1]  # Blender y is -z, which flips the winding
        start = len(self.v)
        self.v += [(x, -z, y) for x, z in pts]
        self.f.append(tuple(range(start, start + len(pts))))

    def rect(self, x0, x1, z0, z1, y):
        self.poly([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y)

    def wall(self, a, b, y0, y1, out):
        """Upright strip from a to b whose front looks along `out` (x, z)."""
        (ax, az), (bx, bz) = a, b
        nx, nz = (bz - az), -(bx - ax)
        if nx * out[0] + nz * out[1] > 0:
            (ax, az), (bx, bz) = b, a
        start = len(self.v)
        self.v += [(ax, -az, y0), (bx, -bz, y0), (bx, -bz, y1), (ax, -az, y1)]
        self.f.append((start, start + 1, start + 2, start + 3))

    def done(self):
        if self.f:
            self.kit.mesh(self.name, self.v, self.f, self.mat)


def arc(r, a0, a1, step=3.0):
    n = max(1, round(abs(a1 - a0) / step))
    return [(r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), r * math.sin(math.radians(a0 + (a1 - a0) * i / n)))
            for i in range(n + 1)]


def band(sheet, r0, r1, y, a0=0.0, a1=360.0, step=3.0):
    inner, outer = arc(r0, a0, a1, step), arc(r1, a0, a1, step)
    for i in range(len(inner) - 1):
        sheet.poly([inner[i], outer[i], outer[i + 1], inner[i + 1]], y)


def ring_wall(sheet, r, y0, y1, outward=True, a0=0.0, a1=360.0):
    pts = arc(r, a0, a1)
    for a, b in zip(pts, pts[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        sheet.wall(a, b, y0, y1, m if outward else (-m[0], -m[1]))


# ------------------------------------------------------------------ what lies where (mirrors streets.ts)
def rect_of(street, half):
    (ax, az), (bx, bz) = street["from"], street["to"]
    x0, x1, z0, z1 = min(ax, bx), max(ax, bx), min(az, bz), max(az, bz)
    # Ends that meet an avenue stop at its road edge; the others run on by the half-width, so corners close.
    def pad(value, sign):
        return value if abs(value) <= A_ROAD or abs(value) == 30 else value + sign * half
    if az == bz:
        return pad(x0, -1), pad(x1, 1), z0 - half, z0 + half
    return x0 - half, x0 + half, pad(z0, -1), pad(z1, 1)


ROADS = [rect_of(s, S_ROAD) for s in L["streets"]]
WALKS = [rect_of(s, S_WALK) for s in L["streets"]]


def inside(r, x, z):
    return r[0] < x < r[1] and r[2] < z < r[3]


def surface(x, z):
    """'road', 'walk' or None outside the ring."""
    across, along = min(abs(x), abs(z)), max(abs(x), abs(z))
    square = SQ["minX"] < x < SQ["maxX"] and SQ["minZ"] < z < SQ["maxZ"]
    if across < A_ROAD and along < A_END and not square:
        return "road"
    if any(inside(r, x, z) for r in ROADS):
        return "road"
    if square or (across < A_WALK and along < A_END) or any(inside(r, x, z) for r in WALKS):
        return "walk"
    return None


# ------------------------------------------------------------------ streets
def streets(kit):
    road, walk = Sheet(kit, "Roads", "CA_Asphalt"), Sheet(kit, "Pavements", "CA_Paving")
    kerb, paint = Sheet(kit, "Kerbs", "CA_Stone"), Sheet(kit, "Markings", "CA_Marking")
    glow = Sheet(kit, "Crossing lights", "CA_Signage")

    # Ring road: inner pavement, road, outer pavement with gaps for the avenues.
    band(road, R_APRON, R_ROAD, ROAD)
    open_road = math.degrees(math.asin(A_ROAD / R_ROAD))
    open_walk = math.degrees(math.asin(A_ROAD / R_WALK))
    for q in range(4):
        a0, a1 = q * 90, q * 90 + 90
        inner, outer = arc(R_ROAD, a0 + open_road, a1 - open_road), arc(R_WALK, a0 + open_walk, a1 - open_walk)
        for i in range(len(inner) - 1):
            walk.poly([inner[i], outer[i], outer[i + 1], inner[i + 1]], WALK)
        band(kerb, R_ROAD, R_ROAD + KERB, WALK + 0.012, a0 + open_road, a1 - open_road)
        ring_wall(kerb, R_ROAD, 0, WALK + 0.012, False, a0 + open_road, a1 - open_road)
        edge = math.degrees(math.asin(A_WALK / R_WALK))
        ring_wall(kerb, R_WALK, 0, WALK, True, a0 + edge, a1 - edge)

    # Avenue mouths between the ring and the grid.
    for q in range(4):
        c, s = round(math.cos(q * math.pi / 2)), round(math.sin(q * math.pi / 2))

        def turn(pts):
            return [(c * x - s * z, s * x + c * z) for x, z in pts]

        def on_arc(r, x0, x1, n=6):
            return [(x0 + (x1 - x0) * i / n, math.sqrt(r * r - (x0 + (x1 - x0) * i / n) ** 2)) for i in range(n + 1)]

        road.poly(turn(on_arc(R_ROAD, -A_ROAD, A_ROAD) + [(A_ROAD, GRID_START), (-A_ROAD, GRID_START)]), ROAD)
        for side in (-1, 1):
            x0, x1 = sorted((side * A_ROAD, side * A_WALK))
            walk.poly(turn(on_arc(R_WALK, x0, x1) + [(x1, GRID_START), (x0, GRID_START)]), WALK)
            near, far = side * A_ROAD, side * A_WALK
            z_in = math.sqrt(R_ROAD ** 2 - A_ROAD ** 2)
            k = sorted((near, near + side * KERB))
            kerb.poly(turn([(k[0], z_in), (k[1], z_in), (k[1], GRID_START), (k[0], GRID_START)]), WALK + 0.012)
            a, b, out = turn([(near, z_in), (near, GRID_START), (-side, 0)])
            kerb.wall(a, b, 0, WALK + 0.012, out)
            a, b, out = turn([(far, math.sqrt(R_WALK ** 2 - A_WALK ** 2)), (far, GRID_START), (side, 0)])
            kerb.wall(a, b, 0, WALK, out)

    # Everything farther out is axis-aligned: classify the cells between all the edges.
    cuts = {"x": set(), "z": set()}
    for r in ROADS + WALKS + [(SQ["minX"], SQ["maxX"], SQ["minZ"], SQ["maxZ"])]:
        cuts["x"].update(r[:2])
        cuts["z"].update(r[2:])
    for axis in cuts.values():
        axis.update(s * v for s in (-1, 1) for v in (A_ROAD, A_WALK, GRID_START, A_END))
    xs, zs = sorted(cuts["x"]), sorted(cuts["z"])
    cells = {}
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            x, z = (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2
            if max(abs(x), abs(z)) > GRID_START:
                cells[i, j] = surface(x, z)
    for (i, j), kind in cells.items():
        x0, x1, z0, z1 = xs[i], xs[i + 1], zs[j], zs[j + 1]
        if kind == "road":
            road.rect(x0, x1, z0, z1, ROAD)
        elif kind == "walk":
            walk.rect(x0, x1, z0, z1, WALK)
            for di, dj, a, b in ((-1, 0, (x0, z0), (x0, z1)), (1, 0, (x1, z0), (x1, z1)),
                                 (0, -1, (x0, z0), (x1, z0)), (0, 1, (x0, z1), (x1, z1))):
                if (i + di, j + dj) not in cells:
                    continue
                other = cells[i + di, j + dj]
                if other == "walk":
                    continue
                top = WALK + (0.012 if other == "road" else 0)
                kerb.wall(a, b, 0, top, (di, dj))
                if other == "road":
                    kx = sorted((a[0], a[0] - di * KERB)) if di else (x0, x1)
                    kz = sorted((a[1], a[1] - dj * KERB)) if dj else (z0, z1)
                    kerb.rect(*kx, *kz, top)

    markings(paint, glow)
    for sheet in (road, walk, kerb, paint, glow):
        sheet.done()


def markings(paint, glow):
    def put(sheet, along_x, along0, along1, across0, across1, y=MARK):
        lo, hi = sorted((across0, across1))
        a, b = sorted((along0, along1))
        sheet.rect(*((a, b, lo, hi) if along_x else (lo, hi, a, b)), y)

    def zebra(along_x, centre, offset, half, depth):
        """Stripes across a road whose centre line is at `offset`; `centre` is measured along the road."""
        x = -half + 0.45
        while x < half - 0.3:
            put(paint, along_x, centre - depth / 2, centre + depth / 2, offset + x, offset + x + 0.5)
            x += 1.0
        for end in (-1, 1):  # slim lit edges instead of neon kerbs
            put(glow, along_x, centre + end * (depth / 2 + 0.22), centre + end * (depth / 2 + 0.28), offset - half + 0.2, offset + half - 0.2)

    depth, start = L["crossings"]["depth"], L["crossings"]["ringOffset"]
    for along_x in (False, True):
        for sign in (-1, 1):
            zebra(along_x, sign * start, 0, A_ROAD, depth)
            put(paint, along_x, sign * (start + 2.6), sign * (start + 3.0), -A_ROAD + 0.2 if sign > 0 else 0.1, -0.1 if sign > 0 else A_ROAD - 0.2)
            # Junction mouths along this arm, where lines pause.
            gaps = []
            for s, r in zip(L["streets"], ROADS):
                horizontal = s["from"][1] == s["to"][1]
                if horizontal == along_x:
                    continue
                touches = min(abs(r[0]), abs(r[1])) <= A_ROAD if horizontal else min(abs(r[2]), abs(r[3])) <= A_ROAD
                centre = s["from"][1] if horizontal else s["from"][0]
                side = (1 if r[0] + r[1] > 0 else -1) if horizontal else (1 if r[2] + r[3] > 0 else -1)
                if touches and centre * sign > 0:
                    gaps.append((abs(centre), side))
            square = not along_x and sign > 0
            t = start + 4.5
            while t < A_END - 3:
                blocked = any(abs(t + 1.1 - g) < S_ROAD + 1.4 for g, _ in gaps) or (square and SQ["minZ"] - 8 < t < SQ["maxZ"] + 0.5)
                if not blocked:
                    put(paint, along_x, sign * t, sign * (t + 2.2), -0.07, 0.07)
                t += 5.0
            for side in (-1, 1):
                stops = [start + 4.0]
                for g, s in sorted(gaps):
                    if s == side:
                        stops += [g - S_ROAD - 0.3, g + S_ROAD + 0.3]
                if square:
                    stops += [SQ["minZ"] - 0.3, SQ["maxZ"] + 0.3]
                stops = sorted(stops) + [A_END]
                for a, b in zip(stops[::2], stops[1::2]):
                    put(paint, along_x, sign * a, sign * b, side * 3.62, side * 3.72)

    for s, r in zip(L["streets"], ROADS):
        along_x = s["from"][1] == s["to"][1]
        offset = s["from"][1] if along_x else s["from"][0]
        a, b = (r[0], r[1]) if along_x else (r[2], r[3])
        for end, inward in ((a, 1), (b, -1)):  # crossing in line with the avenue pavement
            if abs(end) <= A_ROAD:
                zebra(along_x, end + inward * 2.1, offset, S_ROAD, 2.0)
        t = min(a, b) + 7.5
        while t < max(a, b) - 7.5:
            if not any(inside(o, *((t + 0.8, offset) if along_x else (offset, t + 0.8))) for o in ROADS if o is not r):
                put(paint, along_x, t, t + 1.6, offset - 0.06, offset + 0.06)
            t += 4.2

    for r in (R_APRON + 0.3, R_ROAD - 0.4):
        if r < 27:
            band(paint, r, r + 0.1, MARK)
        else:
            gap = math.degrees(math.asin((A_ROAD + 0.4) / r))
            for q in range(4):
                band(paint, r, r + 0.1, MARK, q * 90 + gap, q * 90 + 90 - gap)
    middle = (R_APRON + R_ROAD) / 2
    for i in range(44):
        a = i * 360 / 44
        if min(a % 90, 90 - a % 90) > 9:
            band(paint, middle - 0.06, middle + 0.06, MARK, a - 1.9, a + 1.9)


# ------------------------------------------------------------------ plaza
def plaza(kit):
    deck, trim = Sheet(kit, "Deck", "CA_Paving"), Sheet(kit, "Deck trim", "CA_Stone")
    edge = Sheet(kit, "Deck light", "CA_AccentBlue")
    warm = Sheet(kit, "Path light", "CA_AccentWarm")
    circle = arc(R_DECK, 0, 360)[:-1]
    for i, p in enumerate(circle):
        q = circle[(i + 1) % len(circle)]
        deck.poly([(0, 0), p, q], DECK)
    band(deck, R_DECK + 0.4, R_APRON, WALK)
    band(trim, R_DECK, R_DECK + 0.4, WALK + 0.09)  # half step up to the deck
    ring_wall(trim, R_DECK + 0.4, WALK, WALK + 0.09)
    ring_wall(trim, R_DECK, WALK + 0.09, DECK)
    ring_wall(trim, R_APRON, 0, WALK)
    top = DECK + 0.008
    for r0, r1 in ((23.35, 24.0), (21.9, 22.1), (15.2, 15.4)):
        band(trim, r0, r1, top)
    band(edge, 23.22, 23.28, top + 0.01)  # the one blue line left on the plaza; runs over the stone carpets
    for i in range(48):
        a = i * 7.5
        if min(a % 90, 90 - a % 90) < 14:
            continue
        band(trim, 15.4, 21.9, top, a - 0.14, a + 0.14, 1)
    # Stone carpet from every avenue to the tower; the southern one is the main approach.
    for q in range(4):
        c, s = round(math.cos(q * math.pi / 2)), round(math.sin(q * math.pi / 2))
        half = 3.2 if q == 0 else 2.2

        def turn(x0, x1, z0, z1):
            return [(c * x - s * z, s * x + c * z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]
        trim.poly(turn(-half, half, 9.9, 23.5), top + 0.004)
        for x in (-half - 0.12, half + 0.06):
            (warm if q == 0 else trim).poly(turn(x, x + 0.06, 9.9, 22.6), top + 0.01)
    for sheet in (deck, trim, edge, warm):
        sheet.done()


def details(kit):
    for p in L["pools"]:
        x, z = (p["minX"] + p["maxX"]) / 2, (p["minZ"] + p["maxZ"]) / 2
        w, d, rim, h = p["maxX"] - p["minX"], p["maxZ"] - p["minZ"], 0.32, L["poolRim"] - DECK
        for sx in (-1, 1):
            kit.box("Pool side", (x + sx * (w - rim) / 2, -z, DECK), (rim, d, h), "CA_Stone", bevel=0.04)
            kit.box("Pool end", (x, -z + sx * (d - rim) / 2, DECK), (w - 2 * rim, rim, h), "CA_Stone", bevel=0.04)
            kit.box("Pool light", (x + sx * (w / 2 + 0.012), -z, DECK + 0.05), (0.03, d - 0.4, 0.04), "CA_AccentWarm")
        kit.box("Water", (x, -z, DECK), (w - 2 * rim, d - 2 * rim, h - 0.13), "CA_Water")
        for k in range(4):
            kit.tube("Nozzle", (x, -(p["minZ"] + 1.25 + k * 1.43), DECK + 0.2), (x, -(p["minZ"] + 1.25 + k * 1.43), DECK + h - 0.07), 0.07, "CA_Metal", sides=8)
    entrance(kit)
    signs(kit)


def entrance(kit):
    """Lit doorway and canopy on the tower's south face, inside the tower's own collision box."""
    floor = 0.6  # top of the tower's plinth
    def box(name, x, z, y, w, d, h, mat, bevel=0.0):
        kit.box(name, (x, -z, y), (w, d, h), mat, bevel=bevel)
    for sx in (-1, 1):
        box("Portal pier", sx * 3.35, 9.2, floor, 0.8, 1.5, 3.75, "CA_Stone", 0.03)
    box("Portal head", 0, 9.2, floor + 3.35, 5.9, 1.5, 0.4, "CA_Stone", 0.03)
    box("Lobby glow", 0, 8.74, floor, 5.9, 0.06, 3.35, "CA_WindowLit")
    box("Reception", 0, 8.9, floor, 2.0, 0.2, 1.05, "CA_Wood", 0.02)
    box("Lobby floor", 0, 9.2, floor, 5.9, 1.5, 0.02, "CA_Stone")
    for x in (-2.9, -1.45, 0, 1.45, 2.9):
        box("Door frame", x, 9.35, floor, 0.09, 0.12, 3.35, "CA_Paint")
    for y in (2.35, 3.26):
        box("Transom", 0, 9.35, floor + y, 5.9, 0.12, 0.09, "CA_Paint")
    for x in (-0.22, 0.22):
        kit.tube("Handle", (x, -9.5, floor + 0.75), (x, -9.5, floor + 1.55), 0.025, "CA_Metal", sides=8)
    box("Step", 0, 10.14, DECK, 6.4, 0.3, 0.15, "CA_Stone", 0.02)
    # Canopy: pale slab, timber soffit, warm lines that lead to the doors.
    box("Canopy", 0, 11.75, 4.32, 8.6, 4.5, 0.22, "CA_Facade", 0.04)
    box("Soffit", 0, 11.75, 4.26, 8.2, 4.2, 0.07, "CA_Wood")
    for x in (-2.4, 0, 2.4):
        box("Soffit light", x, 11.75, 4.235, 0.09, 3.7, 0.03, "CA_AccentWarm")
    box("Fascia line", 0, 14.01, 4.36, 8.4, 0.03, 0.04, "CA_Signage")
    for x, z in L["canopyPosts"]:
        kit.tube("Canopy post", (x, -z, DECK), (x, -z, 4.3), 0.085, "CA_Metal", sides=12)
        kit.tube("Post foot", (x, -z, DECK), (x, -z, DECK + 0.06), 0.17, "CA_Metal", sides=12)


def signs(kit):
    """Slim totems on the ring corner of each district, readable from the plaza."""
    for s in L["signs"]:
        x, z = s["at"]  # on the grass, just behind the pavement
        rot = math.radians(s["face"])  # 0 faces south, like the buildings
        c, n = math.cos(rot), math.sin(rot)

        def at(u, out, y):
            return (x + c * u + n * out, -(z) + n * u - c * out, y)
        kit.box("Foot", at(0, 0, 0), (2.9, 0.46, WALK + 0.14), "CA_Stone", rot_z=rot, bevel=0.03)
        kit.box("Board", at(0, 0, WALK + 0.14), (2.7, 0.2, 2.1), "CA_Paint", rot_z=rot, bevel=0.03)
        kit.box("Light line", at(0, 0.105, WALK + 0.42), (2.3, 0.012, 0.035), "CA_AccentWarm", rot_z=rot)
        size = min(0.34, 2.75 / len(s["text"]))
        kit.text("Name", s["text"], at(0, 0.11, WALK + 1.5), size, "CA_Signage", rot_z=rot, depth=0, resolution=1)
        kit.text("Kind", "MARKET SQUARE" if s["text"] == "MARKETPLACE" else "DISTRICT", at(0, 0.11, WALK + 0.92), 0.13, "CA_Metal", rot_z=rot, depth=0, resolution=1)


def tech(kit):
    t = L["tech"]
    walk = {"z": -72, "x": 78, "half": 3, "top": 0.05}  # TECH_WALKWAY in worldLayout.ts
    plate, paths, trim = (Sheet(kit, n, m) for n, m in (("Plate", "CA_Concrete"), ("Walkways", "CA_Paving"), ("Walkway trim", "CA_Stone")))
    plate.rect(t["minX"], t["maxX"], t["minZ"], t["maxZ"], t["plate"])
    top, h, x, z = walk["top"], walk["half"], walk["x"], walk["z"]
    paths.rect(t["minX"], t["maxX"], z - h, z + h, top)
    paths.rect(x - h, x + h, t["minZ"], z - h, top)
    paths.rect(x - h, x + h, z + h, t["maxZ"], top)
    for s in (-1, 1):
        for a, b in ((t["minX"], x - h), (x + h, t["maxX"])):
            e = z + s * h
            trim.rect(a, b, min(e, e - s * 0.16), max(e, e - s * 0.16), top + 0.008)
            trim.wall((a, e), (b, e), 0, top + 0.008, (0, s))
        for a, b in ((t["minZ"], z - h), (z + h, t["maxZ"])):
            e = x + s * h
            trim.rect(min(e, e - s * 0.16), max(e, e - s * 0.16), a, b, top + 0.008)
            trim.wall((e, a), (e, b), 0, top + 0.008, (s, 0))
    for sheet in (plate, paths, trim):
        sheet.done()


def build():
    ca.new_scene("CodeArena | Streets")
    kits = []
    for name, makers in (("City_Ground", (streets, plaza, tech)), ("City_Details", (details,))):
        kit = ca.Kit(name)
        for make in makers:
            make(kit)
        kits.append(kit)
    return kits


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if not argv:
        raise SystemExit("usage: blender --background --python city_streets.py -- <out.glb> [<out.blend>]")
    built = build()
    if len(argv) > 1:
        ca.save_blend(argv[1])
    ca.export_glb([k.batch() for k in built], argv[0])
