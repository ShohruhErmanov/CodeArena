"""FRONTEND learning city: one GLB with the ground of the area and the modular pieces the app places.

    blender --background --factory-startup --python frontend_city.py -- <out.glb> <out.blend>

Layout: src/features/frontend-city/config/frontend-city.layout.json (shared with the app).
Pieces stand on their own origin with their front facing -Y (three.js +Z):

- FE_Base_<style>, FE_Storey_<style>, FE_Roof_<style>: a lesson building is a base, 1-4 storeys and a roof,
  stacked by the app on a 6 x 6.5 m footprint (JavaScript plots are scaled to 5.6 m wide). Styles: html
  (pale stone, emerald and cyan, "document" lines), css (layered violet and blue slabs), javascript
  (graphite with gold light strips). FE_Far_* are the same blocks as plain shells for distant views.
- FE_Console: the forecourt counter with three beacon sockets at -1.5, 0 and 1.5 m.
- FE_Crystal, FE_Lock, FE_Ring: geometry for the challenge beacons; the app draws them with its own
  state colours, so their material only has to exist.
- FE_Gate: the FRONTEND gate (9 m between pillar centres). FE_Arch_<style>: the neighborhood arches
  (6.9 m between pillar centres).
- FE_Ground: paving, forecourts, kerbs and light lines in world coordinates (place at the origin).

Letters are an original block typeface built here from boxes, so no font file is involved.
"""
import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import ca_lib as ca  # noqa: E402

REPO = Path(__file__).resolve().parents[2]
LAYOUT = json.loads((REPO / "src/features/frontend-city/config/frontend-city.layout.json").read_text(encoding="utf8"))

W, D = 6.0, LAYOUT["building"]["depth"]
BASE_H, STOREY_H, ROOF_H = LAYOUT["building"]["base"], LAYOUT["building"]["storey"], LAYOUT["building"]["roof"]
HW, HD = W / 2, D / 2

STYLES = {
    "html": {"wall": "CA_Stone", "trim": "CA_Facade", "accent": "CA_AccentEmerald", "second": "CA_AccentCyan", "glass": "CA_GlassOpaque"},
    "css": {"wall": "CA_Facade", "trim": "CA_Concrete", "accent": "CA_AccentViolet", "second": "CA_AccentBlue", "glass": "CA_GlassOpaque"},
    "javascript": {"wall": "CA_Paint", "trim": "CA_Ink", "accent": "CA_AccentGold", "second": "CA_AccentWarm", "glass": "CA_GlassOpaque"},
}

# 5 x 7 block letters, rows from the top. Only the letters the signs need.
GLYPHS = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
}


class Piece(ca.Kit):
    def slab(self, x, y, z, w, d, h, mat, bevel=0.0):
        return self.box("Part", (x, y, z), (w, d, h), mat, bevel=bevel, segments=1)

    def pane(self, x, y, z, w, h, mat, facing="front"):
        """A single quad on a wall: front (-Y), back (+Y), left (-X) or right (+X)."""
        if facing in ("front", "back"):
            s = -1 if facing == "front" else 1
            xs = (x - w / 2, x + w / 2) if s < 0 else (x + w / 2, x - w / 2)
            pts = [(xs[0], y, z), (xs[1], y, z), (xs[1], y, z + h), (xs[0], y, z + h)]
        else:
            s = -1 if facing == "left" else 1
            ys = (y + w / 2, y - w / 2) if s < 0 else (y - w / 2, y + w / 2)
            pts = [(x, ys[0], z), (x, ys[1], z), (x, ys[1], z + h), (x, ys[0], z + h)]
        return self.mesh("Pane", pts, [(0, 1, 2, 3)], mat)

    def letters(self, text, x, y, z, cap, mat, depth=0.05, facing="front"):
        """Block letters centred on (x, z), standing in the plane y. Each row run is one box."""
        cell = cap / 7
        gap = cell * 1.2
        widths = [5 * cell for _ in text]
        total = sum(widths) + gap * (len(text) - 1)
        cursor = -total / 2
        sign = -1 if facing == "front" else 1
        for ch in text:
            rows = GLYPHS[ch]
            for r, row in enumerate(rows):
                c = 0
                while c < 5:
                    if row[c] != "1":
                        c += 1
                        continue
                    start = c
                    while c < 5 and row[c] == "1":
                        c += 1
                    run = c - start
                    u = cursor + (start + run / 2) * cell
                    # Back signs read correctly from behind: mirror along the beam.
                    px = x + (u if sign < 0 else -u)
                    self.slab(px, y + sign * depth / 2, z + cap - (r + 1) * cell, run * cell, depth, cell * 0.92, mat)
            cursor += 5 * cell + gap


def shell(k, h, mat, top=False):
    verts = [(-HW, -HD, 0), (HW, -HD, 0), (HW, HD, 0), (-HW, HD, 0), (-HW, -HD, h), (HW, -HD, h), (HW, HD, h), (-HW, HD, h)]
    faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)] + ([(4, 5, 6, 7)] if top else [])
    k.mesh("Shell", verts, faces, mat)


def windows_around(k, z, h, glass, front_door=False, columns=(-1.6, 0.0, 1.6)):
    """Glass on all four walls, just proud of the shell."""
    for u in columns:
        if not (front_door and abs(u) < 0.5):
            k.pane(u, -HD - 0.02, z, 1.05, h, glass, "front")
        k.pane(u, HD + 0.02, z, 1.05, h, glass, "back")
    for v in (-1.9, 0.0, 1.9):
        k.pane(-HW - 0.02, v, z, 1.15, h, glass, "left")
        k.pane(HW + 0.02, v, z, 1.15, h, glass, "right")


def door(k, s):
    """Glazed door with a warm lobby, a step, a canopy and the dark name panel the app writes on."""
    k.pane(0, -HD - 0.03, 0.08, 1.5, 2.3, "CA_WindowLit", "front")
    for x in (-0.8, 0.8):
        k.slab(x, -HD - 0.08, 0, 0.1, 0.16, 2.45, s["trim"])
    k.slab(0, -HD - 0.08, 2.38, 1.7, 0.16, 0.1, s["trim"])
    k.slab(0, -HD - 0.32, 0, 2.2, 0.6, 0.08, "CA_Stone")
    k.slab(0, -HD - 0.55, 2.6, 2.6, 1.1, 0.12, s["trim"], bevel=0.02)
    k.slab(0, -HD - 0.55, 2.58, 2.4, 0.95, 0.025, s["accent"])
    # Name panel above the canopy: the app draws the lesson number and title in front of it.
    k.slab(0, -HD - 0.05, 2.85, 3.2, 0.08, 0.62, "CA_Screen")


# ------------------------------------------------------------------ html: pale stone, document lines
def html_base(k):
    s = STYLES["html"]
    shell(k, BASE_H, s["wall"])
    windows_around(k, 0.7, 1.9, s["glass"], front_door=True)
    door(k, s)
    for z in (0.0, BASE_H - 0.25):
        k.slab(0, 0, z, W + 0.2, D + 0.2, 0.25, s["trim"])
    for x in (-HW, HW):
        k.slab(x, -HD, 0, 0.3, 0.3, BASE_H, s["trim"])
    k.slab(0, -HD - 0.03, BASE_H - 0.42, W - 0.6, 0.04, 0.07, s["accent"])


def html_storey(k):
    s = STYLES["html"]
    shell(k, STOREY_H, s["wall"])
    windows_around(k, 0.55, 2.0, s["glass"])
    # "Document" lines between the windows: short and long strokes like text in a page.
    for i, (u, w) in enumerate(((-2.35, 0.5), (-0.8, 0.4), (0.8, 0.4), (2.35, 0.5))):
        mat = s["accent"] if i % 2 == 0 else s["second"]
        k.slab(u, -HD - 0.04, 2.8, w, 0.04, 0.06, mat)
    k.slab(0, 0, STOREY_H - 0.18, W + 0.15, D + 0.15, 0.18, s["trim"])


def html_roof(k):
    s = STYLES["html"]
    shell(k, ROOF_H * 0.5, s["trim"], top=True)
    # A tag-shaped crown: "<" and ">" chevrons in light above the front edge.
    for side in (-1, 1):
        for sgn in (-1, 1):
            # Left bracket "<" opens to the right, right bracket ">" to the left.
            a = math.radians(32) * sgn * side
            k.box("Chevron", (side * 0.75, -HD + 0.4, ROOF_H * 0.5 + 0.35 + sgn * 0.22), (0.9, 0.12, 0.12), s["accent"], rot_z=0)
            obj = k.parts[-1]
            obj.rotation_euler = (0, a, 0)
    k.slab(0, -HD + 0.4, ROOF_H * 0.5 + 0.3, 0.14, 0.12, 0.8, s["second"])
    k.slab(0, 0.6, ROOF_H * 0.5, 2.4, 2.2, 0.9, s["wall"])


# ------------------------------------------------------------------ css: layered geometric slabs
def css_base(k):
    s = STYLES["css"]
    shell(k, BASE_H, s["wall"])
    windows_around(k, 0.6, 2.1, s["glass"], front_door=True)
    door(k, s)
    k.slab(0, 0, 0, W + 0.3, D + 0.3, 0.3, s["trim"])
    for i, x in enumerate((-HW - 0.1, HW + 0.1)):
        k.slab(x, -HD - 0.1, 0.3, 0.22, 0.22, BASE_H - 0.3, s["accent"] if i == 0 else s["second"])


def css_storey(k):
    s = STYLES["css"]
    shell(k, STOREY_H, s["wall"])
    windows_around(k, 0.5, 2.2, s["glass"], columns=(-1.75, 0.0, 1.75))
    # Offset layers: each storey's front slab is shifted, like stacked boxes in a layout.
    k.slab(-0.45, -HD - 0.18, 0.0, W - 1.2, 0.36, 0.34, s["trim"], bevel=0.02)
    k.slab(-0.45, -HD - 0.37, 0.3, W - 1.3, 0.02, 0.05, s["accent"])
    k.slab(HW + 0.12, 0, 0.0, 0.24, D - 1.0, 0.3, s["trim"])
    k.slab(HW + 0.25, 0, 0.27, 0.02, D - 1.1, 0.05, s["second"])


def css_roof(k):
    s = STYLES["css"]
    shell(k, ROOF_H * 0.45, s["trim"], top=True)
    # Stepped layers, alternating violet and blue light edges.
    for i, (w, d) in enumerate(((4.4, 4.6), (3.2, 3.4), (2.0, 2.2))):
        z = ROOF_H * 0.45 + i * 0.42
        k.slab(0.3 * i, 0.2, z, w, d, 0.36, s["wall"])
        k.slab(0.3 * i, 0.2 - d / 2 - 0.01, z + 0.3, w, 0.02, 0.05, s["accent"] if i % 2 == 0 else s["second"])


# ------------------------------------------------------------------ javascript: graphite and gold light
def js_base(k):
    s = STYLES["javascript"]
    shell(k, BASE_H, s["wall"])
    windows_around(k, 0.6, 2.1, s["glass"], front_door=True)
    door(k, s)
    k.slab(0, 0, 0, W + 0.2, D + 0.2, 0.22, s["trim"])
    for x in (-HW + 0.05, HW - 0.05):
        k.slab(x, -HD - 0.04, 0.22, 0.07, 0.05, BASE_H - 0.22, s["accent"])


def js_storey(k):
    s = STYLES["javascript"]
    shell(k, STOREY_H, s["wall"])
    windows_around(k, 0.45, 2.3, s["glass"])
    # Vertical light strips at the corners and an asymmetric "event" bar across the front.
    for x in (-HW + 0.05, HW - 0.05):
        k.slab(x, -HD - 0.04, 0.0, 0.07, 0.05, STOREY_H, s["accent"])
        k.slab(x, HD + 0.04, 0.0, 0.07, 0.05, STOREY_H, s["accent"])
    k.slab(-0.9, -HD - 0.05, STOREY_H - 0.3, 3.6, 0.05, 0.08, s["second"])
    k.slab(0, 0, STOREY_H - 0.12, W + 0.1, D + 0.1, 0.12, s["trim"])


def js_roof(k):
    s = STYLES["javascript"]
    shell(k, ROOF_H * 0.5, s["trim"], top=True)
    # A light crown: braces "{ }" outlined in gold bars around a dark core.
    k.slab(0, 0.3, ROOF_H * 0.5, 3.0, 3.0, 1.1, s["wall"])
    for side in (-1, 1):
        x = side * 1.9
        k.slab(x, -0.2, ROOF_H * 0.5, 0.12, 0.12, 1.3, s["accent"])
        for z in (ROOF_H * 0.5, ROOF_H * 0.5 + 1.18):
            k.slab(x - side * 0.22, -0.2, z, 0.44, 0.12, 0.12, s["accent"])
        k.slab(x + side * 0.18, -0.2, ROOF_H * 0.5 + 0.6, 0.36, 0.12, 0.12, s["accent"])


# ------------------------------------------------------------------ far versions
def far(style, part):
    s = STYLES[style]

    def make(k):
        if part == "Roof":
            shell(k, ROOF_H * 0.5, s["trim"], top=True)
            k.slab(0, 0.3, ROOF_H * 0.5, 3.0, 3.0, 0.9, s["wall"])
            return
        h = BASE_H if part == "Base" else STOREY_H
        shell(k, h, s["wall"])
        for u in (-1.6, 1.6):
            k.pane(u, -HD - 0.02, 0.6, 1.1, h - 1.2, s["glass"], "front")
            k.pane(u, HD + 0.02, 0.6, 1.1, h - 1.2, s["glass"], "back")
        k.pane(-HW - 0.02, 0, 0.6, 3.5, h - 1.2, s["glass"], "left")
        k.pane(HW + 0.02, 0, 0.6, 3.5, h - 1.2, s["glass"], "right")
        if part == "Base":
            k.pane(0, -HD - 0.03, 0.08, 1.5, 2.3, "CA_WindowLit", "front")
        k.slab(0, -HD - 0.03, h - 0.3, W - 0.6, 0.04, 0.08, s["accent"])
    return make


# ------------------------------------------------------------------ console and beacons
def console(k):
    length, depth, height = 4.4, 0.8, 0.95
    k.slab(0, 0, 0, length, depth, 0.12, "CA_Concrete")
    k.slab(0, 0.05, 0.12, length - 0.2, depth - 0.25, height - 0.22, "CA_Paint", bevel=0.03)
    k.slab(0, 0, height - 0.1, length, depth, 0.1, "CA_Ink", bevel=0.02)
    k.slab(0, -depth / 2 - 0.005, height - 0.16, length - 0.3, 0.02, 0.04, "CA_AccentBlue")
    for x in (-1.5, 0.0, 1.5):
        k.lathe("Socket", [(0.0, height), (0.2, height), (0.2, height + 0.05), (0.15, height + 0.07), (0.0, height + 0.07)],
                "CA_Metal", center=(x, 0, 0), sides=16, smooth=False)


def crystal(k):
    """Octahedron, 0.42 m tall, base at the origin (the app lifts it above a socket)."""
    r, h = 0.15, 0.42
    verts = [(0, 0, 0), (0, 0, h)] + [(r * math.cos(i * math.tau / 6), r * math.sin(i * math.tau / 6), h * 0.45) for i in range(6)]
    faces = []
    for i in range(6):
        a, b = 2 + i, 2 + (i + 1) % 6
        faces += [(0, b, a), (1, a, b)]
    k.mesh("Crystal", verts, faces, "CA_AccentBlue")


def lock(k):
    """Padlock 0.24 m tall: body and shackle."""
    k.slab(0, 0, 0, 0.2, 0.08, 0.15, "CA_Metal", bevel=0.015)
    k.lathe("Shackle", [(0.055, 0.0), (0.075, 0.0), (0.075, 0.02), (0.055, 0.02)], "CA_Metal", center=(0, 0, 0.15),
            sides=12, arc=math.pi, smooth=True)
    obj = k.parts[-1]
    obj.rotation_euler = (math.pi / 2, 0, 0)


def ring(k):
    k.lathe("Ring", [(0.24, 0.0), (0.3, 0.0), (0.3, 0.025), (0.24, 0.025)], "CA_AccentEmerald", sides=24, smooth=False)


# ------------------------------------------------------------------ gate and arches
def gate(k):
    half = LAYOUT["gate"]["width"] / 2
    for side in (-1, 1):
        x = side * half
        k.slab(x, 0, 0, 1.1, 1.1, 7.6, "CA_Concrete", bevel=0.03)
        for i, mat in enumerate(("CA_AccentEmerald", "CA_AccentViolet", "CA_AccentGold")):
            k.slab(x, -0.56, 1.2 + i * 1.6, 0.6, 0.03, 0.9, mat)
            k.slab(x, 0.56, 1.2 + i * 1.6, 0.6, 0.03, 0.9, mat)
    k.slab(0, 0, 6.4, 2 * half + 1.6, 1.0, 1.4, "CA_Paint", bevel=0.04)
    k.slab(0, -0.51, 6.42, 2 * half + 1.4, 0.02, 0.06, "CA_AccentBlue")
    k.slab(0, -0.51, 7.72, 2 * half + 1.4, 0.02, 0.06, "CA_AccentBlue")
    k.letters("FRONTEND", 0, -0.51, 6.62, 0.95, "CA_Signage")
    k.letters("FRONTEND", 0, 0.51, 6.62, 0.95, "CA_Signage", facing="back")


def arch(style, text):
    s = STYLES[style]

    def make(k):
        half = 3.45
        for side in (-1, 1):
            k.slab(side * half, 0, 0, 0.8, 0.8, 5.5, s["trim"], bevel=0.02)
            k.slab(side * half, -0.41, 0.4, 0.12, 0.03, 4.5, s["accent"])
        k.slab(0, 0, 4.6, 2 * half + 1.0, 0.7, 0.9, s["trim"], bevel=0.03)
        cap = 0.5 if len(text) > 4 else 0.62
        k.letters(text, 0, -0.36, 4.75, cap, s["accent"])
        k.letters(text, 0, 0.36, 4.75, cap, s["accent"], facing="back")
    return make


# ------------------------------------------------------------------ ground in world coordinates
def ground(k):
    """Three.js (x, z) is Blender (x, -y)."""
    pav, top = "CA_Paving", 0.03

    def rect(r, z0, z1, mat):
        k.box("Ground", ((r["minX"] + r["maxX"]) / 2, -(r["minZ"] + r["maxZ"]) / 2, z0),
              (r["maxX"] - r["minX"], r["maxZ"] - r["minZ"], z1 - z0), mat)

    rect(LAYOUT["boulevard"], 0.0, top, pav)
    rect(LAYOUT["approach"] | {"minX": LAYOUT["gate"]["at"][0] - 3.5, "maxX": LAYOUT["gate"]["at"][0] + 3.5}, 0.0, top, pav)
    lights = {"html": "CA_AccentEmerald", "css": "CA_AccentViolet", "javascript": "CA_AccentGold"}
    for n in LAYOUT["neighborhoods"]:
        lane = n["lane"]
        rect(lane, 0.0, top, "CA_Asphalt")
        for edge in (lane["minX"], lane["maxX"]):
            rect({"minX": edge - 0.15, "maxX": edge + 0.15, "minZ": lane["minZ"], "maxZ": lane["maxZ"]}, 0.0, 0.08, "CA_Concrete")
            inner = edge + (0.35 if edge == lane["minX"] else -0.35)
            rect({"minX": inner - 0.04, "maxX": inner + 0.04, "minZ": lane["minZ"] + 1, "maxZ": lane["maxZ"] - 1}, 0.0, top + 0.01, lights[n["id"]])
    fore = LAYOUT["building"]["forecourt"]
    for p in LAYOUT["plots"]:
        x, z = p["at"]
        sx = 1 if p["yaw"] > 0 else -1  # front faces +X when yaw > 0
        x0 = x + sx * D / 2
        x1 = x0 + sx * fore
        w = p["width"] + 0.8
        rect({"minX": min(x0, x1), "maxX": max(x0, x1), "minZ": z - w / 2, "maxZ": z + w / 2}, 0.0, top + 0.005, "CA_Stone")


PIECES = {
    "FE_Base_html": html_base, "FE_Storey_html": html_storey, "FE_Roof_html": html_roof,
    "FE_Base_css": css_base, "FE_Storey_css": css_storey, "FE_Roof_css": css_roof,
    "FE_Base_javascript": js_base, "FE_Storey_javascript": js_storey, "FE_Roof_javascript": js_roof,
    **{f"FE_Far_{part}_{style}": far(style, part) for style in STYLES for part in ("Base", "Storey", "Roof")},
    "FE_Console": console, "FE_Crystal": crystal, "FE_Lock": lock, "FE_Ring": ring,
    "FE_Gate": gate,
    "FE_Arch_html": arch("html", "HTML"), "FE_Arch_css": arch("css", "CSS"), "FE_Arch_javascript": arch("javascript", "JAVASCRIPT"),
    "FE_Ground": ground,
}


def build():
    ca.new_scene("CodeArena | FRONTEND city")
    kits = []
    for name, make in PIECES.items():
        kit = Piece(name)
        make(kit)
        kits.append(kit)
    return kits


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(argv) != 2:
        raise SystemExit("usage: blender --background --python frontend_city.py -- <out.glb> <out.blend>")
    built = build()
    ca.save_blend(argv[1])
    ca.export_glb([k.batch() for k in built], argv[0])
