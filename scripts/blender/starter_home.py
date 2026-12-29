"""Furniture of the starter home: the one-room flat every new developer begins in. One named node per piece.

    node scripts/blender/run-blender.mjs scripts/blender/starter_home.py .cache/assets/starter-home.glb assets-src/blender/starter-home.blend

Blender metres, front faces -Y (three.js +Z), origin on the floor under the middle; hanging pieces hang from z = 0.
Everything is modelled here. Colour times baked ambient occlusion is written into the vertices, so the file needs three
materials (SH_Body, SH_Metal, SH_Wood) and OF_Glow, whose lamps the app switches. `surface:<name>` quads carry the maps
of the floor and the walls, which are the project's own tiling textures (public/assets/3d/textures).
Sizes of what stands on the floor are repeated in src/features/interiors/pieceSizes.ts; tests/assets/offices.test.ts compares them.
"""
import math
import random
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import ca_lib as ca
import office_kit as kit

PIECES, HANGING = {}, set()
OAK, WALNUT = "CA_Oak", "CA_Walnut"
WOODS = {OAK: "#cda274", WALNUT: "#8a6248"}
WOOD_TILE, WOOD_MEAN = ca.LIBRARY["surfaces"]["wood"]["tile"], ca.LIBRARY["surfaces"]["wood"]["mean"]


def paint(color, metal=False, glow=False):
    """A plain colour, by name so that ca_lib finds it again."""
    name = ("Metal " if metal else "Glow " if glow else "Paint ") + color
    if name not in bpy.data.materials:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        p.inputs["Base Color"].default_value = ca.rgb(color)
        p.inputs["Roughness"].default_value = 0.35 if metal else 0.75
        p.inputs["Metallic"].default_value = 0.8 if metal else 0
        if glow:
            p.inputs["Emission Color"].default_value = ca.rgb(color)
            p.inputs["Emission Strength"].default_value = 2
        m["color"] = color
    return name


def piece(name, hanging=False):
    def wrap(fn):
        PIECES[name] = fn
        if hanging:
            HANGING.add(name)
        return fn
    return wrap


b, soft, tube = kit.b, kit.soft, lambda k, a, c, r, mat, **kw: k.tube("Tube", a, c, r, mat, **kw)
WHITE, INK, STEEL, GREY = "#ece9e2", "#23272e", "#aeb6bf", "#7d858f"


# ------------------------------------------------------------------ sleeping
@piece("bed")
def bed(k):
    w, d = 1.4, 2.1
    b(k, 0, 0, 0.12, w, d, 0.16, OAK, 0.012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b(k, sx * (w / 2 - 0.08), sy * (d / 2 - 0.1), 0, 0.07, 0.07, 0.13, WALNUT)
    b(k, 0, d / 2 - 0.03, 0.12, w, 0.06, 0.83, OAK, 0.014)
    soft(k, 0, -0.03, 0.27, w - 0.06, d - 0.12, 0.2, paint(WHITE), 0.06)
    # Duvet turned back at the pillows, hanging a little over the sides.
    soft(k, 0, -0.33, 0.36, w + 0.0, d - 0.72, 0.16, paint("#4d6c8c"), 0.07)
    soft(k, 0, 0.36, 0.42, w - 0.01, 0.24, 0.13, paint("#dfe6ec"), 0.055)
    soft(k, 0, -0.72, 0.5, w - 0.01, 0.42, 0.045, paint("#c98f4e"), 0.02)
    for s in (-1, 1):
        kit.tip(soft(k, s * 0.33, 0.76, 0.47, 0.58, 0.36, 0.13, paint("#f4f2ec"), 0.06), (s * 0.33, 0.76, 0.5), 0.22)


@piece("nightstand")
def nightstand(k):
    b(k, 0, 0, 0.12, 0.45, 0.42, 0.38, OAK, 0.008)
    for z in (0.15, 0.33):
        b(k, 0, -0.205, z, 0.4, 0.02, 0.15, paint(WHITE), 0.004)
        tube(k, (-0.05, -0.222, z + 0.075), (0.05, -0.222, z + 0.075), 0.006, paint(GREY, True), sides=6)
    kit.legs4(k, 0.36, 0.33, 0.13, 0.018, WALNUT)


@piece("night-lamp")
def night_lamp(k):
    k.lathe("Foot", [(0, 0), (0.07, 0), (0.075, 0.012), (0.03, 0.05), (0.045, 0.11), (0.012, 0.17), (0.012, 0.2), (0, 0.2)], paint("#b9694a"), sides=16)
    k.lathe("Shade", [(0.12, 0.17), (0.085, 0.33)], paint("#ffe9c8", glow=True), sides=20)
    k.lathe("Top", [(0.085, 0.33), (0, 0.33)], paint("#ffe9c8", glow=True), sides=20)


@piece("wardrobe")
def wardrobe(k):
    w, d, h = 1.2, 0.6, 2.0
    b(k, 0, 0.01, 0.06, w, d - 0.02, h - 0.06, paint(WHITE), 0.006)
    b(k, 0, 0.03, 0, w - 0.04, d - 0.1, 0.07, paint(INK))
    for s in (-1, 1):
        b(k, s * 0.299, -d / 2 + 0.01, 0.42, 0.59, 0.02, h - 0.44, OAK, 0.004)
        b(k, s * 0.299, -d / 2 + 0.01, 0.07, 0.59, 0.02, 0.34, OAK, 0.004)
        tube(k, (s * 0.05, -d / 2 - 0.012, 1.0), (s * 0.05, -d / 2 - 0.012, 1.3), 0.007, paint(INK, True), sides=6)
        tube(k, (s * 0.299 - 0.08, -d / 2 - 0.012, 0.33), (s * 0.299 + 0.08, -d / 2 - 0.012, 0.33), 0.007, paint(INK, True), sides=6)


# ------------------------------------------------------------------ working
@piece("home-desk")
def home_desk(k):
    b(k, 0, 0, 0.705, 1.6, 0.75, 0.035, OAK, 0.008)
    b(k, -0.56, 0.02, 0.1, 0.42, 0.62, 0.6, paint(WHITE), 0.006)
    for i in range(3):
        b(k, -0.56, -0.3, 0.115 + i * 0.195, 0.39, 0.02, 0.18, paint("#e2ded5"), 0.004)
        b(k, -0.56, -0.314, 0.26 + i * 0.195, 0.12, 0.012, 0.012, paint(INK, True))
    b(k, -0.56, 0.02, 0, 0.36, 0.5, 0.1, paint(INK))
    for y in (-0.3, 0.3):
        tube(k, (0.72, y, 0), (0.72, y, 0.71), 0.02, paint(INK, True), sides=8)
    b(k, 0.72, 0, 0.0, 0.04, 0.64, 0.025, paint(INK, True))
    b(k, 0.16, 0.31, 0.42, 1.1, 0.02, 0.28, paint("#e2ded5"))


@piece("home-chair")
def home_chair(k):
    kit.castors(k, 0.27, mat=paint(INK))
    tube(k, (0, 0, 0.09), (0, 0, 0.42), 0.024, paint(STEEL, True), sides=10)
    soft(k, 0, 0, 0.42, 0.48, 0.46, 0.08, paint("#3f5f7d"), 0.035)
    kit.tip(soft(k, 0, 0.225, 0.58, 0.44, 0.06, 0.4, paint("#3f5f7d"), 0.028), (0, 0.22, 0.6), -0.12)
    for z in (0.44, 0.6):
        b(k, 0, 0.25, z, 0.06, 0.02, 0.18, paint(INK))
    for s in (-1, 1):
        tube(k, (s * 0.25, 0.04, 0.46), (s * 0.27, 0.04, 0.64), 0.013, paint(INK), sides=6)
        soft(k, s * 0.27, -0.02, 0.64, 0.055, 0.25, 0.028, paint(INK), 0.012)


@piece("monitor")
def monitor(k):
    # The picture hangs 1.2 cm in front of the middle, 74 by 40 cm, 29.2 cm above the desk (MONITOR_GLASS in layout.ts).
    b(k, 0, 0.006, 0.08, 0.768, 0.032, 0.424, paint("#1a1d22"), 0.006)
    b(k, 0, 0.04, 0.19, 0.3, 0.04, 0.2, paint("#1a1d22"), 0.012)
    kit.tip(b(k, 0, 0.075, 0.0, 0.06, 0.02, 0.32, paint(STEEL, True), 0.004), (0, 0.075, 0.0), 0.06)
    b(k, 0, 0.05, 0, 0.26, 0.19, 0.012, paint(STEEL, True), 0.005)


@piece("computer")
def computer(k):
    # Front to -Y: a panel with slots, a lit button and two sockets.
    for sx in (-1, 1):
        for sy in (-1, 1):
            b(k, sx * 0.075, sy * 0.17, 0, 0.03, 0.05, 0.016, paint(INK))
    b(k, 0, 0.01, 0.015, 0.2, 0.42, 0.42, paint("#23272e"), 0.006)
    b(k, 0, -0.205, 0.02, 0.192, 0.02, 0.41, paint("#30363f"), 0.005)
    for i in range(7):
        b(k, 0, -0.217, 0.06 + i * 0.03, 0.14, 0.006, 0.01, paint("#14171b"))
    b(k, 0.06, -0.217, 0.375, 0.02, 0.006, 0.02, paint("#7dc8ff", glow=True))
    for x in (-0.07, -0.035):
        b(k, x, -0.217, 0.38, 0.018, 0.006, 0.01, paint("#0b0d10"))


@piece("keyboard")
def keyboard(k):
    b(k, 0, 0, 0, 0.44, 0.145, 0.014, paint("#d9dcdf"), 0.005)
    for row in range(5):
        y = 0.052 - row * 0.026
        n = 14 if row else 13
        if row == 4:
            for x, w in ((-0.165, 0.08), (-0.02, 0.18), (0.13, 0.08)):
                b(k, x, y, 0.013, w, 0.021, 0.007, paint("#f6f6f4"))
            continue
        for i in range(n):
            b(k, -0.2 + i * 0.4 / (n - 1), y, 0.013, 0.025, 0.021, 0.007, paint("#c98f4e" if row == 0 and i == 0 else "#f6f6f4"))


@piece("mouse")
def mouse(k):
    soft(k, 0, 0, 0, 0.062, 0.108, 0.034, paint("#f1f1ee"), 0.016)
    b(k, 0, -0.03, 0.031, 0.006, 0.022, 0.005, paint(INK))


@piece("router")
def router(k):
    b(k, 0, 0, 0, 0.24, 0.13, 0.032, paint("#2b3038"), 0.01)
    for x in (-0.09, 0.09):
        kit.tip(tube(k, (x, 0.05, 0.02), (x, 0.05, 0.2), 0.007, paint("#2b3038"), sides=6), (x, 0.05, 0.02), 0.16 if x > 0 else -0.16, "Y")
    for i in range(4):
        b(k, -0.045 + i * 0.03, -0.0655, 0.013, 0.009, 0.004, 0.007, paint("#7dffb2", glow=True))


@piece("desk-lamp")
def desk_lamp(k):
    k.lathe("Foot", [(0, 0), (0.08, 0), (0.08, 0.018), (0.015, 0.024), (0, 0.024)], paint(INK, True), sides=18)
    tube(k, (0, 0, 0.02), (0, 0.09, 0.26), 0.008, paint(INK, True), sides=6)
    tube(k, (0, 0.09, 0.26), (0, -0.08, 0.42), 0.008, paint(INK, True), sides=6)
    kit.tip(k.lathe("Shade", [(0.075, 0), (0.05, 0.07), (0.018, 0.1), (0, 0.1)], paint("#c98f4e"), center=(0, -0.09, 0.35), sides=18), (0, -0.09, 0.4), -0.35)
    kit.tip(k.lathe("Bulb", [(0, 0.012), (0.066, 0.014)], paint("#fff1da", glow=True), center=(0, -0.09, 0.35), sides=18), (0, -0.09, 0.4), -0.35)


@piece("cup")
def cup(k):
    k.lathe("Cup", [(0, 0), (0.034, 0), (0.04, 0.095), (0.035, 0.095), (0.031, 0.01), (0, 0.01)], paint("#c9563c"), sides=16)
    k.lathe("Coffee", [(0.034, 0.078), (0, 0.078)], paint("#3b2417"), sides=16)
    for i in range(4):
        a0, a1 = (-1.2 + i * 0.6), (-1.2 + (i + 1) * 0.6)
        tube(k, (0.036 + 0.03 * math.cos(a0), 0, 0.05 + 0.03 * math.sin(a0)), (0.036 + 0.03 * math.cos(a1), 0, 0.05 + 0.03 * math.sin(a1)), 0.005, paint("#c9563c"), sides=5)


# ------------------------------------------------------------------ living
@piece("bookcase")
def bookcase(k):
    w, d, h, rng = 0.8, 0.3, 1.8, random.Random(7)
    for s in (-1, 1):
        b(k, s * (w / 2 - 0.011), 0, 0, 0.022, d, h, OAK, 0.003)
    b(k, 0, d / 2 - 0.005, 0, w, 0.01, h, paint("#d8cdbb"))
    levels = [0.05, 0.42, 0.78, 1.12, 1.45, h - 0.022]
    for z in levels:
        b(k, 0, 0, z, w - 0.04, d - 0.01, 0.022, OAK, 0.003)
    colors = ("#4d6c8c", "#b9694a", "#e0c069", "#5c7f63", "#ece9e2", "#6d5a7c", "#2f3b4c")
    for z, fill in zip(levels[1:5], (0.85, 0.55, 0.7, 0.4)):
        x = -w / 2 + 0.035
        while x < -w / 2 + 0.035 + (w - 0.07) * fill:
            t, tall = rng.uniform(0.018, 0.045), rng.uniform(0.17, 0.25)
            b(k, x + t / 2, -0.01, z + 0.022, t - 0.002, rng.uniform(0.15, 0.2), tall, paint(rng.choice(colors)))
            x += t
    for x in (-0.19, 0.19):
        b(k, x, -0.01, 0.075, 0.34, 0.25, 0.24, paint("#a88f6c"), 0.012)
        b(k, x, -0.137, 0.21, 0.09, 0.006, 0.03, paint(INK))
    k.lathe("Vase", [(0, 0), (0.045, 0), (0.07, 0.07), (0.03, 0.15), (0.035, 0.17)], paint("#5c7f63"), center=(0.24, 0, levels[4] + 0.022), sides=14)


@piece("kitchenette")
def kitchenette(k):
    w, d = 1.6, 0.6
    b(k, 0, 0.02, 0.08, w, d - 0.04, 0.8, paint(WHITE), 0.004)
    b(k, 0, 0.05, 0, w - 0.02, d - 0.12, 0.08, paint(INK))
    b(k, 0, 0, 0.88, w, d, 0.035, WALNUT, 0.006)
    for i, x in enumerate((-0.6, -0.2, 0.2, 0.6)):
        b(k, x, -d / 2 + 0.025, 0.1, 0.385, 0.02, 0.76, paint("#7f9a86"), 0.004)
        side = 0.14 if i % 2 == 0 else -0.14
        tube(k, (x + side, -d / 2 + 0.005, 0.66), (x + side, -d / 2 + 0.005, 0.8), 0.006, paint(INK, True), sides=6)
    b(k, -0.45, 0, 0.9145, 0.46, 0.38, 0.004, paint(STEEL, True))
    b(k, -0.45, 0, 0.918, 0.4, 0.32, 0.003, paint("#5b636c", True))
    tube(k, (-0.45, 0.22, 0.915), (-0.45, 0.22, 1.12), 0.012, paint(STEEL, True), sides=8)
    tube(k, (-0.45, 0.22, 1.12), (-0.45, 0.06, 1.1), 0.01, paint(STEEL, True), sides=8)
    b(k, 0.42, 0, 0.9145, 0.5, 0.42, 0.006, paint("#14171b"), 0.002)
    for x in (0.3, 0.54):
        k.lathe("Ring", [(0.075, 0.9212), (0.085, 0.9212)][::-1], paint("#59616b"), center=(x, 0, 0), sides=20)
    k.lathe("Kettle", [(0, 0), (0.075, 0), (0.08, 0.02), (0.055, 0.15), (0.02, 0.17), (0, 0.18)], paint("#c9563c"), center=(0.3, 0, 0.92), sides=18)


@piece("home-armchair")
def armchair(k):
    fabric, cushion = paint("#b98a4b"), paint("#c99a5a")
    kit.legs4(k, 0.52, 0.5, 0.16, 0.02, WALNUT, 0.04)
    soft(k, 0, 0.01, 0.15, 0.74, 0.68, 0.16, fabric, 0.05)
    soft(k, 0, -0.04, 0.29, 0.52, 0.54, 0.13, cushion, 0.05)
    kit.tip(soft(k, 0, 0.27, 0.3, 0.7, 0.15, 0.5, fabric, 0.06), (0, 0.27, 0.3), -0.16)
    for s in (-1, 1):
        soft(k, s * 0.33, 0.0, 0.29, 0.12, 0.6, 0.24, fabric, 0.05)


@piece("home-plant")
def plant(k):
    kit.pot(k, 0.17, 0.3, paint("#d9d2c5"))
    rng = random.Random(11)
    for i in range(20):
        t = i / 20
        kit.leaf(k, (0.03 * math.cos(i), 0.03 * math.sin(i), 0.24), i * 2.4, rng.uniform(0.6, 0.86) * (1 - 0.25 * t), rng.uniform(0.18, 0.55), rng.uniform(0.07, 0.1), paint(rng.choice(("#3f7a48", "#4f8f55", "#2f6640"))))


@piece("ceiling-lamp", hanging=True)
def ceiling_lamp(k):
    k.lathe("Rose", [(0, 0), (0, -0.03), (0.06, -0.03), (0.06, 0)], paint(INK, True), sides=16)
    tube(k, (0, 0, -0.03), (0, 0, -0.42), 0.005, paint(INK), sides=6)
    k.lathe("Shade", [(0.24, -0.62), (0.2, -0.5), (0.06, -0.42), (0, -0.42)], paint("#ece9e2"), sides=28)
    k.lathe("Inside", [(0.058, -0.425), (0.195, -0.505), (0.236, -0.62)], paint("#f6efe0"), sides=28)
    k.lathe("Bulb", [(0, -0.6), (0.05, -0.57), (0.06, -0.53), (0.02, -0.46), (0, -0.46)], paint("#fff1da", glow=True), sides=16)


@piece("curtain", hanging=True)
def curtain(k):
    # A gathered panel, 0.62 m wide and 1.75 m long, a hand's width in front of its wall.
    n, w, pts = 36, 0.62, []
    for z in (0, -1.75):
        for i in range(n + 1):
            pts.append((-w / 2 + w * i / n, 0.028 * math.cos(i * math.tau / 6), z))
    faces = [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]
    k.mesh("Cloth", pts, [tuple(reversed(f)) for f in faces], paint("#d8d2c4"), smooth=True)
    k.mesh("Back", [(x, y + 0.004, z) for x, y, z in pts], faces, paint("#c9c2b2"), smooth=True)


@piece("coat-rack", hanging=True)
def coat_rack(k):
    b(k, 0, 0.01, -0.06, 0.8, 0.02, 0.1, WALNUT, 0.004)
    for x in (-0.3, -0.1, 0.1, 0.3):
        tube(k, (x, 0, -0.02), (x, -0.07, 0.0), 0.008, paint(INK, True), sides=6)
    k.lathe("Jacket", [(0.02, -0.02), (0.13, -0.09), (0.15, -0.3), (0.16, -0.72), (0.1, -0.74)], paint("#37475c"), center=(-0.3, -0.08, 0), sides=14, scale=(1, 0.42))
    k.lathe("Bag", [(0, -0.62), (0.13, -0.6), (0.14, -0.32), (0.08, -0.24), (0.01, -0.03)], paint("#b9694a"), center=(0.1, -0.08, 0), sides=12, scale=(1, 0.42))


# ------------------------------------------------------------------ output
def finish(obj):
    """Colour times occlusion into the vertices; then only the four shared materials are left."""
    data = obj.data
    layer = data.color_attributes["Occlusion"]
    uv = data.uv_layers.active.data
    names = [m.name for m in data.materials]
    group, colors = [], []
    for name in names:
        wood = name in WOODS
        glow, metal = name.startswith("Glow"), name.startswith("Metal")
        plain = bpy.data.materials[name].get("color") or ca.LIBRARY["materials"][name]["color"]
        base = ca.rgb(WOODS[name] if wood else plain)[:3]
        if wood:
            base = tuple(min(1, c / (m ** 2.2)) for c, m in zip(base, WOOD_MEAN))
        colors.append(base)
        group.append("OF_Glow" if glow else "SH_Metal" if metal else "SH_Wood" if wood else "SH_Body")
    shared = sorted(set(group))
    index = []
    for poly in data.polygons:
        g, base = group[poly.material_index], colors[poly.material_index]
        index.append(shared.index(g))
        for i in poly.loop_indices:
            ao = layer.data[i].color[0]
            shade = 1 if g == "OF_Glow" else 0.35 + 0.65 * ao
            layer.data[i].color = (*(c * shade for c in base), 1)
            # The grain of the texture runs along v: on tops it is turned to follow the length of the piece.
            u, v = tuple(uv[i].uv)[::-1] if abs(poly.normal.z) > 0.7 else uv[i].uv
            uv[i].uv = (u / WOOD_TILE, v / WOOD_TILE) if g == "SH_Wood" else (0, 0)
    data.materials.clear()
    for name in shared:
        data.materials.append(shared_material(name))
    data.polygons.foreach_set("material_index", index)


def textured(m, color, normal, strength=1.0):
    nodes, link = m.node_tree.nodes, m.node_tree.links.new
    p = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    if color:
        t = nodes.new("ShaderNodeTexImage")
        t.image = ca._image(color, True)
        link(t.outputs["Color"], p.inputs["Base Color"])
    if normal:
        t = nodes.new("ShaderNodeTexImage")
        t.image = ca._image(normal, False)
        bump = nodes.new("ShaderNodeNormalMap")
        bump.inputs["Strength"].default_value = strength
        link(t.outputs["Color"], bump.inputs["Color"])
        link(bump.outputs[0], p.inputs["Normal"])


def shared_material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (1, 1, 1, 1)
    p.inputs["Roughness"].default_value = {"SH_Body": 0.78, "SH_Metal": 0.38, "SH_Wood": 0.55, "OF_Glow": 0.5}[name]
    p.inputs["Metallic"].default_value = 0.75 if name == "SH_Metal" else 0
    m.use_backface_culling = True
    if name == "SH_Wood":
        textured(m, "wood_color", None)
    return m


def surfaces():
    out = []
    for name, color, normal in (("wood", "wood_color", "wood_normal"), ("plaster", None, "concrete_normal"), ("weave", None, "asphalt_normal")):
        data = bpy.data.meshes.new("surface:" + name)
        data.from_pydata([(-0.05, -0.05, 0), (0.05, -0.05, 0), (0.05, 0.05, 0), (-0.05, 0.05, 0)], [], [(0, 1, 2, 3)])
        data.uv_layers.new(name="UVMap").data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
        m = bpy.data.materials.new("SH_Surface_" + name)
        m.use_nodes = True
        textured(m, color, normal)
        data.materials.append(m)
        obj = bpy.data.objects.new("surface:" + name, data)
        out.append(obj)
    return out


def export(objects, path, script="starter_home.py"):
    scene = bpy.context.scene
    for o in list(scene.objects):
        o.select_set(False)
    for o in objects:
        scene.collection.objects.link(o)
        o.hide_render = False
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True, export_yup=True, export_apply=True, export_animations=False,
                              export_image_format="AUTO", export_cameras=False, export_lights=False, export_vertex_color="ACTIVE", export_all_vertex_colors=False,
                              export_copyright="CodeArena, made by scripts/blender/" + script)
    return ca.report(objects, path)


def main():
    glb, blend = sys.argv[sys.argv.index("--") + 1:][:2]
    ca.new_scene("CodeArena | starter home")
    kit.PIECES, kit.HANGING = PIECES, HANGING
    objects = kit.build()
    bpy.context.view_layer.update()
    ca.save_blend(blend)
    ca.studio((12.6, -4, 0.5), (12.6, -22, 13), 36, (1800, 1000))
    ca.render(Path(glb).with_suffix(".png"))
    scene = kit.cycles(48)
    scene.world.light_settings.distance = 0.5
    for o in objects:
        kit.occlusion(o, o.name not in HANGING)
        finish(o)
    export([*objects, *surfaces()], glb)


if __name__ == "__main__":
    main()
