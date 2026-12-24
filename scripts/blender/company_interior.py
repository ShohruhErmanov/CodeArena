"""Rooms of a company building, built from its layout file, with the light baked into one map.

    node scripts/blender/run-blender.mjs scripts/blender/company_interior.py <out.glb> <out.blend> <company-id> [size] [samples] [rooms]

`rooms` limits the preview renders to some rooms (comma separated, `none` for no previews).

Reads src/features/company-interiors/data/<company-id>.layout.json, the same file the app uses for collision, doors and
furniture. Writes three nodes: `shell` (floors, walls, stairs; second UV set for the lightmap), `trim` (frames, rails,
slats, lights; occlusion as vertex colour) and `glass`; and <out>.lightmap.webp next to the GLB. The furniture from
office_kit.py and venue_kit.py stands in the scene while the light is baked, so its shadows are in the map, but it is not exported.
"""
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import office_kit as ok
import venue_kit

ca = ok.ca
T = 0.1  # wall thickness
DOOR_W, DOOR_H = 1.0, 2.2


def load(company):
    path = ca.REPO / "src/features/company-interiors/data" / (company + ".layout.json")
    return json.loads(path.read_text(encoding="utf8"))


def quad(k, pts, mat):
    """Corners in plan coordinates (x, y up, z south), counter-clockwise from the visible side."""
    return k.mesh("Quad", [(x, -z, y) for x, y, z in pts], [(0, 1, 2, 3)], mat)


def block(k, x0, x1, z0, z1, y0, y1, mat, bevel=0.0):
    return k.box("Block", ((x0 + x1) / 2, -(z0 + z1) / 2, y0), (x1 - x0, z1 - z0, y1 - y0), mat, bevel=bevel, segments=1)


def rect_of(floor):
    """The rectangle around a floor plan: x0, z0, x1, z1."""
    if "rect" in floor:
        return tuple(floor["rect"])
    r = floor.get("half", floor.get("round"))
    return (-r, -r, r, r)


def circle(r, n=96):
    """Points (x, z), so that seen from above (x right, z down) they run clockwise like a rectangle x0z0, x1z0, x1z1, x0z1."""
    return [(r * math.cos(math.tau * i / n), r * math.sin(math.tau * i / n)) for i in range(n)]


def clip(poly, rect):
    """A convex polygon cut to a rectangle."""
    x0, z0, x1, z1 = rect
    for axis, limit, sign in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        out = []
        for p, q in zip(poly, poly[1:] + poly[:1]):
            a, b = sign * (p[axis] - limit), sign * (q[axis] - limit)
            if a >= 0:
                out.append(p)
            if a * b < 0:
                t = a / (a - b)
                out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        poly = out
        if len(poly) < 3:
            return []
    return poly


class Interior:
    def __init__(self, plan):
        self.plan = plan
        self.floors = plan["floors"]
        self.by_id = {f["id"]: f for f in self.floors}
        self.shell, self.trim, self.glass = ca.Kit("shell"), ca.Kit("trim"), ca.Kit("glass")
        self.lamps = []
        self.slabs()
        self.facade()
        self.walls()
        if plan.get("stairs"):
            self.stairs()
        if plan.get("lift"):
            self.lift()
        self.fixtures()
        self.lights()

    def openings(self, i):
        """Holes in floor i, which are also those in the ceiling below it: stairs that arrive here, the lift, voids."""
        if i <= 0 or i >= len(self.floors):
            return []
        floor, s, l = self.floors[i], self.plan.get("stairs"), self.plan.get("lift")
        holes = []
        if s and any(f["to"] == floor["id"] for f in s["flights"]):
            holes.append((s["x"][0] - 0.05, s["z"][0] - 0.05, s["x"][2] + 0.03, s["z"][2]))
        if l:
            cx, w = l["center"][0], l["shaft"][0] / 2 + 0.07
            holes.append((cx - w, l.get("topBack", l["back"]) if i == len(self.floors) - 1 else l["back"], cx + w, l["frontZ"]))
        return holes + [tuple(v) for v in floor.get("voids", [])]

    # -------------------------------------------------------------- floors and ceilings
    def slabs(self):
        for i, f in enumerate(self.floors):
            self.plate(f, f["y"], self.openings(i), up=True)
            self.plate(f, f["ceiling"], self.openings(i + 1), up=False)
            above = self.floors[i + 1] if i + 1 < len(self.floors) else None
            if not above:
                continue
            for x0, z0, x1, z1 in self.openings(i + 1):
                # Edges of the openings. A shaft through many closed storeys takes no room in the lightmap.
                a, b = f["ceiling"], above["y"]
                kit = self.shell if b - a < 2 else self.trim
                # A hair inside, or they fight with the shaft walls and the facade slab at the same place.
                x0, z0, x1, z1 = x0 + 0.004, z0 + 0.004, x1 - 0.004, z1 - 0.004
                quad(kit, [(x0, a, z1), (x1, a, z1), (x1, b, z1), (x0, b, z1)][::-1], "CA_Wall")
                quad(kit, [(x1, a, z0), (x1, a, z1), (x1, b, z1), (x1, b, z0)], "CA_Wall")
                quad(kit, [(x0, a, z1), (x0, a, z0), (x0, b, z0), (x0, b, z1)], "CA_Wall")
                quad(kit, [(x0, a, z0), (x1, a, z0), (x1, b, z0), (x0, b, z0)], "CA_Wall")
            if "round" in f:
                continue
            # The slab behind the facade glass.
            (x0, z0, x1, z1), top = rect_of(f), min(above["y"], f["ceiling"] + 1.9, 8.0 if "half" in f and f["ceiling"] < 8 else 99)
            for e in ((x0, x1, z0 - 0.02, z0), (x0, x1, z1, z1 + 0.02), (x0 - 0.02, x0, z0, z1), (x1, x1 + 0.02, z0, z1)):
                block(self.trim, *e, f["ceiling"], top, "CA_Paint")

    def plate(self, floor, y, holes, up):
        """One flat surface with openings, split by room so each room has its own floor."""
        rooms = [r for r in self.plan["rooms"] if r["floor"] == floor["id"]] if up else []
        bx0, bz0, bx1, bz1 = rect_of(floor)
        disc = circle(floor["round"]) if "round" in floor else None
        xs, zs = {bx0, bx1}, {bz0, bz1}
        for x0, z0, x1, z1 in [*holes, *(r["rect"] for r in rooms)]:
            xs |= {min(bx1, max(bx0, x0)), max(bx0, min(bx1, x1))}
            zs |= {min(bz1, max(bz0, z0)), max(bz0, min(bz1, z1))}
        xs, zs = sorted(xs), sorted(zs)
        cells = {}
        for i in range(len(xs) - 1):
            for j in range(len(zs) - 1):
                x, z = (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2
                if any(a < x < c and b < z < d for a, b, c, d in holes):
                    continue
                cells.setdefault(self.finish(floor, rooms, x, z) if up else "CA_Wall", []).append((i, j))
        for mat, list_ in cells.items():
            used, verts, faces = {}, [], []

            def at(x, z):
                key = (round(x, 4), round(z, 4))
                if key not in used:
                    used[key] = len(verts)
                    verts.append((x, -z, y))
                return used[key]
            for i, j in list_:
                ring = [(xs[i], zs[j + 1]), (xs[i + 1], zs[j + 1]), (xs[i + 1], zs[j]), (xs[i], zs[j])]
                if disc:
                    ring = clip(disc[::-1], (xs[i], zs[j], xs[i + 1], zs[j + 1]))
                    if not ring:
                        continue
                ring = [at(*p) for p in ring]
                faces.append(ring if up else ring[::-1])
            self.shell.mesh("Plate", verts, faces, mat)
        if disc and "porch" in floor:
            x0, _, x1, z1 = floor["porch"]
            r = floor["round"]
            a0, a1 = math.asin(x0 / r), math.asin(x1 / r)
            ring = [(x0, z1), (x1, z1)] + [(r * math.sin(a1 + (a0 - a1) * i / 12), r * math.cos(a1 + (a0 - a1) * i / 12)) for i in range(13)]
            pts = [(x, -z, y) for x, z in ring]
            self.shell.mesh("Porch", pts, [tuple(range(len(pts))) if up else tuple(reversed(range(len(pts))))], self.finish(floor, rooms, 0, z1 - 0.2) if up else "CA_Wall")

    @staticmethod
    def finish(floor, rooms, x, z):
        room = next((r for r in rooms if r["rect"][0] < x < r["rect"][2] and r["rect"][1] < z < r["rect"][3]), None)
        return (room or {}).get("finish", floor["finish"])

    # -------------------------------------------------------------- outer walls seen from inside
    def facade(self):
        """Frames or walls along the edge of a storey, where its `facade` asks for them. The glass itself is the building's."""
        door = self.plan["entrance"]["width"] / 2 + 0.12
        for i, f in enumerate(self.floors):
            sides = f.get("facade", {})
            if "round" in f:
                if sides:
                    self.ring(f, sides["ring"])
                continue
            x0, z0, x1, z1 = rect_of(f)
            for side, along_x, a, b, c in (("north", True, x0, x1, z0 - T / 2), ("south", True, x0, x1, z1 + T / 2),
                                           ("west", False, z0, z1, x0 - T / 2), ("east", False, z0, z1, x1 + T / 2)):
                kind = sides.get(side)
                if not kind:
                    continue
                gap = (-door, door) if side == "south" and i == 0 else None
                getattr(self, "facade_" + kind)(along_x, a, b, c, f["y"], f["ceiling"], gap)

    def facade_glass(self, along_x, a, b, c, y0, y1, gap):
        bar = lambda u0, u1, v0, v1, t=0.09: block(self.trim, *self.rect(along_x, u0, u1, c, t), v0, v1, "CA_Plastic")
        for s0, s1 in ((a, gap[0]), (gap[1], b)) if gap else ((a, b),):
            bar(s0, s1, y0, y0 + 0.12)
            n = max(1, round((s1 - s0) / 1.9))
            for i in range(n + 1):
                u = min(max(s0 + i * (s1 - s0) / n, s0 + 0.03), s1 - 0.03)
                bar(u - 0.03, u + 0.03, y0 + 0.12, y1 - 0.16)
        bar(a, b, y1 - 0.16, y1)

    def facade_windows(self, along_x, a, b, c, y0, y1, gap):
        """Plastered wall with a row of windows, a timber sill under each."""
        wall = lambda u0, u1, v0, v1: block(self.shell, *self.rect(along_x, u0, u1, c, T), v0, v1, "CA_Wall")
        sill, head, n = y0 + 0.92, y1 - 0.5, max(1, round((b - a) / 2.7))
        wall(a, b, y0, sill)
        wall(a, b, head, y1)
        pitch, pier = (b - a) / n, 0.55
        for i in range(n + 1):
            u = a + i * pitch
            wall(max(a, u - pier / 2), min(b, u + pier / 2), sill, head)
        for i in range(n):
            u0, u1 = a + i * pitch + (pier / 2), a + (i + 1) * pitch - pier / 2
            block(self.trim, *self.rect(along_x, u0 - 0.04, u1 + 0.04, c, T + 0.09), sill - 0.01, sill + 0.03, "CA_Oak")
            for u in (u0, (u0 + u1) / 2, u1):
                block(self.trim, *self.rect(along_x, u - 0.025, u + 0.025, c, 0.06), sill + 0.03, head, "CA_Plastic")
            block(self.trim, *self.rect(along_x, u0, u1, c, 0.06), head - 0.05, head, "CA_Plastic")
        block(self.trim, *self.rect(along_x, a, b, c, T + 0.024), y0, y0 + 0.08, "CA_Paint")

    def facade_solid(self, along_x, a, b, c, y0, y1, gap):
        self.wall_solid(along_x, a, b, c, y0, y1, [])

    def ring(self, f, kind):
        """The curved wall of a round storey, with a ribbon window or without; open towards the porch."""
        r, y0, y1, n = f["round"], f["y"], f["ceiling"], 96
        porch = f.get("porch")
        half = math.asin(porch[2] / r) if porch else 0
        strips = ((y0, y0 + 0.92), (y1 - 0.45, y1)) if kind == "windows" else ((y0, y1),)
        verts, faces = [], []
        arc = [half + (math.tau - 2 * half) * i / n for i in range(n + 1)]
        for lo, hi in strips:
            start = len(verts)
            for a in arc:
                verts += [(r * math.sin(a), -r * math.cos(a), lo), (r * math.sin(a), -r * math.cos(a), hi)]
            for i in range(n):
                p = start + 2 * i
                faces.append((p, p + 2, p + 3, p + 1)[::-1])
        self.shell.mesh("Ring", verts, faces, "CA_Wall", smooth=True)
        skirt = [(math.sin(a) * (r - 0.02), -math.cos(a) * (r - 0.02)) for a in arc]
        for lo, hi, mat in ((y0, y0 + 0.08, "CA_Paint"),) + (((y0 + 0.9, y0 + 0.95, "CA_Oak"), (y1 - 0.5, y1 - 0.45, "CA_Plastic")) if kind == "windows" else ()):
            v = [(x, y, z) for x, y in skirt for z in (lo, hi)]
            self.trim.mesh("Band", v, [(2 * i + 1, 2 * i + 3, 2 * i + 2, 2 * i) for i in range(n)], mat, smooth=True)
        if kind == "windows":
            for i in range(0, n + 1, 2):
                a = arc[i]
                self.trim.box("Mullion", (r * math.sin(a), -r * math.cos(a), y0 + 0.92), (0.07, 0.08, y1 - y0 - 1.37), "CA_Plastic", rot_z=a)
        else:
            # Acoustic slats in groups, so that the big wall has a rhythm.
            for i in range(n):
                if i % 8 < 5:
                    for t in (0.25, 0.75):
                        a = arc[i] + (arc[i + 1] - arc[i]) * t
                        self.trim.box("Slat", ((r - 0.04) * math.sin(a), -(r - 0.04) * math.cos(a), y0 + 0.1), (0.09, 0.05, y1 - y0 - 0.5), "CA_Oak", rot_z=a)
        if porch:
            x0, z0, x1, z1 = porch
            z0 = math.cos(half) * r
            self.wall_timber(False, z0, z1, x0 - T / 2, y0, y1, [])
            self.wall_timber(False, z0, z1, x1 + T / 2, y0, y1, [])

    # -------------------------------------------------------------- columns, platforms, letters
    def fixtures(self):
        for c in self.plan.get("columns", []):
            f, (x, z), h = self.by_id[c["floor"]], c["at"], c["size"] / 2
            if c.get("round"):
                self.shell.lathe("Column", [(h, f["y"]), (h, f["ceiling"])], "CA_Concrete", center=(x, -z, 0), sides=20)
            else:
                block(self.shell, x - h, x + h, z - h, z + h, f["y"], f["ceiling"], "CA_Concrete")
            block(self.trim, x - h - 0.015, x + h + 0.015, z - h - 0.015, z + h + 0.015, f["y"], f["y"] + 0.1, "CA_Plastic")
        for p in self.plan.get("platforms", []):
            y, (x0, z0, x1, z1) = self.by_id[p["floor"]]["y"], p["rect"]
            block(self.shell, x0, x1, z0, z1, y, y + p["height"], p["finish"])
            e = 0.015
            for a in ((x0, x1, z0 - e, z0 + 0.03), (x0, x1, z1 - 0.03, z1 + e), (x0 - e, x0 + 0.03, z0, z1), (x1 - 0.03, x1 + e, z0, z1)):
                block(self.trim, *a, y + p["height"] - 0.05, y + p["height"] + 0.004, "CA_Plastic")
        for l in self.plan.get("labels", []):
            (x, z), y = l["at"], self.by_id[l["floor"]]["y"] + l["y"]
            a = math.radians(l.get("rot", 0))
            self.trim.text("Label", l["text"], (x + 0.02 * math.sin(a), -z - 0.02 * math.cos(a), y), l["size"], l.get("material", "CA_Signage"), rot_z=a, depth=0.03, resolution=1)

    # -------------------------------------------------------------- walls
    def walls(self):
        for w in self.plan["walls"]:
            if "y" in w:
                y0, y1 = w["y"]
            else:
                f = self.by_id[w["floor"]]
                y0, y1 = f["y"], f["ceiling"]
            (xa, za), (xb, zb) = w["from"], w["to"]
            along_x = za == zb
            a, b, c = (xa, xb, za) if along_x else (za, zb, xa)
            doors = [d for d in self.plan["doors"] if d["wall"] == w["id"]]
            getattr(self, "wall_" + w["kind"])(along_x, a, b, c, y0, y1, doors)

    @staticmethod
    def rect(along_x, a, b, c, t):
        return (a, b, c - t / 2, c + t / 2) if along_x else (c - t / 2, c + t / 2, a, b)

    def leafway(self, along_x, a, b, c, y0, y1, doors, t, solid):
        """Calls solid(u0, u1, y0, y1) for the parts of a massive wall round its doors, and frames the doors."""
        u = a
        for d in sorted(doors, key=lambda d: d["at"]):
            d0, d1, top = d["at"] - DOOR_W / 2, d["at"] + DOOR_W / 2, y0 + DOOR_H
            solid(u, d0 - 0.05, y0, y1)
            solid(d0 - 0.05, d1 + 0.05, top + 0.06, y1)
            for e0, e1 in ((d0 - 0.05, d0), (d1, d1 + 0.05)):
                block(self.trim, *self.rect(along_x, e0, e1, c, t + 0.05), y0, top + 0.06, "CA_Plastic")
            block(self.trim, *self.rect(along_x, d0, d1, c, t + 0.05), top, top + 0.06, "CA_Plastic")
            u = d1 + 0.05
        solid(u, b, y0, y1)

    def wall_solid(self, along_x, a, b, c, y0, y1, doors, mat="CA_Wall"):
        def part(u0, u1, v0, v1):
            block(self.shell, *self.rect(along_x, u0, u1, c, T), v0, v1, mat)
            if v0 == y0:
                block(self.trim, *self.rect(along_x, u0, u1, c, T + 0.024), y0, y0 + 0.08, "CA_Paint")
        self.leafway(along_x, a, b, c, y0, y1, doors, T, part)

    def wall_timber(self, along_x, a, b, c, y0, y1, doors):
        def part(u0, u1, v0, v1):
            block(self.shell, *self.rect(along_x, u0, u1, c, T - 0.03), v0, v1, "CA_Walnut")
            n = max(1, round((u1 - u0) / 0.09))
            for i in range(n):
                u = u0 + (i + 0.5) * (u1 - u0) / n
                for s in (-1, 1):
                    self.slat(along_x, u, c + s * (T / 2 - 0.016), c + s * (T / 2 + 0.012), v0 + 0.01, v1 - 0.01)
        self.leafway(along_x, a, b, c, y0, y1, doors, T, part)

    def slat(self, along_x, u, e0, e1, y0, y1, w=0.05):
        """Three visible sides of an upright batten."""
        pts = [(u - w / 2, e0), (u - w / 2, e1), (u + w / 2, e1), (u + w / 2, e0)]
        verts = [((p, -q, y) if along_x else (q, -p, y)) for y in (y0, y1) for p, q in pts]
        faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
        out = Vector((0, -(e1 - e0), 0)) if along_x else Vector((e1 - e0, 0, 0))
        v = [Vector(p) for p in verts]
        if (v[2] - v[1]).cross(v[6] - v[1]).dot(out) < 0:
            faces = [f[::-1] for f in faces]
        self.trim.mesh("Slat", verts, faces, "CA_Oak")

    def wall_glass(self, along_x, a, b, c, y0, y1, doors):
        bar = lambda u0, u1, z0, z1, t=0.05: block(self.trim, *self.rect(along_x, u0, u1, c, t), z0, z1, "CA_Plastic")
        spans, u = [], a
        for d in sorted(doors, key=lambda d: d["at"]):
            spans.append((u, d["at"] - DOOR_W / 2))
            u = d["at"] + DOOR_W / 2
            top = y0 + DOOR_H
            for e in (-1, 1):
                p = d["at"] + e * (DOOR_W / 2 + 0.02)
                bar(p - 0.03, p + 0.03, y0, y1, 0.09)
            bar(d["at"] - DOOR_W / 2, u, top, top + 0.06, 0.09)
            self.pane(along_x, d["at"] - DOOR_W / 2, u, c, top + 0.06, y1 - 0.05)
        spans.append((u, b))
        bar(a, b, y1 - 0.05, y1)
        for s0, s1 in spans:
            if s1 - s0 < 0.05:
                continue
            bar(s0, s1, y0, y0 + 0.07)
            n = max(1, round((s1 - s0) / 1.15))
            for i in range(n):
                p, q = s0 + i * (s1 - s0) / n, s0 + (i + 1) * (s1 - s0) / n
                self.pane(along_x, p, q, c, y0 + 0.07, y1 - 0.05)
                bar(p - 0.018, p + 0.018, y0, y1)
            bar(s1 - 0.018, s1 + 0.018, y0, y1)
            # Frosted band at eye level, so that nobody walks into the glass.
            for i in range(int((s1 - s0) / 0.12)):
                p = s0 + 0.06 + i * 0.12
                block(self.trim, *self.rect(along_x, p, p + 0.07, c, 0.006), y0 + 1.5, y0 + 1.53, "CA_Wall")

    def pane(self, along_x, u0, u1, c, y0, y1):
        x0, x1, z0, z1 = (u0, u1, c, c) if along_x else (c, c, u0, u1)
        quad(self.glass, [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)], "CA_OfficeGlass")

    def wall_rail(self, along_x, a, b, c, y0, y1, doors):
        self.pane(along_x, a, b, c, y0 + 0.06, y0 + 1.0)
        block(self.trim, *self.rect(along_x, a, b, c, 0.06), y0 + 1.0, y0 + 1.05, "CA_Walnut")
        block(self.trim, *self.rect(along_x, a, b, c, 0.05), y0, y0 + 0.07, "CA_Plastic")

    # -------------------------------------------------------------- stairs and lift
    def stairs(self):
        s = self.plan["stairs"]
        west, mid, east = s["x"]
        back, landing, start = s["z"]
        for f in s["flights"]:
            y0, y1 = self.by_id[f["from"]]["y"], self.by_id[f["to"]]["y"]
            half = (y0 + y1) / 2
            block(self.shell, west, east, back, landing, half - 0.2, half, "CA_Oak")
            self.flight(west, mid - 0.06, start, landing, y0, half, f["steps"])
            self.flight(mid + 0.06, east, landing, start, half, y1, f["steps"])
            for side, ya, yb, za, zb in ((-1, y0, half, start, landing), (1, half, y1, landing, start)):
                x = mid + side * 0.12
                self.trim.tube("Handrail", (x, -za, ya + 0.95), (x, -zb, yb + 0.95), 0.02, "CA_Walnut", sides=8)

    def flight(self, x0, x1, za, zb, y0, y1, steps):
        run, rise = (zb - za) / steps, (y1 - y0) / steps
        for i in range(steps):
            z, z_next, y = za + i * run, za + (i + 1) * run, y0 + (i + 1) * rise
            a, b = (z_next, z) if run < 0 else (z, z_next)
            block(self.shell, x0, x1, a, b, y - rise - 0.02, y, "CA_Oak")
            lip = z + math.copysign(0.012, run)
            block(self.trim, x0 + 0.02, x1 - 0.02, min(z, lip) - 0.004, max(z, lip) + 0.004, y - 0.03, y + 0.003, "CA_Plastic")
        # Closed underside.
        d = 0.17
        pts = [(x0, y0 - d + rise, za), (x1, y0 - d + rise, za), (x1, y1 - d, zb), (x0, y1 - d, zb)]
        quad(self.shell, pts if run > 0 else pts[::-1], "CA_Wall")
        side = [(x0, y0 - d + rise, za), (x0, y1 - d, zb), (x0, y1, zb), (x0, y0 + rise, za)]
        quad(self.shell, side if run > 0 else side[::-1], "CA_Wall")
        side = [(x1, p[1], p[2]) for p in side]
        quad(self.shell, side[::-1] if run > 0 else side, "CA_Wall")

    def lift(self):
        """Steel portal with glass jambs on every floor; the doors and the cab move and come from the kit."""
        l = self.plan["lift"]
        x, z, half = l["center"][0], l["frontZ"], l["door"] / 2
        left, right = x - 1.03, x + 1.01
        for f in self.floors:
            y, top = f["y"], f["ceiling"]
            for s in (-1, 1):
                block(self.trim, x + s * (half + 0.04) - 0.04, x + s * (half + 0.04) + 0.04, z - 0.03, z + 0.07, y, y + 2.4, "CA_Metal", 0.006)
            block(self.trim, x - half - 0.08, x + half + 0.08, z - 0.03, z + 0.07, y + 2.32, y + 2.46, "CA_Metal", 0.006)
            block(self.trim, x - 0.17, x + 0.17, z + 0.07, z + 0.08, y + 2.35, y + 2.43, "CA_Ink")
            for a, b in ((left, x - half - 0.08), (x + half + 0.08, right)):
                self.pane(True, a, b, z, y, top)
            self.pane(True, x - half - 0.08, x + half + 0.08, z, y + 2.46, top)
            block(self.trim, left, right, z - 0.03, z + 0.03, top - 0.06, top, "CA_Metal")
            # Call button.
            self.trim.tube("Call", (x + half + 0.2, -(z + 0.005), y + 1.1), (x + half + 0.2, -(z + 0.025), y + 1.1), 0.035, "CA_AccentCyan", sides=14)
        for sx in (left + 0.04, right - 0.04):
            block(self.trim, sx - 0.025, sx + 0.025, l["center"][1] - 0.04, l["center"][1] + 0.04, self.floors[0]["y"], self.floors[-1]["ceiling"], "CA_Metal")

    # -------------------------------------------------------------- light
    def lights(self):
        rooms = self.plan["rooms"]
        for r in rooms:
            f = self.by_id[r["floor"]]
            x0, z0, x1, z1 = r["rect"]
            nx, nz = max(1, round((x1 - x0) / 2.5)), max(1, round((z1 - z0) / 2.4))
            for i in range(nx):
                for j in range(nz):
                    x, z = x0 + (i + 0.5) * (x1 - x0) / nx, z0 + (j + 0.5) * (z1 - z0) / nz
                    first = next(o for o in rooms if o["floor"] == r["floor"] and o["rect"][0] <= x <= o["rect"][2] and o["rect"][1] <= z <= o["rect"][3])
                    if first is not r:
                        continue
                    if any(a - 0.3 < x < c + 0.3 and b - 0.3 < z < d + 0.3 for a, b, c, d in self.openings(self.floors.index(f) + 1)):
                        continue
                    if "round" in f and math.hypot(x, z) > f["round"] - 0.7 and z < f["round"] - 0.3:
                        continue
                    if any(it["piece"] in ("ceiling-slats", "linear-pendant") and it["floor"] == r["floor"] and abs(it["at"][0] - x) < 1.0 and abs(it["at"][1] - z) < 1.6 for it in self.plan["items"]):
                        continue
                    y = f["ceiling"]
                    block(self.trim, x - 0.62, x + 0.62, z - 0.12, z + 0.12, y - 0.012, y + 0.01, "CA_Plastic")
                    block(self.trim, x - 0.59, x + 0.59, z - 0.09, z + 0.09, y - 0.016, y, "CA_LightPanel")
                    # A lamp high up has to be stronger for the same light on the desks.
                    self.lamps.append((x, z, y - 0.03, 1.18, 0.18, 34 * r["light"] * max(1, (y - f["y"]) / 3.6) ** 1.3))
        for it in self.plan["items"]:
            f = self.by_id[it["floor"]]
            if it["piece"] == "linear-pendant":
                turned = it.get("rot", 0) % 180 == 90
                self.lamps.append((it["at"][0], it["at"][1], f["y"] + it["y"] - 0.8, 3.0 if turned else 0.06, 0.06 if turned else 3.0, 62))
            elif it["piece"] == "pendant":
                self.lamps.append((it["at"][0], it["at"][1], f["y"] + it["y"] - 1.13, 0.2, 0.2, 13))
            elif it["piece"] == "light-truss":
                a, h = math.radians(it.get("rot", 0)), f["y"] + it["y"] - 0.86
                for u in (-1.6, 0, 1.6):
                    self.lamps.append((it["at"][0] + u * math.cos(a), it["at"][1] - u * math.sin(a), h, 0.5, 0.2, 16 * max(1, (h - f["y"]) / 3)))

    def add_lamps(self):
        for x, z, y, w, d, watts in self.lamps:
            data = bpy.data.lights.new("Panel", "AREA")
            data.shape, data.size, data.size_y, data.energy, data.color = "RECTANGLE", w, d, watts, (1.0, 0.93, 0.83)
            obj = bpy.data.objects.new("Panel", data)
            obj.location = (x, -z, y)
            bpy.context.scene.collection.objects.link(obj)


def dress(data, theme):
    """The colours of this building: layout.theme swaps library materials of its rooms or of the shared furniture."""
    for i, mat in enumerate(data.materials):
        name = theme.get(mat.name.split(".")[0])
        if name:
            data.materials[i] = ca.material(name)


# ------------------------------------------------------------------ furnishing for the bake
def furnish(plan):
    wanted = {it["piece"] for it in plan["items"]}
    ok.PIECES = {name: fn for name, fn in {**venue_kit.PIECES, **ok.PIECES}.items() if name in wanted}
    pieces = {o.name: o for o in ok.build()}
    for o in pieces.values():
        dress(o.data, plan.get("theme", {}).get("furniture", {}))
    # The contact sheet parts are not wanted here.
    for collection in list(bpy.context.scene.collection.children):
        if collection.name in pieces:
            for o in list(collection.objects):
                bpy.data.objects.remove(o, do_unlink=True)
    floors = {f["id"]: f for f in plan["floors"]}
    placed = []
    for it in plan["items"]:
        obj = bpy.data.objects.new(it["id"], pieces[it["piece"]].data)
        x, z = it["at"]
        obj.matrix_world = Matrix.Translation(Vector((x, -z, floors[it["floor"]]["y"] + it.get("y", 0)))) @ Matrix.Rotation(math.radians(it.get("rot", 0)), 4, "Z")
        bpy.context.scene.collection.objects.link(obj)
        placed.append(obj)
    return placed


def oetf(v):
    return np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(np.maximum(v, 1e-9), 1 / 2.4) - 0.055)


def bake_lightmap(shell, size, samples, out):
    scene = ok.cycles(samples)
    scene.cycles.max_bounces = 6
    scene.render.bake.margin = max(4, size // 256)
    data = shell.data
    data.uv_layers.new(name="Lightmap")
    data.uv_layers.active = data.uv_layers["Lightmap"]
    for o in scene.objects:
        o.select_set(o is shell)
    bpy.context.view_layer.objects.active = shell
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-4)
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=2.5 / size)
    bpy.ops.object.mode_set(mode="OBJECT")
    image = bpy.data.images.new("Lightmap", size, size, float_buffer=True, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    for mat in data.materials:
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        for n in mat.node_tree.nodes:
            n.select = n is node
        mat.node_tree.nodes.active = node
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="IMAGE_TEXTURES", use_clear=True)
    noisy = np.empty(size * size * 4, dtype=np.float32)
    image.pixels.foreach_get(noisy)
    light = denoise(image, size)[:, :3]
    lit = light[light.max(axis=1) > 0.001]
    scale = float(np.percentile(lit.max(axis=1), 99.3))
    enc = np.ones((size * size, 4), dtype=np.float32)
    enc[:, :3] = oetf(np.clip(light / scale, 0, 1))
    final = bpy.data.images.new("LightmapOut", size, size, float_buffer=False, alpha=False)
    final.pixels.foreach_set(enc.ravel())
    final.file_format = "WEBP"
    final.filepath_raw = str(out)
    final.save(quality=88)
    # The brightness of white goes into src/features/company-interiors/data/companies.ts.
    facts = {"scale": round(scale, 3), "mean": round(float(lit.mean()), 3), "used": round(len(lit) / size / size, 3)}
    Path(out).with_suffix(".json").write_text(json.dumps(facts), encoding="utf8")


def denoise(image, size):
    """Intel's denoiser through the compositor, in a scene of its own."""
    scene = bpy.data.scenes.new("Denoise")
    scene.use_nodes = True
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    nt = scene.node_tree
    nt.nodes.clear()
    source, filter_, view = nt.nodes.new("CompositorNodeImage"), nt.nodes.new("CompositorNodeDenoise"), nt.nodes.new("CompositorNodeComposite")
    source.image = image
    nt.links.new(source.outputs["Image"], filter_.inputs["Image"])
    nt.links.new(filter_.outputs["Image"], view.inputs["Image"])
    scene.camera = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    scene.collection.objects.link(scene.camera)
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_depth = "32"
    path = Path(bpy.app.tempdir) / "lightmap.exr"
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True, scene=scene.name)
    out = bpy.data.images.load(str(path))
    out.colorspace_settings.name = "Non-Color"
    px = np.empty(size * size * 4, dtype=np.float32)
    out.pixels.foreach_get(px)
    bpy.data.scenes.remove(scene)
    return px.reshape(-1, 4)


def previews(plan, stem, names):
    """One picture per room from eye height, from the corner with the longest view."""
    scene = ok.cycles(12)
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 640, 368
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.3
    cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.clip_start = 0.05
    floors = {f["id"]: f for f in plan["floors"]}
    graph = bpy.context.evaluated_depsgraph_get()
    for room in plan["rooms"]:
        if names is not None and room["id"] not in names:
            continue
        y = floors[room["floor"]]["y"]
        x0, z0, x1, z1 = room["rect"]
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        best = None
        for cx, cz in ((x0, z0), (x1, z0), (x1, z1), (x0, z1), (mx, z1), (mx, z0), (x0, mz), (x1, mz)):
            eye = Vector((cx + (mx - cx) * 0.12, -(cz + (mz - cz) * 0.12), y + 2.0))
            far = Vector((2 * mx - cx, -(2 * mz - cz), y + 0.9))
            free = 0
            for t in (-0.45, -0.2, 0, 0.2, 0.45):
                way = (Matrix.Rotation(t, 3, "Z") @ (far - eye)).normalized()
                hit, at, *_ = scene.ray_cast(graph, eye, way)
                free += min((at - eye).length if hit else 8, 8)
            if best is None or free > best[0]:
                best = (free, eye, far)
        ca.aim(cam, best[1], best[2], 17)
        ca.render(f"{stem}.{room['floor']}.{room['id']}.png")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    glb, blend, company = argv[:3]
    size, samples = int(argv[3]) if len(argv) > 3 else 2048, int(argv[4]) if len(argv) > 4 else 128
    plan = load(company)
    ca.new_scene("CodeArena | interior of " + company)
    interior = Interior(plan)
    kits = [interior.shell, interior.trim, interior.glass]
    shell, trim, glass = (k.batch() for k in kits)
    for part in (shell, trim):
        dress(part.data, plan.get("theme", {}).get("rooms", {}))
    # Editable parts leave the scene for the bake; the saved source has them.
    interior.add_lamps()
    placed = furnish(plan)
    ca.studio()
    for o in [o for o in bpy.context.scene.objects if o.type == "LIGHT" and o.data.type == "SUN"]:
        bpy.data.objects.remove(o, do_unlink=True)
    ca.save_blend(blend)
    for k in kits:
        for o in list(k.parts):
            bpy.data.objects.remove(o, do_unlink=True)
    scene = bpy.context.scene
    for o in (shell, trim):
        scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    stem = str(Path(glb).with_suffix(""))
    previews(plan, stem, argv[5].split(",") if len(argv) > 5 else None)
    if size == 0:  # a look at the rooms only
        return ca.report([shell, trim, glass], blend)
    bake_lightmap(shell, size, samples, stem + ".lightmap.webp")
    for o in placed:
        o.hide_render = True
    scene.collection.objects.unlink(trim)
    scene.world.light_settings.distance = 0.4
    scene.cycles.samples = 24
    ok.occlusion(trim, False)
    scene.collection.objects.unlink(shell)
    shell.data.uv_layers["UVMap"].active_render = True
    ok.export([shell, trim, glass], glb)


if __name__ == "__main__":
    main()
