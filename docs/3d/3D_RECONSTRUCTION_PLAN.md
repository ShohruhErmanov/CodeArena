# 3D Reconstruction Plan

## Current delivery plan · 2026-12-13

**Done, 2026-12-15.** All phases are finished, including the final audit. The result, the evidence and the open items are in the [acceptance record](3D_ACCEPTANCE_REPORT.md#phase-9-final-audit--2026-12-15). The work was split a little differently from the table: customization and integration had their own phases, and walkable interiors were not built.

**2026-12-15: Phases 0, 1, 2 (developer avatar) and 3 (character controller visuals) are done** ([evidence](3D_ACCEPTANCE_REPORT.md)); the avatar's lighter version for Low moved to the optimisation phase. From here the order is: Central Plaza and main city, six districts, eight interactive buildings, avatar customization, integration and optimisation, final audit. It replaces the phase numbers in the table below where they differ; the evidence column still applies. The following table governs the reconstruction and supersedes conflicting proposals in the earlier draft below. In particular, author in editable Blender scenes through MCP. Only use a controlled script for an unsupported individual operation after connection. Never run the existing generators against a working source. Compression remains conditional on measured benefit.

| Phase | Smallest reviewable unit | Evidence needed before advancing |
|---|---|---|
| 0 · Audit | [Inventory](FULL_3D_INVENTORY.md), [map](ASSET_INTEGRATION_MAP.md) and isolated MCP probe | Preserve current files. Confirm scratch scene identity, re-open and parse the probe. The probe remains blocked. |
| 1 · Foundation | [Style guide](WORLD_STYLE_GUIDE.md) and [pipeline](BLENDER_PIPELINE.md), then one façade bay with paving and a human scale reference | Compare Blender and in-app renders under identical framing. Verify Low without shadows. Establish plain GLB as the reference before testing optional encodings. |
| 2 · Character | Candidate avatar with current rig, then five clips and four colour presets | Compare front, side, back and joint extremes. Run skeleton, animator, appearance, movement and input tests, then walk, sprint, jump and land on the plaza. Preserve the previous file and capsule fallback. |
| 3 · City | One plaza-to-Tech street section, then the plaza ring, connected routes and skyline kit | Walk from spawn to the tower and Tech, including both sides of each crossing. Check camera clearance, overview and map. Use instanced street furniture from phase 6 as needed. |
| 4 · Districts | Upgrade Tech first to prove the shared layout. Then Learning, Competition, Company and Marketplace individually | Keep preview states and panels. Verify each entry, angle of approach, load, eviction, failed-load fallback and exit. Measure a second circuit for leaked resources. |
| 5 · Buildings | Tower entrance, façade and roof, followed by supported exterior detail | Preserve the +Z prompt and 2D dialog. Physical interiors remain conditional on a defined navigation, collision and return-state contract. No such transition exists at this revision. |
| 6 · Props | One shared street kit, then district fixtures and vegetation | Maintain clear paths, consistent solid prop colliders and stable interaction points at every quality tier. Defer interior props until a room is supported. |
| 7 · Optimisation | One measured change at a time to batching, LOD, streaming or decoding | Compare each tier with the [current readings](FULL_3D_INVENTORY.md), including repeated travel, the Low desktop overrun and a physical phone. Reject regressions in memory, load time or readability. |
| 8 · Acceptance | [Acceptance record](3D_ACCEPTANCE_REPORT.md) with before/after evidence per asset | Reopen sources, verify exports, run frontend checks and applicable integration suites, inspect all travel points and inputs. Record every remaining gap. |

Keep the original paths recoverable until acceptance. A rejected candidate remains outside the public path. Re-test the original model in the same scene before investigating any controller change. No phase authorizes new product features, route changes, commits or pushes.

## Earlier planning notes · historical proposals

Goal: Blender becomes the source of truth for every production 3D asset (avatar, city, districts, Developer Tower, buildings, interiors, props), built by reviewable scripts in `scripts/blender/`, without breaking the gameplay contracts in `ASSET_INTEGRATION_MAP.md`.

Status: **Phase 0 (audit and plan) done on 2026-12-13.** Nothing below has started; each phase needs approval.
Inputs: `FULL_3D_INVENTORY.md` (what exists, measured baseline), `BLENDER_MCP_SETUP.md` (tooling), `ASSET_NAMING_CONVENTIONS.md`, `ASSET_OPTIMIZATION_GUIDELINES.md`.

## Ground rules for every phase

1. Headless Blender scripts are the source; `.blend` files are saved outputs. MCP, if ever connected, is for inspection only.
2. Original work only: no downloaded models, textures, HDRIs or AI-generated meshes. Procedural textures are baked in Blender.
3. One asset (or one district) per change, each with: script + `.blend` + GLB + registry budget + asset test + browser check + the budget table from `ASSET_OPTIMIZATION_GUIDELINES.md` §1.
4. Never overwrite a shipped GLB until the replacement passes its tests; old versions stay recoverable through git.
5. Gates per phase: `npm run typecheck`, `lint`, `test`, `build`, plus a browser check of explore, tour, Low tier on a 375×812 viewport, and the 2D map.
6. Backend, database, auth, progression and economy are out of scope throughout.

## Phases

### Phase 1: Visual foundation and style guide

- Style guide `docs/3d/STYLE_GUIDE.md`: shape language (chamfered, stepped, light strips), palette (extend `palette.ts`; the scripts read the same values), material library `CA_*` with roughness/metalness ranges, texel density (e.g. 256 px/m buildings, 512 px/m props, 1024 px/m avatar), lighting targets (night city; exposure per zone), signage typography.
- Shared Blender library `scripts/blender/lib/` (materials, bevel/weighted-normal helpers, join-by-material, LOD builder, export + report): de-duplicates the three current scripts.
- Pipeline decision (needs approval: dev dependency): `@gltf-transform/cli` for meshopt + quantization + KTX2, and KTX-Software for encoding; self-host the basis transcoder; add `KTX2Loader` to `useManagedGLTF`; update asset tests to read structure from the GLB JSON when textures are present.
- Look-dev scene: one reference block rendered in EEVEE headless, plus the same block in the app, to agree the look before mass production.
- Exit: style guide approved; one textured, meshopt+KTX2 test asset loads in the app through the new path; budgets unchanged.

### Phase 2: Core avatar (rig + Idle/Walk/Run/Jump/Land)

- `developer_avatar.py` v2: same proportions (1.80 m), smooth automatic weights (verified headless) with weight clean-up, hands with thumbs, simple face, hair, hoodie folds in normal map or geometry; same 13 core bones plus optional leaf bones (`hand.*`, `foot.*`).
- Re-key the five clips on the same bone names and lengths (Idle 2.0 s, Walk 1.0 s, Run 0.6 s, Jump 0.5 s, Land 0.4 s), in place; keep stride lengths matched to 3.0 / 6.4 m/s.
- Keep the seven `CA_Avatar_*` slots and recolouring (mask or untextured slots); LOD1 for the Low tier.
- Update the bone-count test deliberately if leaf bones are added.
- Exit: all avatar tests pass; browser shows Idle→Walk→Run→Jump→Land with no foot sliding at both speeds; outfit and skin tone recolour live; Low tier uses LOD1.

### Phase 3: Main city

> **Done 2026-12-15** as Phase 4 of the user's phase list, together with the props of Phase 6 below. Built as `environment/{city-streets,building-kit,street-props}.glb`. Results and open points: [acceptance record](3D_ACCEPTANCE_REPORT.md).

- `city-ground-kit.glb`: roads, kerbs, sidewalks, crossings along the four avenues; replaces the flat plane (keep the grid as a Low/debug option).
- `central-plaza.glb`: deck with steps at the exact 24 m radius and 0.3 m height, inlaid light ring, planters, benches.
- `building-kit.glb`: 6–8 modular facades × heights with rooftop units; `CityBlocks` places kit variants from `cityBlocksFor()` data as instanced pieces (keeps colliders and the 2D map unchanged).
- Exit: plaza walkable exactly as before (controller tests + browser), draw calls within budget at the overview stop, no generic cube visible from the plaza.

### Phase 4: Districts

> **Settings done 2026-12-15** as Phase 5 of the user's phase list: ground, paths, furniture and signs of all six districts. The buildings followed the same day as Phase 6 of that list: one GLB per building instead of one per district. Retuning `streamRadius` below is open too: it changes the streaming contract, so it needs the user's decision.

Order: Learning → Competition → Company → Marketplace (matches the product phases in `DISTRICT_SYSTEM.md`), each following the Tech pattern: `<district>-district.layout.json` shared by script and app, one GLB, a `<District>` component behind `DistrictStreaming`, a same-footprint fallback, the footprint test. Restyle Tech to the style guide in the same phase.
- Retune `streamRadius` (150 m now streams Tech at spawn) so only the near districts load.
- Exit per district: footprint test, interaction point reachable, landmark placeholder removed, budget table reported.

### Phase 5: Developer Tower v2 and interiors

> **Tower v2 done 2026-12-15** (`developer-tower-v2.glb`, with the other seven buildings). Signs stayed raised letters, and the far version is a shared file instead of LOD nodes. Interiors are not built; the lobbies are only visible through the glass.

- Tower v2: facade modules, window atlas, lobby glazing and an entrance canopy on +Z, signage moved from text meshes to texture (frees ≈4,900 triangles), LOD1/LOD2. Same name, footprint and height (or new tour stops in the same change).
- `developer-tower-lobby.glb`: first interior; entered from the door (fade, reduced-motion aware); the existing 2D panel remains the UI inside. Interior colliders as data.
- Later interiors (academy classroom, arena hall, HQ office, market hall) follow their districts.
- Exit: tower tests updated deliberately; entering and leaving the lobby keeps the player state; draw calls in the lobby within budget.

### Phase 6: Props

> **Street furniture done 2026-12-15** (`street-props.glb`, `streetProps.ts`). Kiosk, holo-billboard, terminal desk and bike rack were not built.

- Props pack (10): street lamp, bench, planter/tree, bollard, info kiosk, holo-billboard, terminal desk, bike rack, bin, barrier; one shared atlas; LOD1 each.
- `PropField` component: instanced per piece from layout JSON; density scales with quality tier; solid props get small collider boxes in data.
- Exit: Tech lamps replaced by the lamp prop; prop draw calls ≤ 1 per piece per pass.

> **Avatar customization done 2026-12-15** as Phase 7 of the user's phase list ([evidence](3D_ACCEPTANCE_REPORT.md)). The section below is Phase 8 of that list.

> **Integration and optimisation done 2026-12-15** ([evidence](3D_ACCEPTANCE_REPORT.md)), except KTX2 (not needed at the measured 20 MB of textures), the Playwright tests (they need a new dependency), and the 60 Hz and real-phone measurements (no such device was available). Next is the final audit.

### Phase 7: Integration and optimisation

- LOD switching (three `LOD`) for buildings and avatar; instancing audit; KTX2 + meshopt on every asset; texture size caps per tier.
- Low / Medium / High profiles extended (`quality.ts`): LOD bias, texture cap, prop density, interior streaming (see `ASSET_OPTIMIZATION_GUIDELINES.md` §6).
- Measured adaptive quality in explore mode (frame-time sampler, not drei `PerformanceMonitor` under on-demand rendering).
- Playwright smoke tests using `?debug` (canvas present, assets loaded, walk, enter a building, 2D toggle).
- Exit: budget table met on High, Medium and Low; a 60 Hz measurement and, if available, one real phone.

### Phase 8: Acceptance

- Re-run the Phase 0 inventory: no primitive-only placeholder left in shipped views except the deliberate fallbacks (`PlaceholderTower`, `PlaceholderAvatar`, district fallbacks, `CityMap2D`).
- All contracts in `ASSET_INTEGRATION_MAP.md` re-verified; full gates green; before/after baseline comparison; licence statement for every asset (original, script-generated).

## Recommended execution order

1 → (pipeline part of 7: optimisation tooling) → 2 → 3 → 6 (props needed to dress the city) → 4 → 5 → rest of 7 → 8.

Reasons: the style guide and the compression path decide every later file, so they come first; the avatar is the most visible asset and has the tightest contract; the main city and props are seen at spawn; districts and interiors follow the product phases.

## Top risks

| Risk | Mitigation |
|---|---|
| Replacing meshes silently breaks colliders, interactions or the 2D map | gameplay stays data-driven; footprint tests per asset; same-footprint fallbacks |
| Avatar v2 breaks clips or the state machine (bone names, clip names, stride, scale, facing, material slots) | keep the 13 core bones and names; tests first; browser check at both speeds |
| No compression path for textures yet (meshopt/KTX2 need a dev dependency; Draco disabled to avoid a CDN) | decide in Phase 1; self-host transcoders; no textured asset ships before that |
| Draw calls grow with kits and props (now 38–108 on High) | instancing per piece, atlases, one primitive per material, LOD, per-phase budget table |
| Performance headroom unknown: measurements were vsync-capped at 144 Hz on one desktop, no real phone | add a 60 Hz and phone measurement in Phase 7; GPU timer queries |
| Blender MCP add-on can download third-party assets and runs arbitrary code on :9876 | MCP not used for production; integrations off; scripts remain the source |
| Script-authored art quality ceiling (stylised low-poly) | agree the look in Phase 1 look-dev before mass production; allow artist-edited `.blend` only if exported through the same conventions and tests |
| Streaming radius loads neighbouring districts at spawn | retune in Phase 4 |
| Shared working tree with other sessions | each phase touches only its asset, script, component and tests |
