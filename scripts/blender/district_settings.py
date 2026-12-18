"""Ground and setting of one district: a static GLB in world coordinates.

    blender --background --factory-startup --python district_settings.py -- <out.glb> <out.blend> <district>

Positions come from src/features/world/config/district-settings.layout.json, which the app reads for
ground height, colliders and planting. tests/assets/district-settings.test.ts checks that both agree.
Nodes: Ground (flat paving and inlays) and Setting (everything that stands on it and casts shadows).
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import ca_lib as ca  # noqa: E402
from city_streets import Sheet, arc  # noqa: E402
from district_items import ITEMS, L  # noqa: E402
from mathutils import Matrix  # noqa: E402

PAVE, DECK = L["heights"]["paving"], L["heights"]["deck"]
TOP = PAVE + 0.008  # inlays


# ------------------------------------------------------------------ paving
def slab(sheets, rect, m=0.26):
    """Paving with a stone border, its edge standing on the grass."""
    x0, x1, z0, z1 = rect
    sheets["paving"].rect(x0 + m, x1 - m, z0 + m, z1 - m, PAVE)
    for r in ((x0, x1, z0, z0 + m), (x0, x1, z1 - m, z1), (x0, x0 + m, z0 + m, z1 - m), (x1 - m, x1, z0 + m, z1 - m)):
        sheets["stone"].rect(*r, PAVE)
    for a, b, out in (((x0, z0), (x1, z0), (0, -1)), ((x0, z1), (x1, z1), (0, 1)), ((x0, z0), (x0, z1), (-1, 0)), ((x1, z0), (x1, z1), (1, 0))):
        sheets["stone"].wall(a, b, 0, PAVE, out)


def path(sheets, spec):
    """Straight path between two points. Slightly lower than the courts it runs into."""
    ax, az, bx, bz, half = spec
    length = math.hypot(bx - ax, bz - az)
    dx, dz = (bx - ax) / length, (bz - az) / length

    def at(t, s):
        return (ax + dx * t - dz * s, az + dz * t + dx * s)
    for s0, s1, name in ((-half, -half + 0.2, "stone"), (-half + 0.2, half - 0.2, "paving"), (half - 0.2, half, "stone")):
        sheets[name].poly([at(0, s0), at(length, s0), at(length, s1), at(0, s1)], PAVE - 0.01)


def disc(sheets, spec):
    x, z, r = spec
    inner, outer = ([(x + px, z + pz) for px, pz in arc(q, 0, 360, 7.5)[:-1]] for q in (r - 0.26, r))
    sheets["paving"].poly(inner, PAVE)
    for i in range(len(inner)):
        j = (i + 1) % len(inner)
        sheets["stone"].poly([inner[i], outer[i], outer[j], inner[j]], PAVE)
        sheets["stone"].wall(outer[i], outer[j], 0, PAVE, ((outer[i][0] + outer[j][0]) / 2 - x, (outer[i][1] + outer[j][1]) / 2 - z))


def line(sheet, a, b, w, y=TOP):
    (ax, az), (bx, bz) = a, b
    length = math.hypot(bx - ax, bz - az)
    nx, nz = -(bz - az) / length * w / 2, (bx - ax) / length * w / 2
    sheet.poly([(ax + nx, az + nz), (bx + nx, bz + nz), (bx - nx, bz - nz), (ax - nx, az - nz)], y)


# ------------------------------------------------------------------ inlays: each district's own ground pattern
def inlay_tech(s):
    """Traces of a circuit board from the arrival point to the doors, the lab path and the data center."""
    routes = (
        ("paint", ((35, -38.4), (44, -38.4), (48.6, -43), (48.6, -43.9))), ("blue", ((35, -37.2), (53, -37.2), (57, -41.2), (57, -43.9))),
        ("paint", ((35, -36), (64, -36), (70, -42), (74.8, -42))), ("blue", ((36.4, -39.6), (36.4, -68.8))), ("blue", ((38.6, -39.6), (38.6, -68.8))),
        ("paint", ((81.2, -42), (92, -42))), ("paint", ((81.2, -37.2), (94, -37.2))))
    for name, route in routes:
        for a, b in zip(route, route[1:]):
            line(s[name], a, b, 0.07)
        for x, z in (route[0], route[-1]):
            s["paint"].poly([(x + px, z + pz) for px, pz in arc(0.2, 0, 360, 30)[:-1]], TOP + 0.01)
    for x0, x1, z0, z1 in L["districts"]["tech"]["lawns"]:
        e = 0.2
        s["grass"].rect(x0 + e, x1 - e, z0 + e, z1 - e, PAVE - 0.02)
        for r in ((x0, x1, z0, z0 + e), (x0, x1, z1 - e, z1), (x0, x0 + e, z0 + e, z1 - e), (x1 - e, x1, z0 + e, z1 - e)):
            s["stone"].rect(*r, PAVE)


def inlay_learning(s):
    """Ruled notebook lines and a margin."""
    for i in range(12):
        z = -46 - i * 1.2
        line(s["stone"], (-45.8, z), (-29.8, z), 0.06)
    line(s["warm"], (-44.8, -45), (-44.8, -60), 0.05, TOP + 0.002)


def inlay_competition(s):
    """Track lanes around the arena and a chequered line at its approach."""
    cx, cz = -60, 58
    for r, w in ((14.4, 0.5), (17.6, 0.12), (19.2, 0.12), (20.8, 0.12)):
        pts = [(cx + x, cz + z) for x, z in arc(r, 0, 360, 4)]
        for a, b in zip(pts, pts[1:]):
            if all(-75.6 < x < -46.8 and 31.4 < z < 70.7 for x, z in (a, b)):
                line(s["stone"], a, b, w)
    for i in range(16):
        for j in range(3):
            if (i + j) % 2 == 0:
                s["marking"].rect(-64 + i * 0.5, -63.5 + i * 0.5, 40.4 + j * 0.5, 40.9 + j * 0.5, TOP + 0.003)


def inlay_company(s):
    """Calm stone grid and a light line along the pool to the front of the headquarters."""
    for x in (49.2, 56, 62):
        line(s["stone"], (x, 37), (x, 46.8), 0.3)
    for z in (40.2, 44.2):
        for x0, x1 in ((42, 49.05), (49.35, 55.85), (56.15, 61.85), (62.15, 68.2)):
            line(s["stone"], (x0, z), (x1, z), 0.3)
    line(s["warm"], (48.5, 37.2), (48.5, 67), 0.05, TOP + 0.002)


def inlay_market(s):
    """Stone bands that mark each stall's place."""
    for side in (-1, 1):
        for i in range(5):
            z = 44.2 + i * 6
            s["stone"].rect(min(side * 8.3, side * 15.5), max(side * 8.3, side * 15.5), z - 0.2, z + 0.2, TOP)


INLAYS = {"tech": inlay_tech, "learning": inlay_learning, "competition": inlay_competition, "company": inlay_company, "marketplace": inlay_market}
SHEETS = {"paving": "CA_Paving", "stone": "CA_Stone", "grass": "CA_Grass", "paint": "CA_Paint", "blue": "CA_AccentBlue",
          "warm": "CA_AccentWarm", "marking": "CA_Marking"}


def ground(kit, name):
    district = L["districts"][name]
    sheets = {key: Sheet(kit, key, mat) for key, mat in SHEETS.items()}
    for rect in district["paving"]:
        slab(sheets, rect)
    for spec in district["paths"]:
        path(sheets, spec)
    for spec in district["discs"]:
        disc(sheets, spec)
    INLAYS[name](sheets)
    for sheet in sheets.values():
        sheet.done()


# ------------------------------------------------------------------ setting
def base_height(name, z):
    if name == "central-plaza":
        return DECK
    return 0.12 if name == "marketplace" and z > 78 else PAVE  # the market square is street paving


def setting(kit, name):
    for index, item in enumerate(L["districts"][name]["items"]):
        start = len(kit.parts)
        ITEMS[item["type"]](kit, random.Random(index * 17 + 3), item)
        x, z = item["at"]
        move = Matrix.Translation((x, -z, base_height(name, z))) @ Matrix.Rotation(math.radians(item["face"]), 4, "Z")
        ca.bpy.context.view_layer.update()
        for part in kit.parts[start:]:
            part.matrix_world = move @ part.matrix_world


def build(name):
    ca.new_scene("CodeArena | District " + name)
    kits = []
    if L["districts"][name]["paving"]:
        kits.append(ca.Kit("Ground"))
        ground(kits[-1], name)
    kits.append(ca.Kit("Setting"))
    setting(kits[-1], name)
    return kits


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(argv) != 3 or argv[2] not in L["districts"]:
        raise SystemExit("usage: blender --background --python district_settings.py -- <out.glb> <out.blend> <district>")
    built = build(argv[2])
    ca.save_blend(argv[1])
    ca.export_glb([k.batch() for k in built], argv[0])
