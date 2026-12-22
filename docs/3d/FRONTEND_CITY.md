# FRONTEND learning city

The Practice system (HTML, CSS, JavaScript) as a place in the 3D world: one parent area, **FRONTEND**, with a neighborhood
per track, a building per lesson and a challenge object (beacon) per challenge. Contract and identifiers:
[PRACTICE_3D_MAPPING_GUIDE.md](../phase-3/PRACTICE_3D_MAPPING_GUIDE.md) and
[PRACTICE_API_INTEGRATION_GUIDE.md](../phase-3/PRACTICE_API_INTEGRATION_GUIDE.md). Built 2026-12-19.

## Where it is

North of the Learning Academy (x −32 … −128, z −66 … −142), inside the Learning District, whose bounds now reach z −142 and
whose status is `active`. The way in is the FRONTEND gate at (−37.6, −67.4), reached from the district's east court.

| Neighborhood | Track | Lessons | Buildings | Style |
|---|---|---|---|---|
| `html` | `HTML` | 1–5 | 5 | pale stone, emerald and cyan "document" lines, `<|>` crown |
| `css` | `CSS` | 6–11, 14–21 | 14 | layered façade slabs, violet and blue light edges, stepped roof |
| `javascript` | `JAVASCRIPT` | 24–41 | 18 | graphite with gold light strips, brace-shaped light crown |

Git lessons (12, 22, 23) and the placeholder lesson 13 have no building. React has no neighborhood yet.

## Files

| Part | Path |
|---|---|
| Layout (shared with Blender) | `src/features/frontend-city/config/frontend-city.layout.json`, read by `config/layout.ts` |
| Kit placements per tier | `src/features/frontend-city/config/kitPlacements.ts` |
| Catalogue → city model (pure) | `src/features/frontend-city/model.ts`, `visuals.ts` |
| Catalogue loading | `catalogStore.ts`, `useFrontendCatalog.ts` (mounted by `WorldPage`) |
| 3D | `components/FrontendCity.tsx`, `ChallengeBeacons.tsx`, `LessonSigns.tsx`, `FrontendProxy.tsx` |
| Panel, prompt, 2D map | `components/LessonPanel.tsx`, `useLessonPromptText.ts`, `components/FrontendMap.tsx` |
| Interactions | `PRACTICE_LOCATIONS` in `src/features/locations/registry/locations.ts` (panel kind `practice-lesson`) |
| Text | `src/i18n/messages/frontendCity.ts` (en, uz, ru) |
| Blender source | `scripts/blender/frontend_city.py` → `assets-src/blender/frontend-city.blend`, review image `assets-src/blender/reference/frontend-kit-blender.png` |
| Runtime model | `public/assets/3d/environment/frontend-city.glb` (`frontendCity` in `assetRegistry.ts`) |

Rebuild: `npm run asset:frontend-city`, then delete the old output and
`npm run asset:optimize -- .cache/assets/frontend-city.glb public/assets/3d/environment/frontend-city.glb`.
The sign letters are an original block typeface built from boxes in the script; no font file is involved.

## How it works

- **Data.** The world page loads `practiceApi.catalog()` through the shared client: on entering the city (so again after a
  challenge page), on a language change, and on window focus when older than 15 s. No request without a session; a 429
  pauses requests for a minute; offline keeps the last catalogue. The city never submits, scores, unlocks or awards XP
  (a test scans the feature for submission calls).
- **Mapping.** Buildings are keyed by lesson `number`, beacons by challenge `code`; titles are display only. A building is
  `COMPLETED` when all its challenges are, `OPEN` when any is available or completed, else `LOCKED`; `CLOSED` when the
  catalogue lacks an active lesson for the plot, `UNKNOWN` without a catalogue. New lessons without a plot are reported in
  `unplaced` and skipped. A console shows the first three challenges; the panel lists all.
- **Rendering.** Plain blocks (one instanced draw call) stand in until the player comes within 75 m of the area; then the
  kit streams in and is drawn with `KitInstances` (one batch per material group), with plain shells beyond 28 / 45 / 70 m
  on Low / Medium / High. Beacons are three instanced meshes (crystal, padlock, completion ring) coloured by state; they
  spin and bob only in explore mode without reduced motion. Name plates (lesson number and localized title) are written on
  the 4 (Low) or 8 nearest buildings only.
- **Interaction.** Each building's console has an interaction point; E (or the touch button, or a click on a beacon) opens
  the lesson panel: lesson, progress, challenge list, then one challenge with its lock reason or an "Open challenge" button
  that navigates with React Router to `/practice/frontend/:code`. Administrators (`authorAccess`) may open locked ones.
- **2D map.** The same model draws the lanes and state-coloured buildings, and lists neighborhood → lesson → the same panel.

## Measured on the development computer (2026-12-19)

Middle of the JavaScript lane, explore mode, 845 px wide pane:

| Tier | Draw calls | Triangles | Budget |
|---|---|---|---|
| Low | 22 | 24,652 | 60 / 120,000 |
| Medium | 39 | 87,228 | 100 / 300,000 |
| High | 43 | 97,522 | 150 / 500,000 |

`frontend-city.glb`: 290,236 bytes after meshopt, 9,398 triangles for all 27 pieces; not requested at spawn (checked in the
network log). 3D chunk 1,302.5 kB (+6 kB).

## Not done or not verified

- No API or database was running: states were checked with a test catalogue loaded into the store, not with a real
  account. A run against the API with the JavaScript migration applied is still needed.
- Buildings have no walkable interiors; challenges are reached at the console and in the panel.
- No real phone, 60 Hz screen or slow network was tested (375 px was checked in the browser pane).
- The 3D signs (gate, arches) use English/technology names; the floating name plates and all panels follow the interface
  language.
