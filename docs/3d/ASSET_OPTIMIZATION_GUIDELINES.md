# Asset Optimisation Guidelines

## Current planning constraints

The tables below describe targets and earlier samples. Use the [latest viewport-specific samples](FULL_3D_INVENTORY.md) alongside them. The Low desktop return to the plaza recorded 61 draws against 60 targeted. The phone-width simulation recorded 27. Reproduce the desktop case before increasing density. Zero asset images does not imply zero GPU texture use. The environment, shadow maps and text atlases also consume memory.

| Live tier | DPR cap | Shadow side | Environment side | Stars | Filler blocks |
|---|---:|---:|---:|---:|---:|
| Low | 1 | off | 64 | 600 | 36 |
| Medium | 1.5 | 1024 | 128 | 1,500 | 64 |
| High | 2 | 2048 | 256 | 3,000 | 96 |

The stricter registry limits apply to the three shipped files. The current working manifest already declares glTF Transform core, extensions and functions plus meshoptimizer as development dependencies. This audit added no packages. The runtime enables Meshopt and disables Draco. No KTX2 loader is wired into the managed load path. Treat the CLI workflow below as optional. Check the uncompressed export first, then compare bytes, decode latency, image quality, animation and memory under the actual browser loader before selecting a codec.

For each candidate, reload at fixed dimensions, sample spawn, visit all six districts, return, switch tiers, take the overview and idle in Tour. Repeat twice. Record asset requests, panel counters, canvas dimensions and residency after eviction. Measure frame timing independently over equal windows during movement. Distinguish a device's refresh limit from GPU work. Include a physical touch device before claiming mobile performance.

Extends `PERFORMANCE_GUIDELINES.md` (runtime rules, quality tiers) and `ASSET_PIPELINE.md` (export conventions). This file sets the budgets and the build steps that every new Blender asset must pass. Baseline numbers are in `FULL_3D_INVENTORY.md` §8.

## Decision · 2026-12-15

Geometry uses `EXT_meshopt_compression` through `npm run asset:optimize` (measured: 57% smaller on the West Portal). Surface maps stay WebP: 1.0 MB to download. KTX2 is postponed: 18 maps at 512² with mipmaps are about 25 MB uncompressed on the GPU (calculated, not measured), which does not yet justify a transcoder. Measured in Phase 8: all textures take 20.4 MB on High and Medium and 6.8 MB on Low, far below the limits in §1, so KTX2 stays out.

## 1. Frame budgets (unchanged targets, current measurement)

| Metric | High | Medium | Low (phone) | Measured 2026-12-13 |
|---|---|---|---|---|
| Draw calls (incl. shadow pass) | ≤ 150 | ≤ 100 | ≤ 60 | 38–66 explore, 108 tour overview (High); 27 Low |
| Triangles / frame (incl. shadow pass) | ≤ 500k | ≤ 300k | ≤ 120k | 14k–31k High; 11k Low |
| Frame time | 16.7 ms | 16.7 ms | 33 ms | p95 7.1 ms explore (vsync-capped at 144 Hz, integrated AMD GPU) |
| GPU texture memory | ≤ 256 MB | ≤ 160 MB | ≤ 64 MB | ≈0 (no textures today) |
| Total GLB bytes for the first view | ≤ 8 MB | ≤ 5 MB | ≤ 2.5 MB | 0.80 MB |

The reconstruction may spend most of the headroom, but every phase must report the same table.

## 2. Per-asset budgets

These supersede the "proposed" table in `ASSET_PIPELINE.md`. Each asset's `maxBytes` and `maxTriangles` go into `assetRegistry.ts`, where `tests/assets` enforces them.

| Class | LOD0 triangles | LOD1 | LOD2 / impostor | GLB bytes (after optimisation, textures included) | Materials | Textures |
|---|---|---|---|---|---|---|
| Landmark (Developer Tower) | ≤ 60k | ≤ 20k | ≤ 3k | ≤ 3 MB | ≤ 8 | 1 atlas set, 2048² max |
| District pack (3–5 buildings) | ≤ 60k | ≤ 20k | ≤ 4k | ≤ 3 MB | ≤ 8 | shared atlas, 2048² |
| Modular building kit (all pieces) | ≤ 25k total | per piece | — | ≤ 1.5 MB | ≤ 4 | shared atlas, 2048² |
| Ground / road kit | ≤ 10k | — | — | ≤ 1 MB | ≤ 3 | tiling 1024² |
| Plaza | ≤ 20k | ≤ 6k | — | ≤ 1.5 MB | ≤ 6 | shared atlas |
| Interior (one room) | ≤ 50k | — | — | ≤ 4 MB | ≤ 8 | 2048² |
| Prop (instanced) | ≤ 2k | ≤ 500 | — | ≤ 150 KB | 1–2 | shared props atlas, 1024² |
| Avatar (skinned) | ≤ 24k (raised from 15k on 2026-12-15 for face, hands and cloth; one per world; up to 28k with the heaviest wardrobe choices) | ≤ 10.5k (Low tier, done; ≤ 12k with the heaviest wardrobe choices) | — | ≤ 2 MB | ≤ 8 (the `CA_Avatar_*` slots) | 1024² per set; recolourable slots stay untextured or use a mask |

## 3. Modelling rules (Blender)

1. Metres, Z-up in Blender, `export_yup=True`, transforms applied, origin at footprint centre on the ground (props: base centre).
2. Join static parts by material: one primitive per material per LOD node.
3. Bevel hard edges with a 1–2 segment bevel + Weighted Normal instead of extra geometry; no hidden interior faces; no n-gons in the export.
4. Text and logos as texture or decal geometry with few triangles. The current tower spends ≈4,900 of 6,056 triangles on text meshes: move that into the atlas.
5. Two UV channels where baked AO/lighting is used: `UVMap` (material) and `UVMap_Lightmap` (non-overlapping).
6. Repeated items (windows, lamps, rooftop units, benches) are separate kit pieces placed by the app as `InstancedMesh`, never duplicated in the GLB.
7. Footprints and heights must match `BUILDINGS` within the test tolerances (±0.5 m centre, ±1 m size, height −0.5/+2 m).

## 4. Build steps after Blender export

Blender writes a plain GLB (verified: it can also write Draco, but not meshopt, quantization or KTX2). The optimisation step is a **Phase 1 decision** because it needs a new dev dependency:

| Step | Tool | Status |
|---|---|---|
| Weld, dedup, prune, resample animation | `@gltf-transform/cli` | not installed; propose as a dev dependency in Phase 1 |
| Quantize + meshopt compression | `gltf-transform meshopt` | decoder already enabled in `useManagedGLTF` (`USE_MESHOPT = true`, bundled, no CDN) |
| Draco (alternative) | Blender exporter | **not recommended**: the app disables Draco to avoid drei's gstatic.com decoder; meshopt also compresses animation, Draco does not |
| KTX2 textures | `gltf-transform etc1s/uastc` (needs KTX-Software `toktx`) | colour maps ETC1S, normal/ORM UASTC; transcoder copied from `three/examples/jsm/libs/basis` into `public/` (self-hosted), wired through `KTX2Loader` in `useManagedGLTF` |
| LOD | Blender (Decimate on duplicated LOD nodes) or `gltf-transform simplify` | three `LOD` object chosen by distance in the app |
| Validation | `tests/assets/*` + glTF Validator (optional) | byte/triangle budgets, names, footprints |

Recommended command chain once approved (dev-only, no runtime CDN):

```powershell
npx gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress ktx2
```

## 5. Runtime rules for new assets

- Load through `useManagedGLTF` only; register every asset in `assetRegistry.ts` with budgets.
- One district = one GLB, mounted by `DistrictStreaming`. `streamRadius` is 150 m; Low and Medium cap it while walking (`streamReach` in `quality.ts`).
- Models without textures: pass `--drop-uv` to the optimiser. UV seams split vertices for nothing.
- Props from kits become `InstancedMesh` per piece (`InstancedMesh` from the GLB geometry + material). Count instanced draws in the budget: one per piece per pass.
- Shadows: only LOD0 of large buildings and the avatar cast; props receive only. Low tier: shadows off (unchanged).
- Dispose on unmount (unchanged: `useManagedGLTF` release + `useDisposables`).
- Respect `prefers-reduced-motion` for any animated props (signs, screens): freeze them.

## 6. Quality profiles

The values in use are in `src/features/world/config/quality.ts`, `landmarks.ts` and `CityKit.tsx` (described in `PERFORMANCE_GUIDELINES.md`). The table below is the early proposal, kept for reference.

| Setting | Low | Medium | High |
|---|---|---|---|
| Max LOD level used near the player | LOD1 | LOD0 | LOD0 |
| LOD switch distances | ×0.6 | ×1 | ×1.4 |
| Texture size cap (KTX2 mip bias) | 512 | 1024 | 2048 |
| Prop density (instances) | 35% | 70% | 100% |
| Interior streaming | on enter only | on approach | on approach |
| Shadows | off | 1024 | 2048 |
