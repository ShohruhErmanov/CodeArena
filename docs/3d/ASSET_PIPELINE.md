# CodeArena 3D Asset Pipeline

## Flow

```
scripts/blender/<asset>.py ──(Blender 4.5, headless)──▶ public/assets/3d/<category>/<asset>.glb
                                   └──────────────────▶ assets-src/blender/<asset>.blend   (editable source)
public/…/<asset>.glb ──▶ tests/assets/<asset>.test.ts (GLTFLoader parse + budgets) ──▶ useManagedGLTF in the app
```

Regenerate models. Every command stages its GLB in `.cache/assets/`; nothing in `public/` changes until you optimise the result into place:

```powershell
npm run asset:avatar-v3   # current avatar and its wardrobe, staged in .cache/assets
npm run asset:avatar-lite # the same for the Low tier; optimise with --drop-uv
npm run asset:landmarks        # eight buildings and the far model; or add -- <building-id> far
npm run asset:district-settings # six districts; or add -- <district-id>
npm run asset:city-streets
npm run asset:building-kit
npm run asset:street-props
npm run assets                 # all of the above
```

`asset:tower`, `asset:avatar` and `asset:tech` rebuild the first models, also into `.cache/assets/`. The originals in `public/` and `assets-src/` are protected: both `run-blender.mjs` and the optimiser refuse to write to them (`scripts/assets/protected-assets.mjs`).

Keep stacked surfaces at least 10 mm apart. Positions are rounded on export (about 5 mm in `city-streets.glb`, up to 8 mm in a district), so a 3 mm gap can become none and flicker.

`scripts/blender/run-blender.mjs` finds Blender (`BLENDER_PATH`, then default install paths) and runs it with `--background --factory-startup`, so user add-ons cannot change the output. It fails unless the script prints a `CODEARENA_EXPORT_REPORT` line and the GLB exists and is non-empty.

Staged files are then compressed with `npm run asset:optimize -- <staged.glb> <public.glb>`. Use `--position-bits=16` for `city-streets.glb`: with the default 14 bits over 300 m, heights move in 18 mm steps and markings can flicker.

## Conventions

| Rule | Value |
|---|---|
| Units | metres; 1 three.js unit = 1 m |
| Up axis | Blender Z-up, exported as glTF Y-up (`export_yup=True`) |
| Origin | centre of the footprint at ground level |
| Transforms | applied before export (location/rotation/scale = identity) |
| Naming | root node `CodeArena_<Asset_Name>`; materials `CA_<Role>` |
| Materials | shared PBR set (`CA_Glass`, `CA_Metal`, `CA_MetalDark`, `CA_AccentBlue`, `CA_AccentViolet`, `CA_Signage`); colours mirror `src/three/materials/palette.ts` |
| Draw calls | join static parts into one mesh, so there is one primitive per material |
| Emissive | `KHR_materials_emissive_strength` (strength 3–4); no bloom required |
| Textures | none in Phase 1. When added: KTX2 (ETC1S colour, UASTC normal/ORM), ≤2048², with self-hosted transcoders |
| Compression | none needed at 294 KB. Next step: meshopt + quantization via gltf-transform (decoder bundled, no CDN) |
| Draco | **disabled** in the loader (drei would fetch its decoder from gstatic.com) |

## Developer Tower (v1)

| Property | Value |
|---|---|
| File | `public/assets/3d/buildings/developer-tower.glb` (293,944 bytes) |
| Source | `scripts/blender/developer_tower.py`, `assets-src/blender/developer-tower.blend` |
| Size | 20 × 20 m footprint, 63 m to the spire tip |
| Geometry | 3,176 vertices, 6,056 triangles (≈4,900 of them are the text signage) |
| Materials / primitives | 6 / 6 |
| Branding | "CODEARENA" on two podium faces, "CA" monogram on four crown faces (Blender's built-in font) |
| Budget (enforced by test) | ≤ 1.5 MB, ≤ 60k triangles |

## Budgets per asset class (proposed for Phase 2)

> Superseded for the 3D reconstruction by `ASSET_OPTIMIZATION_GUIDELINES.md` §2 (with LOD and texture budgets). Naming: `ASSET_NAMING_CONVENTIONS.md`. Contracts per asset: `ASSET_INTEGRATION_MAP.md`.

| Class | Triangles | GLB size | Materials |
|---|---|---|---|
| Landmark building | ≤ 60k | ≤ 1.5 MB | ≤ 8 |
| Standard building | ≤ 15k | ≤ 400 KB | ≤ 4 |
| Prop (instanced) | ≤ 2k | ≤ 100 KB | 1–2 |
| Avatar (skinned) | ≤ 25k | ≤ 2 MB incl. KTX2 | ≤ 3 |

## Adding an asset

1. Write `scripts/blender/<asset>.py` following `landmark_buildings.py` (library materials, one node per model), or export an artist file with the conventions above.
2. Add an npm script that calls `run-blender.mjs`.
3. Register the asset in `src/three/loaders/assetRegistry.ts` with `maxBytes` and `maxTriangles`.
4. Add a structure test like `tests/assets/landmarks.test.ts` (materials, origin, scale).
5. Render it with `useManagedGLTF` + `mergeModel` inside `ErrorBoundary` + `Suspense`, with a same-size placeholder (see `Landmarks.tsx`).
