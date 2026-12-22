# Full 3D Inventory (Phase 0 audit)

## Re-run after the reconstruction · 2026-12-15

Everything below this section describes the city before the reconstruction. What the shipped views are made of now:

| Seen in the world | Comes from | Simple shapes left |
|---|---|---|
| Ground, roads, plaza, signs | `city-streets.glb`, six `setting-*.glb` | One grass plane around the city |
| Eight buildings with doors | One GLB each, `landmarks-far.glb` in the distance | None |
| 36, 64 or 96 city blocks | `building-kit.glb` | None |
| Trees, lamps, benches, crossings | `street-props.glb` | None |
| Avatar | `developer-avatar-v3.glb` or `-lite`, wardrobe files | Soft contact shadow disc |
| Sky and light | Shader on a sphere, baked once for reflections | By design |
| Tower selection in the tour | Ring in `DeveloperTower.tsx` | Interface mark; its click boxes are invisible |

Shown only when a file is missing or still loading: `PlaceholderAvatar`, `PlaceholderTower`, `CentralPlaza`, `CityBlocks`, and the boxes in `DistrictSettings` and `Landmarks`. `CityMap2D` is the map for devices without WebGL 2. File sizes and checks: [acceptance record](3D_ACCEPTANCE_REPORT.md).

## Reconstruction audit · 2026-12-13 · current findings

The working copy on `feat/assessment-authoring` at `2a1f557ff78f4c705cd72c0c4658b240b19fecc9` already contained six draft documents, edits to two existing 3D guides and both npm manifests. The earlier inventory and measurements below are preserved with their original context. This pass independently checked the runtime, asset files and browser views. See the [acceptance record](3D_ACCEPTANCE_REPORT.md) for scope and [MCP status](BLENDER_MCP_SETUP.md) for the production blocker.

### Measured geometry

Bounds in metres use world X, Y, Z after Three.js scene transforms, with the avatar in its default pose. Vertex counts are sums across loaded primitives, including seams. GLB draw primitives exclude repeated passes, shadows and other scene content.

| Asset stem | Size X × Y × Z | Min → max | Vertices | Triangles | Materials / primitives | Registry ceiling in bytes / triangles |
|---|---|---|---:|---:|---:|---:|
| developer-avatar | 0.662 × 1.803 × 0.405 | (−0.331, 0, −0.233) → (0.331, 1.803, 0.172) | 1,257 | 2,362 | 7 / 7 | 600,000 / 15,000 |
| developer-tower | 20 × 63 × 20 | (−10, 0, −10) → (10, 63, 10) | 10,511 | 6,056 | 6 / 6 | 1,500,000 / 60,000 |
| tech-district | 52.16 × 24 × 53.49 | (46, 0, −97.1) → (98.16, 24, −43.61) | 13,265 | 7,184 | 6 / 16 | 1,200,000 / 30,000 |

All three are single-detail exports with zero UV-bearing primitives, zero image textures and no external buffers. No missing or non-unit normals were found at a 0.01 length tolerance. This check cannot detect reversed faces or prove manifold topology. The avatar has one skin across seven loaded render meshes. The 13-joint rig and five clips loaded and advanced in a Three.js mixer. The generators still need a UV export path and smooth deformation review. The measured Tech envelope includes trim beyond the layout boxes. Check individual façades and walking clearance against the [integration map](ASSET_INTEGRATION_MAP.md).

### Browser samples for the current working copy

The isolated production preview used the in-app browser, AMD Radeon graphics and WebGL 2. Samples are individual readings from the Scene panel after travel or quality changes. The desktop viewport was fixed at 1280 × 720 with a 1280 × 664 canvas. The first six rows show the travel circuit, starting at Learning after Tech. The return and fresh plaza readings differ. Keep both when reproducing performance.

| View | Profile | Draw calls | Triangles |
|---|---|---:|---:|
| Learning | High auto | 41 | 14,356 |
| Competition | High auto | 41 | 14,672 |
| Company | High auto | 39 | 14,328 |
| Marketplace | High auto | 45 | 14,532 |
| Tech | High auto | 69 | 26,742 |
| Central Plaza after travel | High auto | 76 | 27,422 |
| Same plaza after changing quality | Medium | 76 | 27,350 |
| Same plaza after changing quality | Low | 61 | 17,480 |
| City overview in Tour | High auto | 119 | 32,846 |
| Central Plaza after desktop reload | High auto | 69 | 27,250 |
| Central Plaza at 375 × 812, canvas 375 × 756 | Low auto | 27 | 10,756 |

Low after travel exceeded the proposed 60-call target by one. Recheck on a cold load and after tier changes before allocating new draws. The panel samples renderer counters. This pass measured no FPS, frame percentiles, device thermals or GPU memory. The earlier timing run in §8 was at different dimensions.

### What needs to change

* The tower reads well in overview, but the arrival camera crops the wordmark at desktop and phone widths. Give the entrance a visible low canopy, recessed doors and a pedestrian-scale sign within the current footprint. Preserve the camera and spawn.
* Tech, Learning, Company and Competition present dark corners or unmarked walls at arrival. Wrap wayfinding around the approach corner and continue paving to each +Z entrance. The Marketplace approach frames a bare pavilion across open ground. Use sheltered stalls and a planted boulevard to establish depth.
* The overview exposes repeated black volumes, a thin grid and disconnected paths. Connect the avenue ends to district streets and crossings. Use the existing placement seed for the skyline. Reserve the plaza edge for seating, trees, a fountain and accessible circulation. Include parks, low planting, intersection signals, street signs and bins as kit pieces. None are separate functioning systems today.
* The avatar backpack and cuffs read at spawn. The rigid posture and dark outfit merge with the plaza. Prioritise shoulder, knee and hand deformation, face detail and material separation. Only four colour presets and five skin tones currently persist. No authored wardrobe meshes or independent accessory bindings were found.
* No spatial skill tree, unlock scenes, collectible system, physical rank objects, elevator navigation, personal office, company simulation or playable interiors were found. Keep project, portfolio, assessment, skills, mentor and admin pages in 2D. The 25 proposed GLBs below include three replacements and five conditional interiors. They form an estimate, with no new exports accepted.

### Earlier audit record and detailed inventory

Date: 2026-12-13 · Branch `feat/assessment-authoring` · HEAD `2a1f557` · tree clean at audit start.
Scope: read-only audit of every 3D feature and asset. Nothing in `public/` or `assets-src/` was changed.
Installed versions (from `package.json`): three **0.187.0**, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, React 19.3.1, Vite 8.4.2.

Related: `3D_ARCHITECTURE.md`, `WORLD_ARCHITECTURE.md`, `ASSET_PIPELINE.md`, `PERFORMANCE_GUIDELINES.md` (still accurate; this file adds the quality verdicts and the replacement proposals).

## 1. Totals

| Count | Value |
|---|---|
| 3D features / systems found | **29** (section 3) |
| Production GLBs | **3** (802,128 B together, 15,602 triangles, no textures, no compression) |
| Blender sources | 3 `.blend` + 1 `.blend1` backup in `assets-src/blender/`; 3 generator scripts in `scripts/blender/` |
| `.fbx` / `.obj` / `.gltf` / KTX2 / HDR / image textures | **none** |
| Canvases | **1** (`src/three/components/ThreeDCanvas.tsx`, used only by `WorldExperience`) |
| Routes with 3D | **1** (`/` → `WorldPage`); the 22 other routes (including the `*` catch-all) are 2D and stay 2D |
| Visual elements audited (section 4) | 23: **keep 8 · upgrade 4 · create 11** (9 replacements of placeholder or procedural geometry, 2 missing families) |
| New Blender deliverables proposed | 25 GLBs (section 6) |

## 2. Routes and pages

| Route | Page | 3D? | Verdict |
|---|---|---|---|
| `/` | `WorldPage` → lazy `World3D` → `WorldExperience` → `ThreeDCanvas` + `DeveloperCityScene` | yes | the only 3D surface |
| `/` (no WebGL 2, renderer error, or "2D map" toggle) | `CityMap2D` (SVG from the same layout data) | 2D fallback | keep: required accessibility and failure path |
| `/developer` | `DeveloperPage`: profile, outfit and skin-tone swatches | 2D | keep 2D (optional later: a Blender-rendered avatar portrait PNG) |
| `/signin`, `/skills*`, `/assessments/attempts/:id`, `/admin/assessments*`, `/projects*`, `/portfolio/*`, `/mentor/*`, `*` | forms, tables, editors, dashboards | 2D | keep 2D (out of scope) |

## 3. Features and systems (29)

| # | Feature | Where | Quality verdict |
|---|---|---|---|
| 1 | Single WebGL 2 Canvas, DPR clamp, on-demand frames, context-loss handling | `src/three/components/ThreeDCanvas.tsx` | good, keep |
| 2 | WebGL 2 probe → 2D map | `src/three/utils/webgl.ts`, `WorldPage.tsx`, `CityMap2D.tsx` | good, keep |
| 3 | Lazy 3D chunk with error boundary | `src/pages/WorldPage.tsx`, `src/features/world/World3D.tsx` | good, keep |
| 4 | Quality tiers low/medium/high + auto | `src/features/world/config/quality.ts` | good; extend with LOD and texture tiers (plan phase 7) |
| 5 | Lighting: hemisphere, ambient, 1 shadow-casting directional, 2 point lights, Lightformer environment (no HDR) | `src/three/lighting/SceneLighting.tsx`, `lightingConfig.ts` | works; retune in the style guide once PBR textures exist |
| 6 | Shadow frustum that follows the player | `src/three/lighting/ShadowFollow.tsx` | good, keep |
| 7 | Player fill light | `src/three/lighting/FollowLight.tsx` | good, keep |
| 8 | Gradient sky shader | `src/features/world/components/SkyDome.tsx` | good, keep |
| 9 | Stars (drei) | `DeveloperCityScene.tsx` | keep |
| 10 | Ground plane 700×700 + drei infinite `Grid` | `src/features/world/components/Ground.tsx` | placeholder look (flat plane with a debug grid) |
| 11 | Central Plaza: deck cylinder, guide ring, 4 avenue boxes, 8 lane-light boxes | `src/features/world/components/CentralPlaza.tsx` | primitive-only |
| 12 | Placeholder city blocks: 36/64/96 identical unit cubes, instanced, with instanced rooflines | `CityBlocks.tsx`, `cityLayout.ts`, `worldLayout.ts` | primitive-only, repeated generic buildings |
| 13 | Developer Tower GLB + loading/fallback stand-in + tour selection ring | `DeveloperTower.tsx`, `PlaceholderTower.tsx` | Blender-made, good silhouette, flat-shaded untextured |
| 14 | Tech District: GLB (3 buildings) + procedural floor/walkways + instanced street lamps + fallback boxes | `src/features/world/districts/TechDistrict.tsx` | buildings Blender-made; floor and lamps primitive-only |
| 15 | Placeholder landmarks: Learning Academy, Coding Arena, Company HQ, Developer Marketplace | `src/features/world/districts/LandmarkBuildings.tsx` | primitive-only (boxes and cylinders) |
| 16 | District labels (troika `Text`, self-hosted Chakra Petch) | `src/features/world/districts/DistrictLabels.tsx` | good, keep |
| 17 | Avatar: skinned GLB, per-instance skeleton clone, material copies for outfits | `src/features/avatar/components/DeveloperAvatar.tsx` | Blender-made, stylised low-poly, rigid skinning, mitt hands, no face |
| 18 | Avatar placeholder capsule | `PlaceholderAvatar.tsx` | keep (fallback) |
| 19 | Animation state machine + `AvatarAnimator` (Idle/Walk/Run/Jump/Land) | `src/features/avatar/animations/*` | good, keep (contract for the new avatar) |
| 20 | Fixed-step kinematic controller | `src/features/character/controllers/characterController.ts` | good, keep |
| 21 | Collision: boxes and cylinders from `BUILDINGS` + placeholder blocks; plaza disc ground | `src/features/character/physics/collision.ts`, `worldLayout.ts` | good; colliders are data, not mesh-derived |
| 22 | Third-person camera with collision ray | `ThirdPersonCamera.tsx`, `camera/followCamera.ts` | good, keep |
| 23 | Tour camera (camera-controls) + keyboard camera + location stops | `CameraRig.tsx`, `useKeyboardCamera.ts`, `config/locations.ts` | good, keep |
| 24 | District registry + streaming with hysteresis + fast travel | `config/districts.ts`, `systems/DistrictStreaming.tsx`, `streaming.ts` | good; stream radius 150 m loads Tech at spawn (see risks) |
| 25 | Interaction registry, proximity prompt, 2D location panels | `src/features/locations/*` | good; "interiors" are 2D dialogs only |
| 26 | Touch controls (joystick, sprint, jump, interact, drag/pinch) | `src/features/character/input/TouchControls.tsx` | good, keep |
| 27 | Asset loader: `useManagedGLTF` (ref-counted dispose, meshopt on, Draco off), `GLBModel`, `assetRegistry` budgets | `src/three/loaders/*` | good; needs KTX2 + a self-hosted Draco decoder or meshopt-only policy |
| 28 | Renderer stats probe + info panel stats; `?debug` → `window.__codearena.runtime` (read-only) | `RendererStatsProbe.tsx`, `CharacterSystem.tsx` | good, keep |
| 29 | Blender headless pipeline + GLB structure tests | `scripts/blender/*`, `tests/assets/*` | good, keep (see `BLENDER_MCP_SETUP.md`) |

## 4. Visual elements: keep, upgrade or create

Search used: every `<Canvas>`, `useGLTF`, `useLoader`, `GLTFLoader`, `<primitive>`, `InstancedMesh`, and every built-in geometry (`box`, `cylinder`, `plane`, `sphere`, `capsule`, `ring`, `extrude`) in `src/`. There is no `useLoader`, no `ExtrudeGeometry` and no `new THREE.Group` in app code; `GLTFLoader` is used only through drei's `useGLTF` and in tests.

| Id | Element | Today | Verdict | Blender replacement |
|---|---|---|---|---|
| A1 | `developer-tower.glb` | 294 KB, 6,056 tris (4,900 of them signage text), 6 flat PBR materials, 1 mesh | **upgrade** | Tower v2: bevelled facade modules, mullion/window texture atlas (KTX2), lit lobby glazing, entrance canopy on the +Z face, LOD1/LOD2; same node name, footprint 20×20 m, height ≈63 m |
| A2 | `developer-avatar.glb` | 136 KB, 2,362 tris, 13 bones, rigid weights, mitt hands, no face, 7 materials | **upgrade** | Avatar v2: smooth weights, hands with thumb, simple face, hair cards, same 13 core bones + optional extra leaf bones, same clip and material names (see `ASSET_INTEGRATION_MAP.md`) |
| A3 | `tech-district.glb` | 372 KB, 7,184 tris, 3 nodes, 16 primitives | **upgrade** | Restyle to the v2 style guide, add entrances and rooftop detail; keep `Tech_<id>` nodes and footprints |
| A4 | Ground plane + debug grid | flat 700×700 plane, shader grid | **create** (grid: keep as a Low-tier/debug option) | `city-ground` kit: asphalt road tiles, kerbs, sidewalks, crossings, a ground texture atlas |
| A5 | Central Plaza (deck, ring, avenues, lane lights) | 15 primitive meshes | **create** | `central-plaza.glb`: paved deck with steps, inlaid light ring, planters, benches, avenue mouths |
| A6 | Placeholder city blocks (+ rooflines) | up to 96 identical unit cubes, 2 instanced draws | **create** | modular `building-kit` (6–8 footprint variants × 3 heights, rooftop units) placed by layout JSON and instanced per variant |
| A7 | Learning Academy landmark | 3 boxes | **create** | `learning-district.glb` (academy + labs), layout JSON like Tech |
| A8 | Coding Arena landmark | 3 cylinders | **create** | `competition-district.glb` (arena bowl, screens) |
| A9 | Company HQ landmark | glass box + 3 bands + cap | **create** | `company-district.glb` (HQ towers) |
| A10 | Developer Marketplace pavilion | slab + 4 posts + glass box | **create** | `marketplace-district.glb` (stalls along the boulevard) |
| A11 | Tech floor, walkways, glowing edges | 7 primitive meshes | **create** | fold into `tech-district.glb` or the ground kit |
| A12 | Tech street lamps | instanced 6-sided cylinder + box | **create** | `prop-street-lamp.glb` (instanced, LOD) |
| A13 | Props in general | none exist beyond the lamps | **create** | props pack (section 6) |
| A14 | Interiors | none; buildings open 2D dialogs | **create** (later) | Developer Tower lobby first; other interiors after their districts |
| K1 | SkyDome | shader sphere | **keep** | — |
| K2 | Stars | drei points | **keep** | — |
| K3 | PlaceholderTower | box stand-in | **keep** (fallback by design) | — |
| K4 | PlaceholderAvatar | capsule | **keep** (fallback) | — |
| K5 | TechDistrictFallback | boxes per footprint | **keep** (fallback); generalise per district | — |
| K6 | Tour selection ring | ring mesh | **keep** | — |
| K7 | District labels | troika text | **keep** | — |
| K8 | 2D map (`CityMap2D`) | SVG | **keep** (fallback, not a 3D stand-in to replace) | — |
| U4 | Lighting rig | code | **upgrade** (retune, not Blender) | baked AO in textures; optional light-probe later |

Placeholder or primitive-only geometry: A4, A5, A6, A7–A10, A11, A12. Repeated generic buildings: A6 (every block is the same cube scaled). Flat or CSS stand-ins for 3D: the 2D location dialogs that stand in for interiors (A14); `CityMap2D` is an intentional fallback and stays.

## 5. Assets on disk

| File | Bytes | Triangles | Materials | Meshes / primitives | Skins / clips | Generator |
|---|---|---|---|---|---|---|
| `public/assets/3d/buildings/developer-tower.glb` | 293,944 | 6,056 | 6 | 1 / 6 | — | `scripts/blender/developer_tower.py` (`npm run asset:tower`) |
| `public/assets/3d/characters/developer-avatar.glb` | 136,108 | 2,362 | 7 | 1 / 7 | 1 skin, 13 bones / Idle 2.03 s, Walk 1.03 s, Run 0.63 s, Jump 0.50 s, Land 0.43 s | `developer_avatar.py` (`asset:avatar`) |
| `public/assets/3d/districts/tech-district.glb` | 372,076 | 7,184 | 6 | 3 / 16 | — | `tech_district.py` (`asset:tech`) |
| `assets-src/blender/developer-tower.blend` (+ `.blend1`) | 198,589 (198,618) | | | | | saved by the script |
| `assets-src/blender/developer-avatar.blend` | 139,487 | | | | | |
| `assets-src/blender/tech-district.blend` | 224,797 | | | | | |

All three GLBs: glTF 2.0 binary, generator "Khronos glTF Blender I/O v4.5.51", only extension `KHR_materials_emissive_strength`, no textures, no Draco/meshopt/quantization. Re-verified in this audit by parsing each with three's `GLTFLoader` (triangle counts above). Licence: original, script-generated in this repository.

## 6. Proposed Blender deliverables (25)

| Group | Files | Count |
|---|---|---|
| Upgrades | `developer-tower.glb`, `developer-avatar.glb`, `tech-district.glb` | 3 |
| City | `central-plaza.glb`, `city-ground-kit.glb`, `building-kit.glb` | 3 |
| Districts | `learning-district.glb`, `competition-district.glb`, `company-district.glb`, `marketplace-district.glb` | 4 |
| Interiors | `developer-tower-lobby.glb` (+ later academy classroom, arena hall, HQ office, market hall) | 1 + 4 |
| Props | street lamp, bench, planter/tree, bollard, info kiosk, holo-billboard, terminal desk, bike rack, trash bin, barrier | 10 |

## 7. Tests and build config relevant to 3D

- `tests/assets/developer-tower.test.ts`, `phase2-assets.test.ts`, `avatar-animator.test.ts`: GLB structure, node names, materials, budgets, footprints vs `BUILDINGS`, bones, clips. These are the regression net for any replacement.
- Unit tests for controller, collision, input, streaming, districts, proximity, quality, appearance, disposal, webgl probe. `npm test`: **127/127 passed** (19 files) during this audit.
- `vite.config.ts`: `chunkSizeWarningLimit: 1400` for the lazy 3D chunk; no asset plugin; GLBs are served from `public/` unhashed.
- No Playwright E2E yet (planned since Phase 1).

## 8. Measured baseline (2026-12-13)

Setup: `npm run build` then `vite preview` (production build), built-in Chromium, `?debug`, AMD Radeon integrated GPU, Graphics "High (auto)", desktop pane 676×618 CSS px at DPR 1.25 (canvas 845×772). The display refreshes at ~144 Hz and rAF is vsync-capped, so **143 fps means "at the cap", not headroom**. Draw calls and triangles were counted by wrapping `WebGL2RenderingContext` draw calls (shadow pass included) and matched the info panel exactly where both were read (Tech 66 / 25,434; overview 108 / 31,010). Each sample is 5 s (3.5 s for the tour flight).

| View | Draw calls | Triangles / frame | FPS avg | Frame p50 / p95 / max (ms) |
|---|---|---|---|---|
| Explore, Central Plaza spawn (0, 23) | 56 | 21,826 | 143.2 | 7.0 / 7.1 / 17.8 |
| Explore, Tech District entry (40, −40) | 66 | 25,434 | 143.7 | 7.0 / 7.1 / 7.8 |
| Explore, Learning District entry (−40, −40) | 38 | 14,252 | 143.7 | 7.0 / 7.1 / 8.0 |
| Tour, flight Developer Tower → City overview | 108 | 31,010 | 132.2 | 7.0 / 10.6 / 14.8 |
| Tour, idle | 0 frames rendered (on demand) | — | — | — |
| Explore, plaza, 375×812 mobile emulation (auto → Low, canvas 375×756 at DPR 1) | 27 | 10,756 | 143.7 | — / 7.1 / — |

| Size | Raw | Gzip |
|---|---|---|
| Shell JS `index-*.js` | 398,994 B | 128.37 kB |
| Lazy 3D chunk `World3D-*.js` | 1,263,776 B | 353.85 kB |
| CSS | 53,279 B | 13.39 kB |
| GLBs (3) | 802,128 B | served uncompressed by `vite preview` |
| Fonts (woff2, 2) | 55,680 B | |

Other: JS heap 27 MB after visiting three districts. All three GLBs are requested on the first visit to `/`: tower and avatar are preloaded by `World3D.tsx`, and Tech streams in at spawn because the plaza is inside its 150 m radius. Console: one expected warning (`THREE.Clock` deprecation from fiber 9.8) and `GET /api/auth/session → 502` because the API was not running (not a 3D issue).

Not measured: real phones or tablets, a 60 Hz display, GPU time per pass (needs a GPU timer query or Spector.js), Medium tier on its own.
