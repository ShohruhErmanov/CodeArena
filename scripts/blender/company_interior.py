"""Rooms of a company building, built from its layout file, with the light baked into one map.

    node scripts/blender/run-blender.mjs scripts/blender/company_interior.py <out.glb> <out.blend> <company-id> [size] [samples]

Reads src/features/company-interiors/data/<company-id>.layout.json, the same file the app uses for collision, doors and
furniture. Writes three nodes: `shell` (floors, walls, stairs; second UV set for the lightmap), `trim` (frames, rails,
slats, lights; occlusion as vertex colour) and `glass`; and <out>.lightmap.webp next to the GLB. The furniture from
office_kit.py stands in the scene while the light is baked, so its shadows are in the map, but it is not exported.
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


class Interior:
    def __init__(self, plan):
        self.plan = plan
        self.floors = plan["floors"]
        self.by_id = {f["id"]: f for f in self.floors}
        self.shell, self.trim, self.glass = ca.Kit("shell"), ca.Kit("trim"), ca.Kit("glass")
        self.lamps = []
        s, l = plan["stairs"], plan["lift"]
        self.stair_hole = (s["x"][0] - 0.05, s["z"][0] - 0.05, s["x"][2] + 0.03, s["z"][2])
        cx, w = l["center"][0], l["shaft"][0] / 2 + 0.07
        self.lift_hole = (cx - w, -6.78, cx + w, l["frontZ"])
        self.slabs()
        self.walls()
        self.stairs()
        self.lift()
        self.lights()

    # -------------------------------------------------------------- floors and ceilings
    def slabs(self):
        for i, f in enumerate(self.floors):
            holes = [] if i == 0 else [self.stair_hole, (*self.lift_hole[:1], -6.7 if i == 2 else -6.78, *self.lift_hole[2:])]
            self.plate(f, f["half"], f["y"], holes, up=True)
            above = self.floors[i + 1] if i + 1 < len(self.floors) else None
            if above:
                lower = [self.stair_hole, self.lift_hole]
                self.plate(f, f["half"], f["ceiling"], lower, up=False)
                # Edges of the openings, and of the slab behind the facade glass.
                for x0, z0, x1, z1 in holes_of(above, self):
                    a, b = f["ceiling"], above["y"]
                    quad(self.shell, [(x0, a, z1), (x1, a, z1), (x1, b, z1), (x0, b, z1)][::-1], "CA_Wall")
                    quad(self.shell, [(x1, a, z0), (x1, a, z1), (x1, b, z1), (x1, b, z0)], "CA_Wall")
                    quad(self.shell, [(x0, a, z1), (x0, a, z0), (x0, b, z0), (x0, b, z1)], "CA_Wall")
                    quad(self.shell, [(x0, a, z0), (x1, a, z0), (x1, b, z0), (x0, b, z0)], "CA_Wall")
                h, top = f["half"], min(above["y"], 8.0)
                for s in (-1, 1):
                    block(self.trim, -h, h, min(s * h, s * (h + 0.02)), max(s * h, s * (h + 0.02)), f["ceiling"], top, "CA_Paint")
                    block(self.trim, min(s * h, s * (h + 0.02)), max(s * h, s * (h + 0.02)), -h, h, f["ceiling"], top, "CA_Paint")
            else:
                self.plate(f, f["half"], f["ceiling"], [], up=False)

    def plate(self, floor, half, y, holes, up):
        """One flat surface with openings, split by room so each room has its own floor."""
        rooms = [r for r in self.plan["rooms"] if r["floor"] == floor["id"]] if up else []
        xs, zs = {-half, half}, {-half, half}
        for x0, z0, x1, z1 in [*holes, *(r["rect"] for r in rooms)]:
            xs |= {max(-half, x0), min(half, x1)}
            zs |= {max(-half, z0), min(half, z1)}
        xs, zs = sorted(xs), sorted(zs)
        cells = {}
        for i in range(len(xs) - 1):
            for j in range(len(zs) - 1):
                x, z = (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2
                if any(a < x < c and b < z < d for a, b, c, d in holes):
                    continue
                mat = "CA_Wall"
                if up:
                    room = next((r for r in rooms if r["rect"][0] < x < r["rect"][2] and r["rect"][1] < z < r["rect"][3]), None)
                    mat = (room or {}).get("finish", floor["finish"])
                cells.setdefault(mat, []).append((i, j))
        n = len(zs)
        for mat, list_ in cells.items():
            used, verts, faces = {}, [], []

            def at(i, j):
                if (i, j) not in used:
                    used[(i, j)] = len(verts)
                    verts.append((xs[i], -zs[j], y))
                return used[(i, j)]
            for i, j in list_:
                ring = (at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j))
                faces.append(ring if up else ring[::-1])
            self.shell.mesh("Plate", verts, faces, mat)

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

    def wall_solid(self, along_x, a, b, c, y0, y1, doors, mat="CA_Wall"):
        block(self.shell, *self.rect(along_x, a, b, c, T), y0, y1, mat)
        block(self.trim, *self.rect(along_x, a, b, c, T + 0.024), y0, y0 + 0.08, "CA_Paint")

    def wall_timber(self, along_x, a, b, c, y0, y1, doors):
        block(self.shell, *self.rect(along_x, a, b, c, T - 0.03), y0, y1, "CA_Walnut")
        n = max(2, round((b - a) / 0.09))
        for i in range(n):
            u = a + (i + 0.5) * (b - a) / n
            for s in (-1, 1):
                e0, e1 = c + s * (T / 2 - 0.016), c + s * (T / 2 + 0.012)
                self.slat(along_x, u, e0, e1, y0 + 0.01, y1 - 0.01)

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
        # The wall behind the glass where the stairs pass the band between podium and tower.
        lo, hi = self.floors[1]["ceiling"], self.floors[2]["y"]
        x0, z0, x1, z1 = self.stair_hole
        quad(self.shell, [(x0, lo, z1), (x0, lo, z0), (x0, hi, z0), (x0, hi, z1)], "CA_Wall")
        quad(self.shell, [(x0, lo, z0), (x1, lo, z0), (x1, hi, z0), (x0, hi, z0)], "CA_Wall")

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
        left, right = -3.87, -1.83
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
                    if f is not self.floors[-1] and any(a - 0.3 < x < c + 0.3 and b - 0.3 < z < d + 0.3 for a, b, c, d in (self.stair_hole, self.lift_hole)):
                        continue
                    if any(it["piece"] in ("ceiling-slats", "linear-pendant") and it["floor"] == r["floor"] and abs(it["at"][0] - x) < 1.0 and abs(it["at"][1] - z) < 1.6 for it in self.plan["items"]):
                        continue
                    y = f["ceiling"]
                    block(self.trim, x - 0.62, x + 0.62, z - 0.12, z + 0.12, y - 0.012, y + 0.01, "CA_Plastic")
                    block(self.trim, x - 0.59, x + 0.59, z - 0.09, z + 0.09, y - 0.016, y, "CA_LightPanel")
                    self.lamps.append((x, z, y - 0.03, 1.18, 0.18, 34 * r["light"]))
        for it in self.plan["items"]:
            f = self.by_id[it["floor"]]
            if it["piece"] == "linear-pendant":
                turned = it.get("rot", 0) % 180 == 90
                self.lamps.append((it["at"][0], it["at"][1], f["y"] + it["y"] - 0.8, 3.0 if turned else 0.06, 0.06 if turned else 3.0, 62))
            elif it["piece"] == "pendant":
                self.lamps.append((it["at"][0], it["at"][1], f["y"] + it["y"] - 1.13, 0.2, 0.2, 13))

    def add_lamps(self):
        for x, z, y, w, d, watts in self.lamps:
            data = bpy.data.lights.new("Panel", "AREA")
            data.shape, data.size, data.size_y, data.energy, data.color = "RECTANGLE", w, d, watts, (1.0, 0.93, 0.83)
            obj = bpy.data.objects.new("Panel", data)
            obj.location = (x, -z, y)
            bpy.context.scene.collection.objects.link(obj)


def holes_of(above, interior):
    third = above is interior.floors[-1]
    return [interior.stair_hole, (interior.lift_hole[0], -6.7 if third else -6.78, *interior.lift_hole[2:])]


# ------------------------------------------------------------------ furnishing for the bake
def furnish(plan):
    pieces = {o.name: o for o in ok.build()}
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


VIEWS = {
    "reception": ((0.3, 2.0, 6.4), (0, 1.5, -1), 20), "lounge": ((2.4, 2.1, -1.4), (6, 0.9, 3.5), 19), "servers": ((5.6, 2.1, -2.8), (0.5, 1.4, -5.6), 20),
    "workspace": ((-6.3, 6.1, 6.0), (3, 4.9, 1.2), 19), "meeting": ((6.4, 6.1, -2.4), (3.2, 5.2, -5), 18), "ceo": ((1.9, 10.9, 6.8), (6, 9.9, 3), 18), "stairs": ((-2.2, 6.0, 0.8), (-5.6, 5.0, -3.6), 20),
}


def previews(stem, names):
    scene = ok.cycles(24)
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 960, 560
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.3
    cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    for name in names:
        (x, y, z), (tx, ty, tz), lens = VIEWS[name]
        ca.aim(cam, (x, -z, y), (tx, -tz, ty), lens)
        cam.data.clip_start = 0.05
        ca.render(f"{stem}.{name}.png")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    glb, blend, company = argv[:3]
    size, samples = int(argv[3]) if len(argv) > 3 else 2048, int(argv[4]) if len(argv) > 4 else 128
    plan = load(company)
    ca.new_scene("CodeArena | interior of " + company)
    interior = Interior(plan)
    kits = [interior.shell, interior.trim, interior.glass]
    shell, trim, glass = (k.batch() for k in kits)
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
    names = argv[5].split(",") if len(argv) > 5 else list(VIEWS)
    previews(stem, [n for n in names if n in VIEWS])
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
