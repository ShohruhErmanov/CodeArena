# CodeArena 3D Architecture

## Layers

```
src/
  app/App.tsx                 shell: header, world slot, info panel; lazy-loads the 3D module
  components/
    ui/                       shadcn/ui primitives (Button, Badge), CodeArena tokens
    layout/                   TopNav (header of the other pages), LocationNav, WorldInfoPanel, LoadingOverlay, BrandMark
    ErrorBoundary.tsx         generic boundary (canvas, lazy chunk, each asset)
  features/world/             the Developer City feature
    World3D.tsx               lazy entry: everything that imports three.js
    config/                   locations (camera stops, copy), quality tiers
    store/worldStore.ts       Zustand: navigation, view mode, quality, renderer + asset status, stats
    scenes/DeveloperCityScene composes the world
    components/               SkyDome, Ground, CityKit (streets, buildings, props), CentralPlaza and CityBlocks (fallbacks), DeveloperTower, CityPlan (the city from above, SVG), CityMap2D (2D view)
    map/                      WorldMapButton, WorldMap: the full-screen map with the navigation of the city page
    systems/CameraRig.tsx     camera-controls driven by the store
    hooks/                    usePrefersReducedMotion
  three/                      reusable, feature-agnostic 3D building blocks
    components/               ThreeDCanvas, ContextWatch, RendererStatsProbe
    loaders/                  assetRegistry, useManagedGLTF
    lighting/                 SceneLighting
    cameras/                  useKeyboardCamera
    materials/palette.ts      colour tokens shared with the Blender script
    utils/                    webgl probe, disposal, deterministic random, useDisposables
```

**Rule:** `src/three` knows nothing about CodeArena features, and `src/features/*` composes it. UI components never import three.js directly. The only exception is `LoadingOverlay`, which reads drei's `useProgress` and is therefore loaded inside the lazy 3D module.

## Data flow

```
UI (WorldMap / LocationNav / panel) ──goTo(id)──▶ worldStore ◀──selectors── CameraRig ──setLookAt──▶ camera-controls
                                                     ▲                                               │ invalidate()
Canvas onCreated / context events ──setRenderer──────┤                                               ▼
DeveloperTower (onLoaded / onError) ──setAssetState──┤                                         R3F demand loop
RendererStatsProbe (after-render, 1 Hz trailing) ─setStats─┘
```

- Components subscribe with narrow selectors (`useWorldStore((s) => s.activeLocation)`), so a stats update re-renders the panel, not the scene.
- `navigationNonce` makes re-selecting the current location re-frame the camera.
- Nothing calls `setState` inside `useFrame`.

## Rendering decisions

| Decision | Why |
|---|---|
| `frameloop="demand"` | An idle world renders nothing. Camera-controls and React changes call `invalidate()`. Ambient animation is deliberately absent in Phase 1. |
| DPR `[1, maxDpr]` per tier (1 / 1.5 / 2) | Fill-rate is the main cost on integrated GPUs and phones. |
| Shadows: PCF (`"percentage"`), one caster light, ±70 m shadow camera | Avoids the deprecated PCFSoft warning; high texel density with 1024–2048 maps. |
| Canvas keyed by the shadow flag | Shadow support is compiled into materials; a remount is simpler and safer than recompiling. |
| Environment from Lightformers, `frames={1}` | Reflections for glass/metal without an HDR download or third-party CDN. |
| Unlit (`toneMapped: false`) emissive accents | Keeps electric blue and violet exact under tone mapping. |
| Instanced placeholder blocks | 2 draw calls for the whole skyline at any count. |
| Lazy `World3D` chunk | The shell and the 2D fallback never download three.js (88 kB vs. +300 kB gzip). |

## Failure handling

| Failure | Behaviour |
|---|---|
| No WebGL 2 | Probe at start-up → `rendererStatus: "unsupported"` → 2D map with an explanation |
| Canvas/scene throws | Error boundary → `"error"` → 2D map with the error message |
| 3D chunk fails to download | Error boundary around the lazy import → 2D map |
| GPU context lost | Alert banner and loading screen; the browser restores the context (`preventDefault` on loss), `SceneReadySignal` lifts the screen and the sky light is baked again. Anything else that is drawn once on the GPU must use `useContextRestores()` as its key |
| GLB fails | Same-size placeholder tower plus a "Placeholder shown" badge with the error text |

## Extending

- **New location:** add it to `WORLD_LOCATIONS` and `LOCATION_ORDER`. Navigation, the panel and the 2D map pick it up.
- **New model:** register it in `MODEL_ASSETS` with budgets, render it with `useManagedGLTF` + `mergeModel` (see `Landmarks.tsx`) inside `<ErrorBoundary>` + `<Suspense>`, and add a structure test like `tests/assets/landmarks.test.ts`.
- **New zone:** create a component under `features/world/scenes` and mount it conditionally. `useManagedGLTF` disposes its assets 1.5 s after the last user unmounts.
