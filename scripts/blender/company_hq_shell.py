"""Company Headquarters with real rooms behind its glass: the Arcade facade around an empty podium and first tower storey.

    node scripts/blender/run-blender.mjs scripts/blender/company_hq_shell.py .cache/assets/arc-company-hq-open.glb assets-src/blender/arcade/arc-company-hq-open.blend

Two nodes: `company-hq` is always drawn; `company-hq-closed` is a lit stand-in for the lobby with shut doors, drawn while
the interior is not loaded. Footprint, height and door position are those of landmark_buildings.py.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import meridian  # noqa: F401  (sets up the import path of the shared library)
import landmark_buildings as lm
from arcade_heroes import HEROES

ca = lm.ca
P = lm  # the parts of landmark_parts.py are imported there


def podium(k):
    k.vol(16, 16).solid(0, 0.3, "CA_Stone", bevel=0.03)
    for side in range(4):
        entrance = side == 0
        spans = ((-6.9, -1.37), (1.37, 6.9)) if entrance else ((-6.9, 6.9),)
        for u0, u1 in spans:
            mid, w = (u0 + u1) / 2, u1 - u0
            k.pane(side, mid, 6.88, 0.34, w, 7.46, "CA_Glass")
            bays = 2 if entrance else 6
            for i in range(bays + 1):
                k.bar(side, u0 + i * w / bays, 6.94, 0.34, 0.08, 0.14, 7.46, "CA_Paint")
            for z in (0.3, 3.76, 7.7):
                k.bar(side, mid, 6.93, z, w, 0.12, 0.08 if z != 3.76 else 0.44, "CA_Paint")
        if entrance:
            k.pane(0, 0, 6.88, 3.36, 2.74, 4.44, "CA_Glass")
            k.bar(0, 0, 6.93, 3.76, 2.74, 0.12, 0.44, "CA_Paint")
            for e in (-1.32, 1.32):
                k.bar(0, e, 7.0, 0.3, 0.14, 0.24, 3.0, "CA_Paint")
            k.bar(0, 0, 7.0, 3.2, 2.78, 0.24, 0.16, "CA_Paint")
            k.bar(0, 0, 7.4, 0.28, 3.4, 0.9, 0.075, "CA_Stone")
        for i in range(6):
            k.bar(side, -7.6 + i * 3.04, 8, 0.3, 0.62, 0.62, 7.7, "CA_Stone", bevel=0.03)
    P.canopy(k, 0, 0, 7.3, 3.5, 5.6, 0.8)
    # The band between podium and tower is a frame: stairs and lift pass through it.
    for side in range(4):
        w = 16 if side % 2 == 0 else 13.6
        k.bar(side, 0, 8, 8, w, 1.2, 1.1, "CA_Facade", bevel=0.04)
    P.glow_line(k, 7.97, -0.14)
    for side in (0, 2):
        P.sign(k, side, 0, 8, 8.55, "COMPANY HEADQUARTERS", 0.5, "CA_Ink", 0.06)


GRID = dict(post=0.5, post_mat="CA_Paint", fin=(0.12, 0.32), fin_mat="CA_Metal", slab=0.55, slab_mat="CA_Paint", inset=0.4, lit=0.3)


def hollow_storey(k, z0, z1):
    """One storey like tower_floor, without the solid core."""
    for side in range(4):
        half = k.span(side) / 2 - GRID["post"]
        P.curtain(k, side, -half, half, k.half(side) - GRID["inset"], z0, z1, 9, 1, lit=GRID["lit"], fin=GRID["fin"], fin_mat=GRID["fin_mat"],
                  slab=GRID["slab"], slab_mat=GRID["slab_mat"])
    P.corners(k, z0, z1, GRID["post"], GRID["post_mat"])


def tower(k):
    k.vol(15.4, 15.4)
    hollow_storey(k, 9.1, 12.8)
    P.tower_floor(k, 12.8, 16.5, (9, 9), 1, **GRID)
    k.vol(9.2, 15.4, 3.1, 0)
    P.tower_floor(k, 16.5, 20.2, (5, 9), 1, **{**GRID, "lit": 0.7})
    k.vol(6.4, 9.2, -4.5, -3.1)
    P.tower_floor(k, 16.5, 20.2, (4, 5), 1, **{**GRID, "lit": 0.7})


def closed(k):
    """Lit rooms one can see but not enter, the doors shut."""
    k.vol(16, 16)
    for side in range(4):
        k.pane(side, 0, 4.4, 0.32, 8.8, 7.5, "CA_WindowLit")
        k.pane(side, 0, 6.2, 3.8, 12.4, 0.36, "CA_Interior")
        k.bar(side, 0, 5.6, 0.31, 2.8, 0.6, 1.05, "CA_Stone")
        for u in (-4.6, 4.6):
            k.bar(side, u, 5.9, 0.31, 2.0, 0.8, 0.45, "CA_Banner")
    k.box("Floor", (0, 0, 0.3), (13.7, 13.7, 0.02), "CA_Stone")
    k.box("Ceiling", (0, 0, 7.75), (13.7, 13.7, 0.2), "CA_Interior")
    k.pane(0, 0, 6.9, 0.36, 2.5, 2.84, "CA_Glass")
    for e in (-1.22, 0, 1.22):
        k.bar(0, e, 6.95, 0.34, 0.08, 0.07, 2.86, "CA_Paint")
    for e in (-0.17, 0.17):
        k.bar(0, e, 7.03, 0.9, 0.04, 0.05, 1.2, "CA_Metal")


def roof(k):
    """Garden storey, upper tower and crown, as in landmark_buildings.company_hq."""
    k.box("Garden deck", (-4.6, 4.6, 16.5), (6.2, 6.2, 0.14), "CA_Wood")
    k.box("Garden ceiling", (-4.6, 4.6, 20.1), (6.2, 6.2, 0.1), "CA_Wood")
    k.box("Garden post", (-7.4, 7.4, 16.5), (0.4, 0.4, 3.7), "CA_Paint")
    P.greens(k, -7.5, -6.5, 1.8, 6.9, 16.6, 1.0)
    P.greens(k, -6.3, -1.8, 6.5, 7.5, 16.6, 1.0)
    for x, y in ((-5.2, 5.2), (-3.0, 3.6)):
        P.small_tree(k, x, y, 16.6, 3.1)
    if not k.far:
        k.box("Garden light", (-4.6, 4.6, 20.06), (4.0, 0.12, 0.04), "CA_AccentWarm")
        k.vol(15.4, 15.4)
        P.railing(k, 2, 1.6, 7.4, 7.66, 16.6)
        P.railing(k, 3, -7.4, -1.6, 7.66, 16.6)
    k.vol(15.4, 15.4)
    P.tower_floor(k, 20.2, 27.6, (9, 9), 2, **GRID)
    P.band(k, 27.6, 0.4, "CA_Facade", 0.15, 0.03)
    P.glow_line(k, 27.55, 0.12)
    for side in range(4):  # open crown
        n = 18
        for i in range(n + 1):
            k.bar(side, (i / n - 0.5) * 14.8, 7.6, 28.0, 0.14, 0.36, 1.7, "CA_Metal")
        k.bar(side, 0, 7.7, 29.7, 15.4 if side % 2 == 0 else 14.6, 0.5, 0.3, "CA_Facade")
    k.box("Plant room", (1, 1, 28.0), (6, 5, 1.6), "CA_Paint")
    for x in (-4.6, -1.9):
        P.chiller(k, x, -4.4, 28.0)


def build():
    shell = P.Block("company-hq", False, 1000 + list(lm.BUILDINGS).index("company-hq"))
    podium(shell)
    tower(shell)
    roof(shell)
    HEROES["company-hq"](shell)
    stand_in = P.Block("company-hq-closed", False, 77)
    closed(stand_in)
    return [shell, stand_in]


if __name__ == "__main__":
    glb, blend = sys.argv[sys.argv.index("--") + 1:][:2]
    ca.new_scene("Arcade | Company Headquarters, open")
    kits = build()
    ca.save_blend(blend)
    ca.studio((0, 0, 6), (13, -26, 7), 26, (1100, 760))
    ca.render(str(Path(glb).with_suffix(".png")))
    ca.export_glb([k.batch() for k in kits], glb)
