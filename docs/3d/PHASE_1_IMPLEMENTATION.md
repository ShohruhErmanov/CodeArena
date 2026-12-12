# Phase 1 — 3D Foundation: Implementation Report

Date: 2026-12-12 · Status: **complete**. Every acceptance criterion was checked in a browser or by a command; results are below.

## What was built

| Area | Delivered | Where |
|---|---|---|
| App scaffold | Vite 8 + React 19 + TypeScript 6 (strict, `noUncheckedIndexedAccess`), Tailwind 4, shadcn/ui conventions, ESLint 10, Vitest 4 | `package.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `components.json` |
| ThreeDCanvas | R3F Canvas on WebGL 2, DPR clamped to `[1, tier max]`, on-demand rendering, context-loss handling, accessible label | `src/three/components/ThreeDCanvas.tsx` |
| WebGL fallback | WebGL 2 probe before mounting; renderer/module errors fall back to a 2D map built from the same layout data; users can also choose the 2D map | `src/three/utils/webgl.ts`, `src/features/world/components/CityMap2D.tsx` |
| Camera system | camera-controls (drei) with smooth transitions, distance/polar/target limits, location presets, keyboard navigation, instant cuts under reduced motion | `src/features/world/systems/CameraRig.tsx`, `src/three/cameras/useKeyboardCamera.ts` |
| Lighting | Hemisphere + low ambient, one shadow-casting moonlight with a fitted shadow camera, two short-range accent point lights, a Lightformer environment baked once (no HDR download) | `src/three/lighting/SceneLighting.tsx` |
| World | Gradient sky dome, fog, stars, ground + fading grid, central plaza with avenues, 36–96 instanced placeholder blocks | `src/features/world/components/*` |
| Asset loader | `useManagedGLTF` (Suspense, cache, meshopt, no CDN decoder, ref-counted disposal), `GLBModel`, asset registry with byte/triangle budgets, error boundary + placeholder | `src/three/loaders/*` |
| Developer Tower | Blender-made GLB (6,056 triangles, 294 KB, 6 materials) with a loading silhouette and an error stand-in of identical size | `public/assets/3d/buildings/developer-tower.glb`, `scripts/blender/developer_tower.py` |
| 2D UI | Header with brand + location navigation + graphics menu + 2D/3D switch, loading overlay with real progress, location info panel with live renderer stats, mobile bottom navigation and collapsible sheet | `src/components/layout/*`, `src/components/ui/*` |
| State | One Zustand store with narrow selectors; stats are throttled and deduped | `src/features/world/store/worldStore.ts` |

## Blender MCP

- **Discovery:** I searched the session's tool registry for Blender tools and found none. No Blender MCP server is configured in user, project or plugin settings.
- **Fallback used:** Blender 4.5.10 LTS is installed locally. The tower is produced by real Blender, run headless with `--factory-startup`, executing a Python script in this repository (`npm run asset:tower`). The runner checks for an export report and a non-empty GLB before reporting success.
- **Operations performed by the script:** build the podium, tapered glass shaft, corner fins, floor bands, mullions, emissive light strips, crown and spire; convert the CodeArena signage text to mesh; apply modifiers; join everything into `CodeArena_Developer_Tower`; merge vertices; recalculate normals; deduplicate material slots; put the origin at the base centre; apply transforms; export GLB; save `assets-src/blender/developer-tower.blend`.
- **Verification:** the Blender report gave bounds x/y ±10 m, z 0–63 m, 6 materials and 6,056 triangles. Separately, `tests/assets/developer-tower.test.ts` parses the GLB with three's `GLTFLoader` and checks the node name, the 6 materials, one primitive per material, the triangle and byte budgets, origin, scale, and emissive accents. The tower then loaded in the browser ("Loaded" badge, visible in screenshots).
- **Bug caught by verification:** the first export collapsed every face onto one material, because Blender's `materials.clear()` resets face indices. The GLB test failed, the script was fixed, and it was re-exported.

## Test results (final run)

| Check | Command | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | ✅ no errors |
| ESLint | `npm run lint` | ✅ no errors, no warnings |
| Unit + asset tests | `npm test` | ✅ 22/22 passed (6 files) |
| Production build | `npm run build` | ✅ built; entry 88 kB gzip, lazy 3D chunk 300 kB gzip |
| WebGL 2 rendering | `npm run preview` in the browser pane | ✅ Renderer: WebGL 2, AMD Radeon integrated GPU |
| GLB loads | browser | ✅ "Developer Tower: Loaded", model visible |
| Camera | browser | ✅ location fly-to (overview, tower), W/Q keyboard moves, drag/zoom |
| Lighting | browser | ✅ shadows at Medium/High, emissive accents, environment reflections on glass |
| Quality switch | browser, High → Low | ✅ canvas remounts, 33 → 26 draw calls, tower restored from cache |
| Responsive | browser at 375×812 | ✅ auto picks Low, panel collapses, bottom location bar |
| 2D fallback | browser, "2D map" | ✅ map renders from the same layout data; no three.js chunk needed |
| Console | prod + dev (StrictMode) | ✅ no errors. One warning, `THREE.Clock … deprecated`, comes from fiber 9.8 itself. |

Measured on this machine (High tier, overview): **33 draw calls, 17,124 triangles** (the shadow pass included). Low tier: 26 draw calls, ~8.5k triangles.

## Not verified

- **`prefers-reduced-motion` in a browser:** the browser pane cannot emulate it. The behaviour is implemented (instant camera cuts, zero smoothing, CSS transitions disabled) and reviewed in code only.
- **Real phones:** responsive layout was tested with a 375×812 emulated viewport, not on physical devices or mobile GPUs.
- **WebGL-unsupported path:** exercised through the same `CityMap2D` component the 2D toggle uses, but not on a browser that truly lacks WebGL 2.

## Dependencies added

Runtime: `react`/`react-dom` 19.3.1, `three` 0.187.0, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9,
`zustand` 5.1.0, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` (shadcn/ui stack),
`@fontsource/chakra-petch`, `@fontsource-variable/ibm-plex-sans` (self-hosted fonts).

Dev: `vite` 8.4.2, `@vitejs/plugin-react` 6.3.1, `typescript` **6.0.3** (typescript-eslint does not yet support TS 7),
`tailwindcss` + `@tailwindcss/vite` 4.3.5, `eslint` 10 + `typescript-eslint` + react-hooks/refresh plugins,
`vitest` **4.1.12** (Vitest 5 requires Node ≥ 22; this machine runs Node 20.20), type packages.

Deliberately **not** added: GSAP (camera-controls already provides the only animation this phase needs),
Rapier (no physics yet), react-router (one view; locations are world state, not routes), Draco decoder (CDN-hosted by default).

## Remaining tasks for Phase 2

1. **Avatar + character controller.** Pick the controller model (kinematic capsule with Rapier vs. navmesh), load a skinned GLB, and drive animation states with `threejs-animation`.
2. **Navigation zones.** Lazy-load districts (companies, labs, arena) as separate GLBs; use `useManagedGLTF` release when leaving a zone.
3. **Asset pipeline hardening.** Add `@gltf-transform/cli` optimisation (meshopt + quantize) and self-hosted KTX2 transcoders before textured assets arrive; add a CI budget check (the asset test already enforces bytes and triangles).
4. **Real buildings** to replace the placeholder blocks (company HQs from Blender scripts or artist files).
5. **Routing** once there are 2D pages (dashboard, profile): add react-router and keep the world mounted behind it.
6. **Measured adaptive quality.** `PerformanceMonitor` misreads idle gaps under `frameloop="demand"`; build a sampler that measures only during active frames.
7. **E2E tests.** Playwright smoke test (canvas present, tower loaded, 2D toggle) in CI. Needs the Playwright MCP/test setup from the installation report.
8. **Node 22 LTS upgrade**, then move to Vitest 5.
9. **Backend** (NestJS, Prisma, Redis) for accounts, progression and the economy, per the architecture rules in CLAUDE.md.
