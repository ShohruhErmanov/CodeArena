# CodeArena 3D Performance Guidelines

## Budgets

| Metric | Desktop (High) | Laptop (Medium) | Phone (Low) | Phase 1 measured |
|---|---|---|---|---|
| Frame rate | 60 fps | 60 fps | 30–60 fps | not measured with a profiler; render is on demand |
| Draw calls | ≤ 150 | ≤ 100 | ≤ 60 | 33 High · 26 Low |
| Triangles / frame | ≤ 500k | ≤ 300k | ≤ 120k | 17k High · 8.5k Low |
| DPR cap | 2 | 1.5 | 1 | as configured |
| Shadow map | 2048 | 1024 | off | as configured |
| JS (gzip) | — | — | — | 88 kB shell + 300 kB lazy 3D chunk |

The info panel shows live draw calls and triangles: check it after every scene change.

The latest measured baseline (2026-12-13, Phase 2 world: 38–66 draw calls in explore mode, 108 at the tour overview, 27 on Low) is in `FULL_3D_INVENTORY.md` §8; per-asset budgets for the reconstruction are in `ASSET_OPTIMIZATION_GUIDELINES.md`.

Since Phase 5 (2026-12-15) every arrival and tour stop fits its budget on all three tiers. After Phase 8 the Medium tower stop (266,602 triangles) and the Low overview (52 calls) have the least room left. Table: `3D_ACCEPTANCE_REPORT.md`.

## Quality tiers

Defined in `src/features/world/config/quality.ts`. `auto` picks from cheap device hints (coarse pointer or viewport < 768 px → Low; ≤ 4 cores or ≤ 4 GB → Medium; else High). Users can override it from the Graphics menu. Tiers change DPR, shadows, shadow-map size, star count, environment resolution, city block count, surface maps, the avatar files (`avatarDetail`), how far away districts are loaded while walking (`streamReach`), and inside a building how far furniture stays detailed (`furnitureDetailReach`) and whether the sun shadows keep moving (`liveIndoorShadows`), and from how far a parked car is drawn simplified (`carDetailReach`).

**Auto follows the frame rate.** While walking, `AdaptiveQuality` measures 120 frames at a time and takes the 75th percentile. Slower than 45 fps, it goes one step down: High, Medium, Medium at 0.75 resolution, Low, Low at 0.75. Each step is a trial: if frames do not get at least 10% faster, the limit lies elsewhere (a 30 Hz screen, a power saver, the processor), so the step is taken back and Auto stops. It never goes up again by itself; choosing Auto again or reloading starts over. The first 4 s after a change, gaps over 0.25 s and a window without focus are ignored. The rules are in `config/adaptiveQuality.ts`.

## Rules

1. **Render on demand.** Keep `frameloop="demand"`. After an imperative change call `invalidate()`. Continuous animation must be opt-in, scoped, and paused under reduced motion.
2. **Never `setState` per frame.** Mutate through refs in `useFrame`. For data the DOM needs, publish throttled and deduped values (see `RendererStatsProbe`).
3. **Kits use `BatchedMesh`.** `src/three/kit` draws all placed pieces of a kit GLB with one call per material, culls each piece, and hides small parts beyond a set distance. A new material in a kit costs one more call in each pass, so reuse materials.
   **Instance repeats.** Anything repeated more than ~10 times is an `InstancedMesh` or drei `<Instances>`.
   **Merge static models.** `mergeModel` (`src/three/materials/mergedSurface.ts`) joins a GLB into one mesh per surface map and keeps colour, finish and glow per vertex, so a new plain material costs no draw call.
   **Cheaper from afar.** Kit buildings and trees switch to simple pieces beyond the distances in `FAR` (`CityKit.tsx`).
4. **One primitive per material.** Join static meshes in Blender; share materials across objects (`useDisposables` or module scope).
5. **Own your GPU resources.** Fiber disposes JSX-created objects only. Materials made in code use `useDisposables`; loaded models use `useManagedGLTF`, which disposes after the last user unmounts.
6. **Few lights.** One shadow-casting light; accent lights without shadows and with a short `distance`. Prefer emissive materials and environment reflections over more lights.
7. **Shadows are expensive.** Fit the shadow camera to the visible district, cast only from large objects, and switch them off on Low.
8. **Lazy-load by zone.** Each district is its own GLB and component, loaded when the player approaches it. On High the city is small enough that the plaza loads all six.
9. **No third-party CDNs at runtime.** Decoders, fonts and environments ship with the app.
10. **Respect `prefers-reduced-motion`.** Camera transitions become cuts and smoothing goes to 0. Do not add camera shake or auto-orbit.

## Hosting

Let the web server compress `.glb` files (`model/gltf-binary`); most servers skip that type by default. Measured on the 20 GLBs shipped before Phase 8: 4,593,524 B plain, 2,188,265 B with gzip, 2,085,602 B with brotli. Nothing in the app has to change.

## Checking performance

- Keep the window visible and uncovered: the browser holds back frames of a covered window, and the timings are then meaningless.
- Live: the panel's draw calls and triangles (from `renderer.info` after each render).
- Bundle: `npm run build` prints chunk sizes; the 3D chunk must stay lazy.
- Assets: `npm test` enforces per-asset byte and triangle budgets.
- Deep profiling: Chrome DevTools Performance panel, or the Spector.js extension for per-draw inspection.

## Known limitations (Phase 1)

- `PerformanceMonitor` (drei) is not used. Under on-demand rendering it reads idle gaps as low FPS. `AdaptiveQuality` is mounted only while walking, when frames run continuously.
- Tier changes that toggle shadows remount the Canvas (a fresh WebGL context; the loading screen shows for about 0.75 s, and the camera starts behind the avatar).
- The scene uses AgX tone mapping with one exposure from `src/three/lighting/atmosphere.json`. Zones share it.
- No frame-time measurement has been made on real phones yet.
