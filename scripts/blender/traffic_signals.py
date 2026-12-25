"""Traffic lights and priority signs of the city, one GLB of reusable pieces.

    blender --background --factory-startup --python traffic_signals.py -- <out.glb> <out.blend> [preview.png]

Signal_Post: standard three-lens light on a pavement post. Signal_Mast: the same head hung over the lane from an arm, for
wide roads. Walk_Post: pedestrian light with two pictures and a countdown. Sign_*: signs for junctions without lights.
Every piece stands on its own origin and faces -Y (three.js +Z). The lenses are separate pieces: the app draws them and
lights them from the junction's controller, so no lens has a colour of its own here. Where they sit is read from
src/features/traffic/config/signalModel.json, the file the app reads too. Proportions follow the Vienna Convention
lights used in Uzbekistan: 200 mm lenses, red above, black shield with a white border.
"""
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import bpy  # noqa: E402
import ca_lib as ca  # noqa: E402

M = json.loads((ca.REPO / "src/features/traffic/config/signalModel.json").read_text(encoding="utf8"))
R = M["lens"]

# Flat colours of this kit: (colour, roughness, metalness). The app bakes them into the vertices, one draw call for all.
COLOURS = {
    "Signal_Metal": ("#6f777d", 0.5, 0.6), "Signal_Black": ("#15181b", 0.6, 0.1), "Signal_Border": ("#e9edf0", 0.6, 0.0),
    "Signal_Socket": ("#06080a", 0.8, 0.0), "Signal_Foot": ("#8b8f90", 0.9, 0.0), "Signal_Lens": ("#ffffff", 0.3, 0.0),
    "Sign_Red": ("#c4141c", 0.5, 0.0), "Sign_Blue": ("#0f4fa8", 0.5, 0.0), "Sign_White": ("#f4f6f7", 0.5, 0.0),
}


def material(name):
    found = bpy.data.materials.get(name)
    if found:
        return found
    colour, rough, metal = COLOURS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = ca.rgb(colour)
    p.inputs["Roughness"].default_value, p.inputs["Metallic"].default_value = rough, metal
    return m


ca.material = material


def foot(k):
    k.box("Foot", (0, 0, 0), (0.34, 0.34, 0.06), "Signal_Foot", bevel=0.015, segments=1)
    k.tube("Collar", (0, 0, 0.06), (0, 0, 0.5), 0.095, "Signal_Metal", r1=0.085, sides=10)


def head(k, spot):
    """Housing, shield and hoods around the three lenses."""
    x, heights = spot["x"], [spot["red"], spot["yellow"], spot["green"]]
    low, high = min(heights) - 0.2, max(heights) + 0.2
    front = -spot["z"] + 0.015
    k.box("Border", (x, front + 0.155, low - 0.1), (0.62, 0.012, high - low + 0.2), "Signal_Border")
    k.box("Shield", (x, front + 0.145, low - 0.07), (0.56, 0.014, high - low + 0.14), "Signal_Black")
    k.box("Housing", (x, front + 0.09, low), (0.34, 0.18, high - low), "Signal_Black", bevel=0.03, segments=1)
    for z in heights:
        k.tube("Socket", (x, front + 0.006, z), (x, front - 0.004, z), R + 0.018, "Signal_Socket", sides=14)
        hood(k, x, front, z, R + 0.022, 0.19)


def hood(k, x, front, z, r, depth, sides=10):
    """Open half-tube over a lens, longer at the top."""
    verts, faces = [], []
    for i in range(sides + 1):
        a = math.radians(-15) + math.radians(210) * i / sides
        reach = depth * (0.55 + 0.45 * max(0.0, math.sin(a)))
        cx, cz = x + r * math.cos(a), z + r * math.sin(a)
        verts += [(cx, front, cz), (cx, front - reach, cz)]
    for i in range(sides):
        a, b, c, d = 2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2
        faces += [(a, b, c, d), (d, c, b, a)]
    k.mesh("Hood", verts, faces, "Signal_Black")


def post(k):
    spot = M["post"]
    foot(k)
    k.tube("Post", (0, 0, 0.4), (0, 0, spot["red"] + 0.3), 0.06, "Signal_Metal", sides=10)
    head(k, spot)
    for z in (spot["green"] - 0.12, spot["red"] + 0.12):
        k.box("Bracket", (0, -0.05, z), (0.14, 0.14, 0.05), "Signal_Metal")


def mast(k):
    spot = M["mast"]
    foot(k)
    top = spot["red"] + 0.35
    k.tube("Mast", (0, 0, 0.4), (0, 0, top + 0.15), 0.1, "Signal_Metal", r1=0.075, sides=12)
    k.tube("Arm", (0, 0, top - 0.45), (spot["x"] - 0.45, 0, top - 0.2), 0.065, "Signal_Metal", r1=0.045, sides=10)
    k.tube("Stay", (0, 0, top + 0.1), (spot["x"] * 0.62, 0, top - 0.27), 0.018, "Signal_Metal", sides=6)
    head(k, spot)
    for z in (spot["green"] + 0.1, spot["red"] - 0.05):
        k.box("Bracket", (spot["x"], -0.03, z), (0.12, 0.1, 0.05), "Signal_Metal")
    k.box("Cabinet", (0, 0.2, 0.5), (0.34, 0.22, 0.62), "Signal_Metal", bevel=0.015, segments=1)


def walk(k):
    spot = M["walk"]
    foot(k)
    front = -spot["z"] + 0.015
    k.tube("Post", (0, 0, 0.4), (0, 0, spot["red"] + 0.22), 0.05, "Signal_Metal", sides=10)
    low = spot["count"] - 0.16
    k.box("Housing", (0, front + 0.08, low), (0.31, 0.16, spot["red"] + 0.16 - low), "Signal_Black", bevel=0.025, segments=1)
    for z in (spot["red"], spot["green"], spot["count"]):
        k.box("Window", (0, front - 0.002, z - 0.12), (0.25, 0.012, 0.24), "Signal_Socket")
        k.box("Hood", (0, front - 0.05, z + 0.125), (0.29, 0.1, 0.012), "Signal_Black")
    k.box("Button box", (0, -0.075, 1.0), (0.11, 0.07, 0.19), "Sign_Red", bevel=0.01, segments=1)
    k.tube("Button", (0, -0.108, 1.09), (0, -0.122, 1.09), 0.028, "Signal_Border", sides=10)


def lens(k):
    """A shallow dome in front of its socket."""
    k.mesh("Dome", *dome(R, 0.02, 14), "Signal_Lens", smooth=True)


def dome(r, bulge, sides):
    ring = [(r * math.cos(i * math.tau / sides), 0, r * math.sin(i * math.tau / sides)) for i in range(sides)]
    inner = [(x * 0.6, -bulge * 0.8, z * 0.6) for x, _, z in ring]
    verts = ring + inner + [(0, -bulge, 0)]
    faces = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
    faces += [(sides + i, sides + (i + 1) % sides, 2 * sides) for i in range(sides)]
    return verts, faces


def flat(k, name, outline, mat="Signal_Lens", y=0.0):
    """Picture seen from the front: outline of (x, z), counter-clockwise as seen by the viewer."""
    k.mesh(name, [(x, y, z) for x, z in outline], [tuple(range(len(outline)))], mat)


def disc(k, name, x, z, r, mat="Signal_Lens", y=0.0, sides=12):
    flat(k, name, [(x + r * math.cos(i * math.tau / sides), z + r * math.sin(i * math.tau / sides)) for i in range(sides)], mat, y)


def limb(k, a, b, ra, rb):
    """Tapered stroke between two points."""
    (ax, az), (bx, bz) = a, b
    length = math.hypot(bx - ax, bz - az)
    nx, nz = -(bz - az) / length, (bx - ax) / length
    flat(k, "Limb", [(ax - nx * ra, az - nz * ra), (bx - nx * rb, bz - nz * rb), (bx + nx * rb, bz + nz * rb), (ax + nx * ra, az + nz * ra)])


def standing(k):
    disc(k, "Head", 0, 0.078, 0.02)
    flat(k, "Body", [(-0.03, -0.015), (0.03, -0.015), (0.036, 0.05), (-0.036, 0.05)])
    for s in (-1, 1):
        limb(k, (s * 0.043, 0.047), (s * 0.05, -0.02), 0.0085, 0.007)
        limb(k, (s * 0.0165, -0.015), (s * 0.0165, -0.1), 0.0125, 0.0095)


def walking(k):
    disc(k, "Head", -0.008, 0.08, 0.02)
    flat(k, "Body", [(-0.018, -0.01), (0.026, -0.01), (0.02, 0.054), (-0.026, 0.054)])
    limb(k, (-0.022, 0.05), (-0.06, 0.0), 0.0085, 0.007)
    limb(k, (0.016, 0.048), (0.052, 0.006), 0.0085, 0.007)
    limb(k, (-0.006, -0.008), (-0.05, -0.1), 0.0135, 0.0095)
    limb(k, (0.014, -0.008), (0.03, -0.055), 0.0135, 0.011)
    limb(k, (0.03, -0.053), (0.062, -0.095), 0.011, 0.009)


def sign_post(k, height):
    foot(k)
    k.tube("Post", (0, 0, 0.4), (0, 0, height), 0.035, "Signal_Metal", sides=8)


def triangle(r):
    """Point down."""
    return [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in (270, 30, 150)]


def sign_yield(k):
    sign_post(k, 2.75)
    z = 2.45
    for name, r, mat, y in (("Edge", 0.46, "Sign_White", -0.045), ("Rim", 0.43, "Sign_Red", -0.05), ("Face", 0.24, "Sign_White", -0.055)):
        flat(k, name, [(x, z + dz) for x, dz in triangle(r)], mat, y)
    flat(k, "Back", [(x, z + dz) for x, dz in reversed(triangle(0.46))], "Signal_Metal", -0.04)


def sign_no_entry(k):
    sign_post(k, 2.75)
    z = 2.45
    disc(k, "Edge", 0, z, 0.35, "Sign_White", -0.045, 24)
    disc(k, "Face", 0, z, 0.33, "Sign_Red", -0.05, 24)
    flat(k, "Bar", [(-0.24, z - 0.055), (0.24, z - 0.055), (0.24, z + 0.055), (-0.24, z + 0.055)], "Sign_White", -0.055)
    flat(k, "Back", [(0.35 * math.cos(-i * math.tau / 24), z + 0.35 * math.sin(-i * math.tau / 24)) for i in range(24)], "Signal_Metal", -0.04)


def sign_one_way(k):
    sign_post(k, 2.75)
    z = 2.45
    square = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for name, r, mat, y in (("Edge", 0.32, "Sign_White", -0.045), ("Face", 0.3, "Sign_Blue", -0.05)):
        flat(k, name, [(x * r, z + dz * r) for x, dz in square], mat, y)
    flat(k, "Shaft", [(-0.045, z - 0.2), (0.045, z - 0.2), (0.045, z + 0.04), (-0.045, z + 0.04)], "Sign_White", -0.055)
    flat(k, "Tip", [(-0.14, z + 0.04), (0.14, z + 0.04), (0, z + 0.22)], "Sign_White", -0.055)
    flat(k, "Back", [(x * 0.32, z + dz * 0.32) for x, dz in reversed(square)], "Signal_Metal", -0.04)


PIECES = {
    "Signal_Post": post, "Signal_Mast": mast, "Walk_Post": walk, "Lens": lens, "Walk_Stand": standing, "Walk_Go": walking,
    "Sign_Yield": sign_yield, "Sign_No_Entry": sign_no_entry, "Sign_One_Way": sign_one_way,
}


def preview(path, kits, objects):
    """All pieces side by side with lit lenses, for review only."""
    cam = ca.studio(target=(0.4, 0, 2.6), eye=(1.5, -13, 3.0), lens=42, size=(1400, 900))
    cam.name = "Preview"
    for i, (kit, obj) in enumerate(zip(kits, objects)):
        for part in kit.parts:
            part.hide_render = True
        if kit.name in ("Lens", "Walk_Stand", "Walk_Go"):
            obj.location = (-5.2 + i * 0.4, 0, 3)
            obj.scale = (1.8, 1.8, 1.8)
        else:
            obj.location = ({0: -3.6, 1: 1.2, 2: 2.2, 6: 3.4, 7: 4.6, 8: 5.8}[i], 0, 0)
    ca.render(path)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(argv) not in (2, 3):
        raise SystemExit("usage: blender --background --python traffic_signals.py -- <out.glb> <out.blend> [preview.png]")
    ca.new_scene("CodeArena | Traffic signals")
    built = []
    for piece, make in PIECES.items():
        kit = ca.Kit(piece)
        make(kit)
        built.append(kit)
    ca.save_blend(argv[1])
    objects = [k.batch() for k in built]
    ca.export_glb(objects, argv[0])
    if len(argv) == 3:
        preview(argv[2], built, objects)
