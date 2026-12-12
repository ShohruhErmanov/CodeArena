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

## Quality tiers

Defined in `src/features/world/config/quality.ts`. `auto` picks from cheap device hints (coarse pointer or viewport < 768 px → Low; ≤ 4 cores or ≤ 4 GB → Medium; else High). Users can override it from the Graphics menu. Tiers change DPR, shadows, shadow-map size, star count, environment resolution and placeholder block count.

## Rules

1. **Render on demand.** Keep `frameloop="demand"`. After an imperative change call `invalidate()`. Continuous animation must be opt-in, scoped, and paused under reduced motion.
2. **Never `setState` per frame.** Mutate through refs in `useFrame`. For data the DOM needs, publish throttled and deduped values (see `RendererStatsProbe`).
3. **Instance repeats.** Anything repeated more than ~10 times is an `InstancedMesh` or drei `<Instances>`.
4. **One primitive per material.** Join static meshes in Blender; share materials across objects (`useDisposables` or module scope).
5. **Own your GPU resources.** Fiber disposes JSX-created objects only. Materials made in code use `useDisposables`; loaded models use `useManagedGLTF`, which disposes after the last user unmounts.
6. **Few lights.** One shadow-casting light; accent lights without shadows and with a short `distance`. Prefer emissive materials and environment reflections over more lights.
7. **Shadows are expensive.** Fit the shadow camera to the visible district, cast only from large objects, and switch them off on Low.
8. **Lazy-load by zone.** Each district is its own GLB and component. Preload the next zone only when the player approaches it.
9. **No third-party CDNs at runtime.** Decoders, fonts and environments ship with the app.
10. **Respect `prefers-reduced-motion`.** Camera transitions become cuts and smoothing goes to 0. Do not add camera shake or auto-orbit.

## Checking performance

- Live: the panel's draw calls and triangles (from `renderer.info` after each render).
- Bundle: `npm run build` prints chunk sizes; the 3D chunk must stay lazy.
- Assets: `npm test` enforces per-asset byte and triangle budgets.
- Deep profiling: Chrome DevTools Performance panel, or the Spector.js extension for per-draw inspection.

## Known limitations (Phase 1)

- `PerformanceMonitor` (drei) is not used. Under on-demand rendering it reads idle gaps as low FPS. Adaptive quality is currently heuristic plus manual.
- Tier changes that toggle shadows remount the Canvas (a fresh WebGL context, about one frame of blank canvas).
- The ACES tone-mapped scene is tuned for the dark palette. Brighter future zones may need per-zone exposure.
- No frame-time measurement has been made on real phones yet.
