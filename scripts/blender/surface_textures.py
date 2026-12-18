"""Original tiling surface textures for the CodeArena material library.

Run inside Blender (execute_blender_code or --python) with OUT_DIR defined or passed after `--`.
Every map is synthesised here with numpy: no downloaded image is read. For each surface:
  <surface>_color.webp   sRGB multiplier near white; the library colour tints it
  <surface>_normal.webp  tangent-space normal, +Y up (OpenGL / glTF)
  <surface>_orm.webp     R occlusion, G roughness multiplier, B unused (1)
Noise is filtered in the frequency domain, so every map tiles without seams.
"""
import os
import sys

import bpy
import numpy as np

N = 512
OUT_DIR = globals().get("OUT_DIR") or os.path.abspath(sys.argv[sys.argv.index("--") + 1])
os.makedirs(OUT_DIR, exist_ok=True)
V, U = np.mgrid[0:N, 0:N] / N  # row 0 is the bottom of the image, like Blender pixels


def unit(a):
    return (a - a.min()) / max(a.max() - a.min(), 1e-9)


def noise(seed, beta=1.0, low=1.0, high=200.0, stretch=(1.0, 1.0)):
    """Tileable filtered noise in 0..1. stretch squeezes frequencies along u or v (grain)."""
    spectrum = np.fft.fft2(np.random.default_rng(seed).standard_normal((N, N)))
    fv, fu = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing="ij")
    f = np.hypot(fu * stretch[0], fv * stretch[1])
    gain = np.where((f >= low) & (f <= high), 1.0 / np.maximum(f, 1.0) ** beta, 0.0)
    a = np.real(np.fft.ifft2(spectrum * gain))
    a = (a - a.mean()) / a.std()
    return np.clip(a / 5.0 + 0.5, 0.0, 1.0)


def cells(seed, count):
    """Tileable jittered-grid Voronoi: (distance to nearest in cells, random value per cell)."""
    rng = np.random.default_rng(seed)
    px, py, val = rng.random((3, count, count))
    gu, gv = U * count, V * count
    iu, iv = gu.astype(int), gv.astype(int)
    best = np.full((N, N), 9.0)
    value = np.zeros((N, N))
    for dv in (-1, 0, 1):
        for du in (-1, 0, 1):
            cu, cv = iu + du, iv + dv
            d = np.hypot(cu + px[cv % count, cu % count] - gu, cv + py[cv % count, cu % count] - gv)
            near = d < best
            best = np.where(near, d, best)
            value = np.where(near, val[cv % count, cu % count], value)
    return best, value


def normal_from(height, depth_m, tile_m):
    """height 0..1 spans depth_m; slopes use real metres so relief matches the tile size."""
    step = tile_m / N
    du = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * depth_m / (2 * step)
    dv = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * depth_m / (2 * step)
    length = np.sqrt(du**2 + dv**2 + 1)
    return np.stack([-du / length, -dv / length, 1 / length], -1) * 0.5 + 0.5


def write(name, rgb, quality):
    img = bpy.data.images.new(name, N, N, alpha=False, float_buffer=False)
    img.pixels.foreach_set(np.concatenate([np.clip(rgb, 0, 1), np.ones((N, N, 1))], -1).astype(np.float32).ravel())
    img.filepath_raw = os.path.join(OUT_DIR, name + ".webp")
    img.file_format = "WEBP"
    img.save(quality=quality)
    size = os.path.getsize(img.filepath_raw)
    bpy.data.images.remove(img)
    return size


def emit(surface, tint, height, depth_m, tile_m, rough, occlusion):
    sizes = [
        write(surface + "_color", tint, 88),
        write(surface + "_normal", normal_from(height, depth_m, tile_m), 92),
        write(surface + "_orm", np.stack([occlusion, rough, np.ones((N, N))], -1), 85),
    ]
    seam = max(np.abs(tint[0] - tint[-1]).mean(), np.abs(tint[:, 0] - tint[:, -1]).mean())
    inner = np.abs(np.diff(tint, axis=0)).mean()
    print(f"SURFACE {surface} bytes={sizes} mean={tint.mean():.3f} seam={seam:.4f} inner={inner:.4f}")


def gray(a, tint=(1.0, 1.0, 1.0)):
    return a[..., None] * np.array(tint)


# Concrete: soft clouding, fine sand and a few pinholes.
cloud, fine = noise(11, 1.1, 3, 24), noise(12, 0.35, 30, 220)
dist, rnd = cells(13, 34)
pin = np.where(rnd > 0.9, np.clip(1 - dist / 0.11, 0, 1), 0)
emit("concrete", gray(np.clip(0.86 + 0.11 * cloud + 0.07 * (fine - 0.5) - 0.16 * pin, 0, 1), (1.0, 0.995, 0.985)),
     0.35 * cloud + 0.35 * fine - 0.5 * pin, 0.006, 3.0, 0.88 + 0.16 * (fine - 0.5) + 0.06 * cloud, 1 - 0.5 * pin)

# Asphalt: packed aggregate with occasional pale chips and worn patches.
dist, rnd = cells(21, 110)
wear = noise(22, 1.1, 3, 14)
stone = np.clip(1 - dist * 1.35, 0, 1)
emit("asphalt", gray(np.clip(0.68 + 0.20 * stone + 0.22 * (rnd > 0.86) * stone + 0.10 * wear, 0, 1)),
     stone * (0.6 + 0.4 * rnd), 0.006, 2.5, 0.84 + 0.16 * (1 - stone), 0.7 + 0.3 * stone)

# Paving: 4 x 4 staggered slabs of 0.6 m with 8 mm joints, each slab its own tone.
rows, cols = 4, 4
row = np.floor(V * rows).astype(int)
shifted = (U * cols + 0.5 * (row % 2)) % cols
col = np.floor(shifted).astype(int)
fu, fv = shifted - col, V * rows - row
edge = np.minimum(np.minimum(fu, 1 - fu), np.minimum(fv, 1 - fv)) * 0.6
slab = np.clip((edge - 0.004) / 0.006, 0, 1)
tone = np.random.default_rng(31).random((rows, cols))[row, col]
cloud, fine = noise(32, 1.4, 2, 30), noise(33, 0.3, 40, 230)
emit("paving", gray(np.clip((0.78 + 0.13 * tone + 0.11 * cloud + 0.06 * (fine - 0.5)) * (0.55 + 0.45 * slab), 0, 1), (1.0, 0.995, 0.985)),
     0.75 * slab + 0.1 * fine + 0.04 * tone, 0.010, 2.4, 0.86 + 0.10 * fine - 0.06 * tone, 0.6 + 0.4 * slab)

# Wood: long grain along v with growth bands and pores.
warp = noise(41, 1.6, 1, 10, (1.0, 5.0))
band = 0.5 + 0.5 * np.sin(2 * np.pi * (11 * U + 0.7 * warp))
grain, pore = noise(42, 0.7, 6, 250, (0.35, 6.0)), noise(43, 0.15, 60, 256, (0.5, 8.0))
emit("wood", np.clip((0.70 + 0.17 * band + 0.22 * grain)[..., None] * np.array([1.0, 0.96, 0.90]), 0, 1),
     0.4 * band + 0.6 * grain - 0.3 * (pore > 0.72), 0.0022, 2.0, 0.84 + 0.22 * (1 - band) * grain, 1 - 0.25 * (pore > 0.74))

# Grass: short blades seen from above, mown patches of lighter and drier turf.
patch = noise(51, 1.0, 3, 14)
blade, tip = noise(52, 0.1, 40, 250, (1.0, 0.35)), noise(53, 0.1, 50, 250, (0.35, 1.0))
turf = np.maximum(blade, tip)
dry = patch[..., None] * np.array([0.09, 0.05, 0.02])
emit("grass", np.clip((0.40 + 0.62 * unit(turf))[..., None] * np.array([0.93, 1.0, 0.84]) + dry, 0, 1),
     unit(turf), 0.018, 3.0, 0.9 + 0.1 * patch, 0.55 + 0.45 * unit(turf))

# Brushed metal: fine directional scratches only; the panel layout is geometry.
brush = noise(61, 0.25, 8, 250, (1.0, 14.0))
haze = noise(62, 1.6, 1, 8)
emit("metal", gray(np.clip(0.90 + 0.10 * (brush - 0.5) + 0.06 * haze, 0, 1)), brush, 0.00035, 1.5,
     np.clip(0.80 + 0.35 * (brush - 0.5) + 0.2 * haze, 0, 1), np.ones((N, N)))
print("SURFACES_OK")
