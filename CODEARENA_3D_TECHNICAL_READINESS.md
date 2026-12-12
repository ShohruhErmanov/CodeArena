# CodeArena — 3D Technical Readiness

Date: 2026-12-12. **Measured** items were tested on this machine. **Planned** items are the target
approach; there is no code yet.

## 1. Rendering — measured

Probe page run in the Claude desktop app's built-in Chromium 156 (ANGLE, D3D11):

| Check | Result |
|---|---|
| WebGL 1 | ✅ |
| WebGL 2 | ✅ (baseline for CodeArena) |
| GPU | AMD Radeon integrated graphics via ANGLE / Direct3D 11 |
| `MAX_TEXTURE_SIZE` | 16384 |
| MSAA samples | 8 |
| Float render targets (`EXT_color_buffer_float`) | ✅ (HDR post-processing works) |
| Anisotropic filtering | ✅ |
| Compressed textures | S3TC ✅, BPTC ✅, ETC ✗, ASTC ✗ (typical desktop). **KTX2/Basis is required** so mobile receives ETC/ASTC. |
| WebGPU (`navigator.gpu`) | ✗ in this embedded browser. Keep WebGL2 as the target; WebGPU is optional later. |
| CPU threads | 16 (Web Workers viable for asset decoding and pathfinding) |

An integrated GPU is a realistic **mid-tier development target**. If it runs well here, it runs on most student laptops.

## 2. Library compatibility — npm registry today

| Package | Latest | Compatibility |
|---|---|---|
| `three` | 0.187.0 | fiber needs ≥0.156, drei ≥0.159 ✅ |
| `@react-three/fiber` | 9.8.2 | peer `react >=19 <19.4` ✅ with react 19.3.1 |
| `@react-three/drei` | 10.7.9 | peer fiber ^9, react ^19 ✅ |
| `@react-three/postprocessing` | 3.2.2 | fiber 9 line |
| `@react-three/rapier` | 2.2.0 | physics option |
| `react` | 19.3.1 | ✅ |
| `vite` | 8.4.2 | Node ^20.19 or ≥22.12 ✅ (Node 20 is EOL; see below) |
| `typescript` | 7.0.2 (native compiler) | Check tooling support; 5.x/6.x fallback if a plugin lags |
| `zustand` / `motion` / `tailwindcss` | 5.1.0 / 15.0.2 / 4.3.5 | ✅ |
| `@gltf-transform/cli` | 4.5.1 | Draco, meshopt, KTX2 (needs KTX-Software for `etc1s`/`uastc`) |
| `@nestjs/core` | 12.6.3 | Node ≥20 |
| `prisma` | `latest` tag = **8.0.0-rc.43**; stable 7.10.1 | ⚠ Pin **7.10.1** (the installed skills target v7). The 8.0 RC needs Node ^22.18. |
| `bullmq` / `ioredis` | 6.7.14 / 6.1.1 | ✅ |
| `vitest` / `@playwright/test` | 5.1.2 / 1.66.0 | ✅ |

Skill coverage matches: `threejs-react-three-fiber` targets fiber 9.8 / drei 10.7 / React 19.2, and the
`threejs-*` skills target r186 (one minor behind r187).

## 3. 3D assets — planned

| Topic | Approach | Skill |
|---|---|---|
| Format | glTF 2.0 binary (`.glb`) only | `threejs-loaders` |
| Authoring | Blender → GLB (apply transforms, one material per atlas, named animation clips) | `blender-web-pipeline` |
| Geometry compression | meshopt (fast decode) by default; Draco for very dense static meshes | `threejs-asset-pipeline` |
| Textures | KTX2: ETC1S for albedo, UASTC for normal/ORM; max 2048² (1024² on mobile) | `threejs-textures`, `threejs-asset-pipeline` |
| Decoders | Self-host the Draco, meshopt and Basis transcoders under `/public/decoders` (no third-party CDN) | `threejs-loaders` |
| Loading | One chunk per zone, `useGLTF.preload` for the next zone, Suspense plus a progress screen (`useProgress`) | `threejs-react-three-fiber` |

## 4. Animation — planned

| Topic | Approach | Skill |
|---|---|---|
| Playback | `AnimationMixer` via drei `useAnimations`; one mixer per avatar | `threejs-animation` |
| Character states | idle / walk / run / sit-at-desk / type / celebrate; crossfade 0.2–0.3 s; state machine in Zustand | `threejs-animation` |
| Interaction animations | Doors, monitors, reward chests: short clips or spring-based procedural motion | `threejs-animation`, `threejs-interaction` |
| Retargeting | One shared skeleton across avatars, so clips are reusable and customisation is just mesh/material swaps | `blender-web-pipeline` |

## 5. Performance — planned budgets

| Technique | Plan | Skill |
|---|---|---|
| Draw calls | ≤150 desktop / ≤60 mobile per frame | `threejs-performance` |
| Instancing | `InstancedMesh` / drei `<Instances>` for desks, chairs, plants, crowds | `threejs-geometry` |
| LOD | drei `<Detailed>`; LOD meshes generated in Blender | `threejs-performance`, `blender-web-pipeline` |
| Frustum culling | On by default; correct bounding spheres for skinned meshes | `threejs-performance` |
| Texture compression | KTX2 everywhere (see §3) | `threejs-textures` |
| Lazy loading | Zone-based code and asset splitting | `threejs-react-three-fiber` |
| Memory | Dispose geometry, materials and textures on zone exit; watch `renderer.info.memory` | `threejs-performance` |
| Adaptive quality | drei `<PerformanceMonitor>` + `<AdaptiveDpr>`; tiers Low/Med/High (shadows, post-FX, DPR cap 1.5) | `threejs-performance`, `threejs-postprocessing` |
| Frame loop | `frameloop="demand"` for dashboards and static views; `always` only in live 3D zones | `threejs-react-three-fiber` |

## 6. User experience — planned

| Topic | Plan |
|---|---|
| Desktop controls | WASD + mouse look in the world; click-to-move as an alternative |
| Keyboard | Every 3D interaction also reachable from a 2D menu (focusable HUD). Never require precise aiming. |
| Mouse | Raycast picking with hover outline (`threejs-interaction`) |
| Touch | Virtual joystick + tap-to-interact; pinch zoom on overview maps |
| Mobile fallback | If there is no WebGL2 or the device is low-tier, offer a **2D mode** (all learning, coding, economy and career features work without 3D) |
| Loading screens | Progress bar from `useProgress`, tips carousel, cancellable |
| Reduced motion | `prefers-reduced-motion` → no camera shake or auto-camera moves, shorter transitions, post-FX off |
| Accessibility | Coding labs, shop and dashboards are standard DOM (shadcn) reviewed with `web-design-guidelines` |

## 7. Readiness verdict

| Area | Status |
|---|---|
| Browser rendering capability | ✅ Ready (WebGL2 + float RT + S3TC/BPTC) |
| Library compatibility | ✅ Ready, if Prisma is pinned to 7.x |
| AI skill coverage for 3D | ✅ 14 skills (rendering, assets, animation, shaders, post, interaction, performance) |
| Toolchain | ⚠ Upgrade Node 20 → 22/24 LTS, start Docker, install Blender, add a KTX-Software CLI for `gltf-transform` KTX2 |
| Physics / game architecture skills | ⚠ Gap. Write project skills after the first vertical slice. |
| WebGPU | ℹ Not available in the embedded browser; not needed for v1 |
