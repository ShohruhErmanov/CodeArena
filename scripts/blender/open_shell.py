"""A city building whose rooms can be entered: its facade with the room volumes cut out.

    node scripts/blender/run-blender.mjs scripts/blender/open_shell.py .cache/assets/open/<id>.glb assets-src/blender/open/<id>.blend <building-id>

Builds the finished facade (landmark_buildings.py plus arcade_heroes.py) and cuts it along the storeys, shafts and the
doorway of src/features/company-interiors/data/<id>.layout.json. Two nodes: `<id>` is always drawn; `<id>-closed` is all
that was inside the cuts (lit stand-in rooms, shut doors, solid cores) and is drawn while the interior is not loaded, so
both together are the facade as it was. Company Headquarters has a script of its own (company_hq_shell.py).
"""
import json
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import meridian  # noqa: F401  (sets up the import path of the shared library)
import landmark_buildings as lm
from arcade_heroes import HEROES
from company_interior import load, rect_of

ca = lm.ca
DOOR_HEIGHT = 2.86


class Volume:
    """An upright box in Blender coordinates, optionally turned about the origin."""

    def __init__(self, x0, x1, y0, y1, z0, z1, turn=0.0):
        self.low, self.high, self.c, self.s = (x0, y0, z0), (x1, y1, z1), math.cos(turn), math.sin(turn)

    def local(self, p):
        return (p[0] * self.c + p[1] * self.s, -p[0] * self.s + p[1] * self.c, p[2])

    def split(self, poly):
        """Corners are (position, normal, uv). Returns the pieces outside and the piece inside, if any."""
        at = [self.local(v[0]) for v in poly]
        for i in range(3):
            if max(p[i] for p in at) <= self.low[i] + 1e-5 or min(p[i] for p in at) >= self.high[i] - 1e-5:
                return [poly], None
        outside = []
        for i in range(3):
            for limit, sign in ((self.low[i], 1), (self.high[i], -1)):
                far, near = [], []
                for v, w in zip(poly, poly[1:] + poly[:1]):
                    a, b = (sign * (self.local(p[0])[i] - limit) for p in (v, w))
                    (near if a >= 0 else far).append(v)
                    if a * b < 0:
                        t = a / (a - b)
                        cut = tuple(tuple(m + (n - m) * t for m, n in zip(j, k)) for j, k in zip(v, w))
                        near.append(cut)
                        far.append(cut)
                if len(far) >= 3:
                    outside.append(far)
                if len(near) < 3:
                    return outside, None
                poly = near
        return outside, poly


def openings(plan, i):
    """Same rule as Interior.openings in company_interior.py."""
    floor, s, l = plan["floors"][i], plan.get("stairs"), plan.get("lift")
    holes = [tuple(v) for v in floor.get("voids", [])]
    if s and any(f["to"] == floor["id"] for f in s["flights"]):
        holes.append((s["x"][0], s["z"][0], s["x"][2], s["z"][2]))
    if l:
        cx, w = l["center"][0], l["shaft"][0] / 2 + 0.07
        holes.append((cx - w, l["back"], cx + w, l["frontZ"]))
    return holes


def volumes(plan):
    found = []

    def add(rect, z0, z1, grow=0.0):
        x0, s0, x1, s1 = rect
        found.append(Volume(x0 - grow, x1 + grow, -s1 - grow, -s0 + grow, z0, z1))
    floors = plan["floors"]
    for i, f in enumerate(floors):
        y0, y1 = f["y"] - 0.06, f["ceiling"] + 0.06
        if "round" in f:
            if "porch" in f:
                add(f["porch"], y0, y1, 0.12)
        else:
            add(rect_of(f), y0, y1, 0.12)
        if i + 1 < len(floors):
            for hole in openings(plan, i + 1):
                add(hole, f["ceiling"], floors[i + 1]["y"], 0.06)
    door, ground = plan["entrance"], floors[0]["y"]
    low = 0.0 if plan["buildingId"] == "coding-arena" else ground + 0.025  # its hall stands higher than the old doors
    found.append(Volume(-1.25, 1.25, -door["z"] - 0.6, -door["z"] + 0.6, low, ground + DOOR_HEIGHT))
    if plan["buildingId"] == "coding-arena":
        # The blocks behind the two gates reach into the hall.
        for gate in (0, 1.467):
            found.append(Volume(-3.7, 3.7, -11.12, -9.9, 0.4, 5.95, gate * math.pi / 2))
    return found


def cut(obj, plan):
    """Shares the triangles of a batched object between the part that stays and the part that goes when one enters."""
    mesh, boxes = obj.data, volumes(plan)
    uv = mesh.uv_layers.active.data
    normals = mesh.corner_normals
    stay, go = [], []
    for tri in mesh.polygons:
        poly = [(tuple(mesh.vertices[mesh.loops[i].vertex_index].co), tuple(normals[i].vector), tuple(uv[i].uv)) for i in tri.loop_indices]
        pieces = [poly]
        for box in boxes:
            rest = []
            for piece in pieces:
                outside, inside = box.split(piece)
                rest += outside
                if inside:
                    go.append((tri.material_index, inside))
            pieces = rest
        # Untouched triangles are kept whole.
        stay += [(tri.material_index, p) for p in pieces]
    return [rebuild(name, mesh.materials, part) for name, part in ((plan["buildingId"], stay), (plan["buildingId"] + "-closed", go))]


def rebuild(name, materials, polys):
    verts, index, faces, uvs, normals, slots = [], {}, [], [], [], []
    used = sorted({m for m, _ in polys})
    for m, poly in polys:
        ids = []
        for p, n, t in poly:
            # Two-sided cloth is two faces back to back: they need corners of their own, or Blender drops one of them.
            key = (m, *(round(c, 4) for c in p), *(round(c, 2) for c in n))
            if key not in index:
                index[key] = len(verts)
                verts.append(p)
            ids.append(index[key])
        for k in range(1, len(poly) - 1):
            tri = (0, k, k + 1)
            if len({ids[c] for c in tri}) < 3:
                continue
            a, b, c = (verts[ids[j]] for j in tri)
            u, v = [b[j] - a[j] for j in range(3)], [c[j] - a[j] for j in range(3)]
            area = math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
            if area < 2e-5:
                continue
            faces.append([ids[j] for j in tri])
            slots.append(used.index(m))
            for j in tri:
                uvs += poly[j][2]
                normals.append(poly[j][1])
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    for m in used:
        data.materials.append(materials[m])
    if len(data.polygons) != len(faces):
        raise RuntimeError(name + ": faces were lost")
    data.polygons.foreach_set("material_index", slots)
    data.polygons.foreach_set("use_smooth", [True] * len(faces))
    data.uv_layers.new(name="UVMap").data.foreach_set("uv", uvs)
    data.update()
    data.normals_split_custom_set(normals)
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old)
    return bpy.data.objects.new(name, data)


def doorway(k, plan):
    """The frame the glass leaves swing in, a threshold, and the steps where the hall is higher than the street."""
    door, y = plan["entrance"], plan["floors"][0]["y"]
    out = door["z"] + 0.1
    for e in (-1.32, 1.32):
        k.bar(0, e, out, y - 0.02, 0.14, 0.24, DOOR_HEIGHT + 0.02, "CA_Paint")
    k.bar(0, 0, out, y + DOOR_HEIGHT, 2.78, 0.24, 0.16, "CA_Paint")
    if plan["buildingId"] == "coding-arena":
        low = 0
        for rect, top in ((a["rect"], a["y"]) for a in plan["apron"]):
            x0, z0, x1, z1 = rect
            k.box("Step", ((x0 + x1) / 2, -(z0 + z1) / 2, low), (x1 - x0, z1 - z0, top), "CA_Stone", bevel=0.02, segments=1)
        k.bar(0, 0, 12.32, 0, 5.8, 0.3, y - 0.02, "CA_Stone")
    else:
        k.bar(0, 0, out, max(0, y - 0.08), 2.5, 0.6, 0.095, "CA_Stone")


def build(name):
    plan = load(name)
    k = lm.build(name)
    if name in HEROES:
        HEROES[name](k)
    frame = lm.Block(name + " doorway", False, 5)
    doorway(frame, plan)
    return plan, k, frame


def main():
    glb, blend, name = sys.argv[sys.argv.index("--") + 1:][:3]
    ca.new_scene("CodeArena | " + name + ", open")
    plan, k, frame = build(name)
    ca.save_blend(blend)
    whole, extra = k.batch(), frame.batch()
    stay, go = cut(whole, plan)
    scene = bpy.context.scene
    for part in (*k.parts, *frame.parts):
        part.hide_render = True
    for o in (stay, extra):
        scene.collection.objects.link(o)
    lo, hi = ([f(v.co[i] for v in stay.data.vertices) for i in range(3)] for f in (min, max))
    z = plan["entrance"]["z"]
    ca.studio((0, 0, min(hi[2] / 2, 7)), (max(13, hi[0] * 1.2), -z - 17 - hi[2] * 0.12, 6), 24, (1000, 680))
    ca.render(str(Path(glb).with_suffix(".png")))
    # One object per node: the frame joins the part that stays.
    for o in scene.objects:
        o.select_set(o in (stay, extra))
    bpy.context.view_layer.objects.active = stay
    bpy.ops.object.join()
    stay.name = stay.data.name = name
    scene.collection.objects.unlink(stay)
    ca.export_glb([stay, go], glb)


if __name__ == "__main__":
    main()
