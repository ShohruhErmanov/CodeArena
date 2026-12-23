# Phase 2: Developer Character & World — Implementation Report

Date: 2026-12-12 · Base: commit `592df19` (Phase 1) · Status: **complete**. Every acceptance criterion was verified by a test or in the browser; results are below.

## What was built

| Step | Delivered | Key files |
|---|---|---|
| A. Avatar asset | Original stylised developer (hoodie, backpack, glasses), 13-bone rig, rigid skinning, 7 recolourable materials, built by a Blender script | `scripts/blender/developer_avatar.py`, `public/assets/3d/characters/developer-avatar.glb`, `assets-src/blender/developer-avatar.blend` |
| B. Animation | Five real skeletal clips (Idle, Walk, Run, Jump, Land); state machine with hysteresis and minimum hold; cross-fades; speed-matched playback | `src/features/avatar/animations/*` |
| C. Controller | Fixed-step (60 Hz) kinematic controller: camera-relative input, acceleration/deceleration, sprint, gravity, coyote time, jump buffer, cooldown, step-up, ground snap, collision with buildings, world bounds | `src/features/character/controllers/characterController.ts`, `physics/collision.ts` |
| D. Camera | Third-person follow camera: drag orbit, wheel/pinch zoom (persisted), collision ray so it never enters buildings or the ground, eased follow, no cut when switching modes | `src/features/character/components/ThirdPersonCamera.tsx`, `camera/followCamera.ts` |
| E. Central Plaza | Explorable plaza with raised walkable deck, Developer Tower as solid and interactive building, spawn point | `src/features/world/config/*` |
| F. Tech District | Three Blender-made buildings (Innovation Hub, Cloud Data Center, Open Source Lab) from one layout JSON shared with the app, paving, glowing walkways, instanced street lamps, streamed by distance | `scripts/blender/tech_district.py`, `src/features/world/districts/TechDistrict.tsx`, `config/tech-district.layout.json` |
| G. Interactions | Registry of 8 interactive locations; proximity prompt; E / button / tap opens a modal 2D panel; Escape closes; movement paused while open | `src/features/locations/*` |
| H. Mobile | Joystick, sprint toggle, jump, interact button; drag-to-look and pinch-zoom on the 3D view; keyboard help hidden on touch devices | `src/features/character/input/TouchControls.tsx` |
| I. Performance & tests | District streaming with hysteresis, shadow frustum following the player, per-tier shadows, interpolated rendering, 98 tests | see `PERFORMANCE_GUIDELINES.md` (Phase 1) and below |
| World structure | Six districts with ids, names, descriptions, bounds, entry points, stream radius, building ids; placeholder landmarks for the four unbuilt districts; floating district labels; fast travel | `src/features/world/config/districts.ts`, `districts/LandmarkBuildings.tsx`, `districts/DistrictLabels.tsx` |

Phase 1 is preserved. The tour camera, location stops, quality tiers, loading overlay, 2D map and the asset pipeline all still work. A **Walk / Tour** switch in the city map (button at the bottom left; in the header until 2026-12-23) chooses between the two camera modes.

## Blender

- **MCP:** none available. The session's tool registry was searched again at the start of this phase, and no Blender server is configured.
- **Method:** local Blender 4.5.10 LTS, run headless with `--factory-startup` through `scripts/blender/run-blender.mjs`. The runner requires an export report and a non-empty GLB before it reports success.
- **Verification:** workbench renders of each clip (contact sheet) confirmed the bone rotation signs before any app code used the clips.

| Asset | Command | Result |
|---|---|---|
| Developer avatar | `npm run asset:avatar` | 136,108 B · 2,362 tris · 7 materials · 13 bones · clips Idle/Walk/Run/Jump/Land |
| Tech District | `npm run asset:tech` | 372,076 B · 7,184 tris · 3 building nodes (16 primitives) |
| Developer Tower | unchanged | 293,944 B · 6,056 tris |

All assets: `npm run assets`.

## Test results (final run)

| Check | Result |
|---|---|
| `npm run typecheck` | ✅ no errors |
| `npm run lint` | ✅ no errors, no warnings |
| `npm test` | ✅ **98/98** passed in 17 files (Phase 1: 22) |
| `npm run build` | ✅ shell 93 kB gzip; lazy 3D chunk 354 kB gzip |

New test coverage: character controller (14 tests: acceleration, sprint, facing, jump arc, no double jump, jump buffer, landing threshold, wall stop, wall slide, step-up, bounds, low obstacles), collision and raycasts, input store (key edges, Shift/toggle sprint, joystick clamp, release-all, disabled state, typing targets), animation state machine and anti-flicker, `AvatarAnimator` on the real GLB (poses the skeleton), district and building registries, location proximity with hysteresis, appearance, joystick dead zone, streaming hysteresis, and all GLB assets (structure, budgets, footprints vs registry, corrupt-file handling).

## Browser verification (production build, built-in Chromium, this machine)

Movement was driven through real `KeyboardEvent`/`PointerEvent` dispatch, and state was read through the opt-in `?debug` hook (`window.__codearena.runtime`, read-only).

| Criterion | Observed |
|---|---|
| Avatar loads | "Avatar: Loaded"; rigged model visible |
| Walk / run | W → Walk at 3.0 m/s; W+Shift → Run at 6.4 m/s |
| Jump / land | Space → Jump, y = 1.12 m airborne; touchdown → Land → Idle |
| Animations follow movement | Idle → Walk → Run → Idle → Jump → Land → Idle sampled in one run |
| Camera follows | Orbit drag changed yaw (80 px → −0.44 rad); wheel zoom reached 14 m; camera eased in after Tour → Walk |
| Collision | Sprinting into the tower stopped at z = 10.35 (face 10 + radius 0.35) |
| Plaza explorable | Deck step-up/down without leaving the ground (y 0.3 ↔ 0) |
| Tower interactive | Prompt "Developer Tower" at the door; E opened its dialog; S held while open moved 0.000 m |
| Correct interface | Developer Tower dialog: outfit + skin-tone picker (Violet applied live, saved to `localStorage`), career ladder |
| Mobile controls | 375×812 emulation: joystick, sprint and jump present; no keyboard help; joystick drag walked forward at 3 m/s; jump button jumped |
| 2D fallback | Map shows six districts, real footprints, tour markers |
| Phase 1 intact | Tour mode: Developer Tower stop flies the camera, Phase 1 panel content, keyboard tour controls |
| Console | No errors. One warning: fiber 9.8's own `THREE.Clock` deprecation. |
| Draw calls | 54–73 on High depending on view (Phase 1 was 33) |

**Not verified:** real phones and tablets (emulated viewport only), two-finger pinch zoom (implemented, but never exercised with real fingers), `prefers-reduced-motion` (cannot be emulated in the pane; the code path is reviewed only), and a browser without WebGL 2.

## Decisions

- **No Rapier.** The city is static boxes and cylinders on flat ground with one raised disc. A deterministic kinematic controller is exact for that, unit-tested, and avoids about 1.5 MB of WASM. Revisit when there are dynamic bodies, slopes or vehicles.
- **Rigid skinning.** Each body part is weighted 1.0 to one bone. That's reliable from a script, never tears, and is honest for a stylised low-poly character. Smooth weights need an artist pass.
- **Two camera modes.** Explore renders continuously (it's a game loop); Tour keeps Phase 1's on-demand rendering.
- **Hot state outside React.** Position, velocity, camera angles and the current clip live in a module-level runtime. Zustand stores carry only low-frequency changes (district, nearby location, open panel, preferences).
- **Persisted:** avatar appearance, camera distance and sensitivity. **Not persisted:** mode, position, anything gameplay- or economy-related.

## Remaining work (Phase 3+)

1. Build the Learning District (Phase 3), replacing its placeholder landmark with the same layout-JSON + Blender pipeline as Tech.
2. Artist-quality character: smooth skin weights, facial features, more outfits, hair variants (keep the material names).
3. Adaptive quality from real frame times, now valid in explore mode (continuous rendering); see `CHARACTER_CONTROLLER.md`.
4. Rapier if gameplay needs dynamic objects.
5. Playwright end-to-end tests for the flows above (the `?debug` hook makes them deterministic).
6. Accessibility: a focus trap for the location dialog and remappable keys.
7. Backend accounts, so the Developer Tower's career ladder and profile become real.
