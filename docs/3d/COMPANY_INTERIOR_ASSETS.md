# Company interiors: models

All made by this repo's scripts in headless Blender 4.5. No third-party model was added; staff reuse the city's people
(Quaternius, credits unchanged).

| File in `public/assets/3d/` | Bytes | Triangles | Script | Source |
|---|---|---|---|---|
| `interiors/office-kit.glb` | 1,189,560 | 34,806 | `office_kit.py` | `assets-src/blender/office-kit.blend` |
| `interiors/company-hq.glb` | 379,264 | 10,986 | `company_interior.py` | `assets-src/blender/company-hq-interior.blend` |
| `interiors/company-hq.lightmap.webp` (2048²) | 281,670 | | same | |
| `interiors/company-hq.lightmap-low.webp` (1024²) | 76,020 | | resized | |
| `arcade/arc-company-hq-open.glb` | 253,908 | 11,282 | `company_hq_shell.py` | `assets-src/blender/arcade/arc-company-hq-open.blend` |
| `arcade/arc-setting-company.glb` (changed) | 167,300 | | `meridian.py` | `assets-src/blender/arcade/arc-setting-company.blend` |

The old `arc-company-hq.glb` stays on disk and is no longer loaded. `arc-setting-company` had solid slabs through the building at the
height of the executive floor; they are now rings round it.

## Rebuild

`npm run asset:office-kit`, `asset:company-interior`, `asset:company-shell` write to `.cache/assets/`. The final bake is
`node scripts/blender/run-blender.mjs scripts/blender/company_interior.py <out.glb> <out.blend> company-hq 2048 96` (about ten
minutes); it writes the lightmap and a `.json` with its `scale` beside the model. Publish with `npm run asset:optimize`:
`--drop-unused-uv` for the kit, `--position-bits=16` for the rooms.

The published `scale` (3.72) was read from a 1024² bake with 24 samples, because the first final bake did not record its own. The two
pictures have the same mean brightness per channel within 0.3 of 255, so the value fits; the next bake reports it itself.

## Conventions

Library materials only (`src/three/materials/library.json`), metres, feet at 0, front to +Z in the app. Occlusion is in `COLOR_0`;
the shell has the lightmap place in `TEXCOORD_1`. Moving pieces have their origin at the hinge.
