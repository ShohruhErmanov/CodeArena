# Asset Integration Map

## Arrival and interaction coordinates · verified at 2a1f557

All pairs are world X/Z in metres. A row uses the same building and interaction ID. The travel destination is distinct from the proximity point. Place signage at both. A door faces +Z. `frontOf()` adds 3 m to the tower's south edge and 3.5 m elsewhere.

| District | Travel entry | Building and interaction | Centre | Width × depth × height | Prompt centre / radius |
|---|---|---|---|---|---|
| central-plaza | 0, 23 | developer-tower | 0, 0 | 20 × 20 × 63 | 0, 13 / 6 |
| tech | 40, −40 | innovation-hub | 56, −52 | 20 × 14 × 24 | 56, −41.5 / 5.5 |
| tech | 40, −40 | cloud-data-center | 90, −56 | 16 × 24 × 12 | 90, −40.5 / 5.5 |
| tech | 40, −40 | open-source-lab | 60, −88 | 18 × 18 × 16 | 60, −75.5 / 5.5 |
| learning | −40, −40 | learning-academy | −58, −56 | 22 × 16 × 14 | −58, −44.5 / 6 |
| competition | −40, 40 | coding-arena | −60, 58 | Ø26 × 12 high | −60, 74.5 / 7 |
| company | 40, 40 | company-hq | 58, 56 | 16 × 16 × 30 | 58, 67.5 / 6 |
| marketplace | 0, 36 | developer-marketplace | 0, 84 | 16 × 12 × 8 | 0, 93.5 / 6 |

The last three entries approach from smaller Z than their doors. Keep a continuous route around the building. No new interaction IDs or room mounts are approved by this map. The interior and prop rows below describe future options.

**Runtime dependencies**

* `src/features/world/config/{districts.ts,buildings.ts,worldLayout.ts,tech-district.layout.json}` → fixed building colliders and tier-dependent filler boxes. The SVG map uses the same registries with a fixed 64-block sample. Keep its symbolic layout independent of visible LOD.
* `src/features/locations/registry/locations.ts` → proximity → `InteractionPrompt` → `LocationPanel`. The tower panel exposes outfit and skin controls as well as career information. Neither asset readiness nor a travel action grants an interior route.
* `DistrictStreaming` checks player position or the tour target at 4 Hz with 30 m release hysteresis. The detailed buildings and all six district settings are mounted this way; `landmarks-far.glb` draws every building that is not. On High every district is within reach at spawn; Medium and Low cap the reach at 115 m and 110 m (`streamReach` in `quality.ts`).
* One glTF avatar mesh becomes eight render meshes sharing one rig. Preserve per-instance skeleton and material ownership. The test checks the 13 core bones and the four leaves. Test all primitives and any new parts before changing the rig. Avoid independent culling of animated limbs.

Every asset, the component that renders it, its district, and the contracts a Blender replacement must keep. **Gameplay data is not derived from meshes**: colliders, interaction points, the 2D map and streaming all come from the registries in `src/features/world/config/` and `src/features/locations/registry/`. A new mesh must match that data; changing the data is a separate, tested change.

## 1. Map

| Asset (current → planned) | Rendered by | District | Interaction | Collision | Camera |
|---|---|---|---|---|---|
| `buildings/developer-tower-v2.glb` (done) | `world/districts/Landmarks.tsx`; until it is there or if it fails: its part of `landmarks-far.glb` | `central-plaza` | location `developer-tower`, panel `developer-tower`, point `frontOf(…, 3)` = (0, 13), radius 6 | box, centre (0, 0), 20×20 m, height 63 | tour stop `tower`; a tour click on the invisible boxes in `DeveloperTower.tsx` flies the camera; follow-camera ray uses the box collider |
| `characters/developer-avatar-v3.glb`, `characters/avatar-wardrobe.glb`, and `developer-avatar-lite.glb`, `avatar-wardrobe-lite.glb` on Low (done; versions 1 and 2 are kept) | `avatar/components/DeveloperAvatar.tsx` (`useDressedAvatar` + `AvatarAnimator`), and the dialog's `AvatarPreview.tsx`; fallback `PlaceholderAvatar` | — (player) | — | circle r 0.35 m (controller config, not the mesh) | pivot 1.55 m above the feet; distance 2.5–14 m |
| `buildings/{innovation-hub,cloud-data-center,open-source-lab}.glb` (done) | `world/districts/Landmarks.tsx`; until it is there or if it fails: its part of `landmarks-far.glb` | `tech` | same ids (panel `district-info`) | boxes from `tech-district.layout.json` | follow-camera ray vs those boxes |
| Tech floor, walkways, lamps (done) | ground in `city-streets.glb`, lamps in `street-props.glb` | `tech` | — | lamps are now solid | not in the camera ray |
| `environment/city-streets.glb` (done) | `world/components/CityKit.tsx` (`CityStreets`); fallback `CentralPlaza` | `central-plaza` and all streets | — | walkable disc r 24 m at y 0.3, unchanged; pools, canopy posts and signs are `prop-…` colliders | camera ray skips colliders marked `seeThrough` |
| Grass plane (code) | `world/components/Ground.tsx` | all | — | physics ground stays y = 0; `streets.ts` gives the drawn paving height | camera clamped ≥ ground + 0.35 m |
| `environment/building-kit.glb` (done) | `CityKit.tsx` (`CityBuildings`, `buildingStack.ts`); fallback `CityBlocks` | avenues / unbuilt districts | — | boxes from `cityBlocksFor(count)`, unchanged | camera ray vs blocks |
| `environment/street-props.glb` (done) | `CityKit.tsx` (`StreetFurniture`, `streetProps.ts`); no fallback | all | — | small boxes and circles from `streetColliders` | not in the camera ray; tree leaves dissolve in front of the player |
| `districts/setting-<id>.glb` ×6 (done) | `world/districts/DistrictSettings.tsx`; fallback boxes per solid item | all six | — | boxes and posts from `district-settings.layout.json` | camera ray vs items |
| `buildings/learning-academy.glb` (done) | `world/districts/Landmarks.tsx`; until it is there or if it fails: its part of `landmarks-far.glb` | `learning` | `learning-academy`, panel `preview` (Phase 3) | box (−58, −56), 22×16, h 14 | — |
| `buildings/coding-arena.glb` (done) | `world/districts/Landmarks.tsx`; until it is there or if it fails: its part of `landmarks-far.glb` | `competition` | `coding-arena`, `preview` | **cylinder** (−60, 58), Ø 26, h 12 | — |
| `buildings/company-hq.glb` (done) | `world/districts/Landmarks.tsx`; until it is there or if it fails: its part of `landmarks-far.glb` | `company` | `company-hq`, `preview` | box (58, 56), 16×16, h 30 | — |
| `buildings/developer-marketplace.glb` (done) | `world/districts/Landmarks.tsx`; until it is there or if it fails: its part of `landmarks-far.glb` | `marketplace` | `developer-marketplace`, `preview` | box (0, 84), 16×12, h 8 | — |
| `buildings/landmarks-far.glb` (done) | `Landmarks.tsx` through `three/materials/skyline.ts`; fallback blocks and `PlaceholderTower` | all | — | — | — |
| `buildings/developer-tower.glb`, `districts/tech-district.glb` (kept, not loaded) | — | — | — | — | — |
| (idea, not built) `interiors/developer-tower-lobby.glb` | new `InteriorScene` mounted when the tower panel opens (or a door transition) | `central-plaza` | reuses location `developer-tower`; the 2D panel stays the UI | interior colliders as data (new registry), not mesh-derived | new interior camera preset; respect reduced motion |

## 2. Contracts that must not break

### Buildings (all GLB buildings)

- Footprint centre and size, height and `round` flag equal the `BUILDINGS` entry (test tolerances: size −0.6/+0.4 m below 2.5 m, canopies up to 0.7 m out above that, top −0.6/+0.5 m, base at y 0).
- Origin: building-local footprint centre at ground; the app places the model at the `BUILDINGS` centre.
- The **entrance is on the +Z face**: `frontOf()` puts every interaction point in front of the +Z side. Model the door there, or change `frontOf` and its tests in the same change.
- Node names: `<building-id>` in its own file, `<building-id>_Far` in `landmarks-far.glb`. Rebuild the far file whenever a building changes.
- Materials come from the shared library (`library.json`) only. `tests/assets/landmarks.test.ts` checks this and the door, the footprint, inside-out faces and coplanar faces. The tower leaves room for the portal and canopy in `city-streets.glb`.
- Budgets in `assetRegistry.ts` (`maxBytes`, `maxTriangles`) are raised deliberately, with the reason, never silently.
- Each district keeps a same-footprint fallback so collisions and interactions work when the GLB fails.

### Avatar

| Contract | Value | Enforced by |
|---|---|---|
| Height, origin, facing | 1.6–1.9 m tall (now 1.80), origin between the feet at y 0, centred in x, faces +Z in three.js | `phase2-assets.test.ts` |
| Modules | mesh nodes `Body`, `Hair_*`, `Top_*`, `Glasses_*`, `Backpack_classic`, `Watch_smart`, listed in `avatar/customization/wardrobe.ts`; every module uses the same joints | `avatar-modules.test.ts` |
| Skeleton | one `SkinnedMesh` per module and material, merged per material when worn; 13 core bones `hips spine chest neck head upper_arm.L/R lower_arm.L/R thigh.L/R shin.L/R` (sanitised `upper_armL` …); plus the leaves `foot.L/R` and `hand.L/R`; the test lists all 17 and checks their parents | `phase2-assets.test.ts`, `avatar-animator.test.ts` (`thighL`) |
| Clips | `Idle` (loop), `Walk` (loop), `Run` (loop), `Jump` (once, clamped), `Land` (once, clamped); in place; ≥ 13 tracks and > 0.2 s each | `AvatarAnimator.ts` (`clips.find(c => c.name === name)`), `CLIP_SETTINGS`, tests |
| Clip timing | the state machine's speed thresholds (walk 0.35/0.18 m/s, run 4.6/3.9 m/s) and playback scaling (Walk 0.7–1.35×, Run 0.8–1.25×) use clips authored at 2.8 m/s (Walk, 0.60 s cycle) and 6.0 m/s (Run, 0.533 s cycle): keep stride = speed × cycle so feet do not slide | `rig.foot_slide` in Blender, browser check |
| Materials | the seven recolourable `CA_Avatar_*` names and `CA_Avatar_Eyes`; vertex colours multiply the slot colour; `CA_Avatar_Accent` emissive; outfit colours are applied to `color` (and `emissive` for accent), so those slots must not depend on a colour texture | `appearance.ts`, `DeveloperAvatar.tsx`, test |
| Outfit ids | `midnight terminal violet graphite`, skin tones `tone1…tone5`; stored locally and on the server profile (`useAvatarServerSync`) | do not rename |
| Details | hair, hair colour, top, glasses, backpack, watch; stored on the device only | the server DTO rejects unknown fields |
| Instancing | one `AvatarBody` per avatar: own skeleton and materials; `frustumCulled = false` on skinned meshes | `AvatarBody.ts` |

### World, camera and interaction

- Spawn (0, 23) facing yaw π; plaza deck walkable at 0.3 m, radius 24; world bounds ±150 m.
- District ids, bounds, entry points and `streamRadius` (`districts.ts`) drive streaming, labels, fast travel, the 2D map and the info panel.
- Tour camera stops (`config/locations.ts`): overview (74, 92, 128) → (0, 16, 0), and the tower and plaza stops frame a ≈63 m tower; a much taller or shorter tower needs new stops.
- Follow camera: pitch −0.15…1.15 rad, distance 2.5–14 m; it collides with **collider data**, so a mesh larger than its collider lets the camera clip into it. Keep meshes inside their collider (overhangs and canopies stay below 2.5 m camera clearance or get a collider).
- Interactions: one location per building, unique ids, every point outside all colliders (`districts.test.ts`), hysteresis radius +0.75 m.
- `CityMap2D` draws footprints from the same data, so it stays correct without asset changes.

### Rendering

- Single Canvas, WebGL 2 only; explore mode renders continuously, tour mode on demand.
- `toneMapped: false` emissive accents keep exact brand colours under tone mapping; Blender materials use `KHR_materials_emissive_strength` (3–4).
- No runtime CDN: decoders (meshopt, KTX2 basis, Draco if ever used) are bundled or self-hosted.
- `?debug` exposes only `window.__codearena.runtime` (read-only); keep it for automated checks.
