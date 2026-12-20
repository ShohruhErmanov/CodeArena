# 3D acceptance record

**2026-12-15 · Phase 9 (final audit): accepted on the development computer, with the open items listed below.** The entries after this one are the history, oldest first.

**2026-12-13 · Phase 0 · Production blocked at that time.** This record covers existing assets at `2a1f557` with pre-existing worktree changes. No new asset has passed production acceptance.

**2026-12-15 · Phase 0 closed, Phase 1 (visual foundation) implemented.** The MCP probe [passed](BLENDER_MCP_SETUP.md). No production model has been replaced: the three original GLBs and their sources are unchanged.

**2026-12-15 · Phase 2 (developer avatar) implemented.** The app now loads `developer-avatar-v2.glb`. The three original GLBs are still in place and unchanged.

**2026-12-15 · Phase 4 (Central Plaza and main city) implemented.** Streets, buildings and street furniture now come from three Blender-made GLBs.

**2026-12-15 · Phase 5 (six district settings) implemented.** Each district has its own ground, paths, furniture and signs in its own streamed GLB. The eight buildings are Phase 6.

**2026-12-15 · Phase 6 (eight interactive buildings) implemented.** Every building with a door now has its own Blender model, plus one shared simple model for the distance. `developer-tower.glb` and `tech-district.glb` are no longer loaded; both files are kept unchanged.

**2026-12-15 · Phase 7 (avatar customization) implemented.** The app now loads the modular `developer-avatar-v3.glb`, and `avatar-wardrobe.glb` when something from it is chosen. `developer-avatar.glb` and `developer-avatar-v2.glb` are kept unchanged.

**2026-12-15 · Phase 8 (integration and optimisation) implemented.** Low has its own light avatar, Low and Medium load far districts only on approach, and Auto quality follows the measured frame rate.

## Phase 9: final audit · 2026-12-15

**Verdict.** The shipped views contain no placeholder geometry except the deliberate fallbacks. Every gate is green and every budget is met on the development computer (integrated AMD Radeon, display near 144 Hz). The work is not verified on a real phone, so it is not a release approval for phones.

Images in `assets-src/blender/reference/`: `audit-plaza-ring-{before,after}.jpg`, `audit-lab-after.jpg`, `audit-context-restored-{before,dark,after}.jpg`, `audit-all-files-missing.jpg`, `audit-all-files-missing-overview.jpg`, `audit-overview-high.jpg`, `audit-375px.jpg`.

### Defects found by the audit and fixed

"Unstable pixels" are pixels that change when only the camera's depth range moves slightly, out of 952,320: surfaces that compete for the same place and flicker while walking.

| Defect | Evidence | Fix |
|---|---|---|
| After a lost graphics context came back, the loading screen stayed for ever. Present since Phase 1 | Reproduced while walking and in the tour | `SceneReadySignal.tsx` says ready again |
| After that, shadows were black: the sky light is baked once and was lost | Mean brightness now 101.30 before and 101.29 after; in the tour 128.05 and 128.05 | `useContextRestores` is the key of the environment |
| On the first load under React StrictMode (development) the loss was not reported at all | Notice missing on first load, present after a remount | `ContextWatch.tsx`, an effect inside the Canvas |
| A device without WebGL 2 downloaded the 3D module and six models before showing the map. Present before this work | 6 model requests, now 0 3D files | `WorldPage` probes before its first render |
| The blue ring and the warm lines of the plaza vanished where they cross stone | 2,756 unstable pixels at the spawn view, now 74 | Lines 10 mm above the deck in `city_streets.py` |
| Timber fins and corner posts of the Open Source Lab in one plane | 7,196 unstable pixels at the door, now under 12 | Fins 20 mm further back in `landmark_buildings.py` |
| Letters on the Tech building signs in the plane of their screen | 5,157 unstable pixels at 4 m (part of them the lab wall behind), now 1 | Letters 15 mm in front in `district_items.py` |
| `npm run assets`, `asset:tower`, `asset:avatar` and `asset:tech` wrote over the protected originals | Read in `package.json` | `run-blender.mjs` refuses those files; the commands write to `.cache/assets/`; `npm run assets` builds the current models |
| One street furniture test took 3 to 5 s and failed on its time limit under load | 5,351 ms in a full run | Same check in 9 ms |

Each visual or behavioural fix has a test. The three geometry tests were run against the old files and failed there. `GLBModel.tsx` was removed: nothing had used it since Phase 6.

### Checks

| Check | Result |
|---|---|
| Model files | 26 GLBs: no invalid numbers, non-unit normals, degenerate triangles, bad indices, external files or embedded images; a material and normals on every primitive |
| Sources | All 28 `.blend` files open in Blender 4.5.10, no linked libraries; their only images are this project's own textures |
| Reproducible | All 22 models the app loads were rebuilt from their scripts before the fixes. Eight came out byte-identical: the four avatar files, street props, lab, arena and the far buildings. The other 14 have the same triangle count and the same area per material, in a different order |
| Originals | `developer-tower.glb`, `developer-avatar.glb`, `tech-district.glb` and `developer-avatar-v2.glb` unchanged by hash |
| Contracts | No difference to `2a1f557` in controller, input, location registry, districts, tour stops, auth, projects and backend. Building coordinates, sizes and ids unchanged |
| Doors | All eight, twice: one prompt, E opens the right panel, Escape closes it |
| Walking | Walk 3.00 m/s, run 6.39 m/s, jump 1.29 m; stops 0.35 m from all walls tested. The north side of the arena was not reached, because an object outside it stops the player at 2.29 m |
| Phone width | 375 px, Auto chose Low: joystick moved the player 4.34 m, no sideways scrolling |
| Files missing | All models and textures blocked: the city opens with simple shapes and the panel says so |
| Reduced motion | Tour camera jumps instead of flying; no idle frames |
| Saved choices | Hair, glasses and backpack survive a reload; an unknown outfit id falls back to the default |
| Memory | Four laps of all six districts on High: 108 geometries, 43 textures, 26 programs after each |
| Network | No request to another host |
| Gates | Typecheck and lint clean; Vitest 296 passed and 7 skipped by design in 37 files; backend unit tests 209 of 209; build passes, 3D chunk 1,296.20 kB (365.43 kB gzip) |

Live frame rate with the pane visible, six districts per tier: High 131 to 144 fps, Medium 143 to 144, Low 140 to 144. p99 at most 17.3 ms, longest single frame 43 ms.

Draw calls / triangles at 1280×800, live, 2.6 s after arrival. These are a little above the Phase 8 table, which was taken with hand-driven frames.

| Place | High | Medium | Low | Phase 0, High |
|---|---:|---:|---:|---:|
| Central Plaza | 97 / 281,655 | 79 / 205,653 | 42 / 66,079 | 76 / 27,422 (1280×720) |
| Tech | 75 / 182,888 | 60 / 147,329 | 34 / 50,552 | 69 / 26,742 |
| Learning | 67 / 202,368 | 60 / 160,746 | 36 / 44,184 | 41 / 14,356 |
| Competition | 70 / 201,812 | 61 / 151,586 | 35 / 42,845 | 41 / 14,672 |
| Company | 69 / 219,004 | 62 / 159,268 | 35 / 45,096 | 39 / 14,328 |
| Marketplace | 82 / 247,327 | 70 / 193,577 | 38 / 63,525 | 45 / 14,532 |
| Tour: tower | 93 / 325,892 | 65 / 250,964 | 48 / 91,340 | |
| Budget | 150 / 500,000 | 100 / 300,000 | 60 / 120,000 | |

The city is far more detailed than at Phase 0 and costs more triangles; calls grew much less.

### Origin and licence of every asset

Everything below was written for CodeArena as Python code in this repository. No model, texture, scan, AI-generated mesh or library from outside is used. The GLB files carry no copyright field.

| Asset | Made by |
|---|---|
| `environment/city-streets.glb` | `scripts/blender/city_streets.py` |
| `environment/building-kit.glb`, `street-props.glb` | `city_kit.py` |
| `districts/setting-*.glb` (6) | `district_settings.py`, `district_items.py` |
| `buildings/`: eight buildings and `landmarks-far.glb` | `landmark_buildings.py`, `landmark_parts.py` |
| `characters/developer-avatar-v3.glb`, `avatar-wardrobe.glb` and both `-lite` files | `developer_avatar_v3.py`, `developer_avatar_rig.py`, `lib/ca_sdf.py` |
| `textures/*.webp` | `surface_textures.py` |
| Kept, not loaded: `developer-tower.glb`, `developer-avatar.glb`, `developer-avatar-v2.glb`, `tech-district.glb` | `developer_tower.py`, `developer_avatar.py`, `developer_avatar_v2.py`, `tech_district.py` |
| Floating district names | Chakra Petch, SIL Open Font License 1.1, bundled |
| **Letters on 3D signs** | Outlines of Blender's built-in font "Bfont". Blender's licence list does not name it separately, so its terms are **not confirmed** |

### Open items

- Not tested: a real phone, a 60 Hz display, a slow network, and avatar sync for a signed-in user (the API on port 3000 was not running).
- The licence of the sign letters, above. Using Chakra Petch for them would settle it and match the interface; it changes how every sign looks.
- Low downloads 2.91 MB of models on the first load, above the 2.5 MB target. The server does not compress `.glb` files; that is a deployment setting.
- The four old models stay in `public/` and add 1.28 MB to the build. They are never downloaded.
- The tour stop "Central Plaza" looks at a city block, and at the stop "Developer Tower" the headquarters fills the right edge. Cameras were left as they are.
- Buildings have no walkable interiors; doors open the 2D panels.
- Lobby back walls are flat lit panels. The Company court is mostly in shadow.
- There is no automated browser test. The checks in the browser were done by hand with a script.

## Phase 8 evidence · 2026-12-15 (integration and optimisation)

Images in `assets-src/blender/reference/`: `avatar-lite-review.png` (Blender), `low-tier-walking.jpg`, `low-tier-375px.jpg`, `low-tier-missing-avatar.jpg` (app).

| Asset (`characters/`) | Shipped | Triangles | Full version |
|---|---|---|---|
| `developer-avatar-lite.glb` | 238,556 B | 10,288 | 498,276 B, 23,886 |
| `avatar-wardrobe-lite.glb` | 122,788 B, only on demand | 10,024 | 413,504 B, 22,844 |

Draw calls / triangles per frame, 1280×800, default look, shadows included, after the picture has settled. "Before" was measured in the same session with the old settings; its Low column equals the Phase 7 table exactly. High is unchanged by design.

| Place | High | Medium | Low before | Low after |
|---|---|---|---|---|
| Central Plaza | 91 / 267,731 | 65 / 187,349 on a fresh start (before: 74 / 203,039) | 37 / 77,405 | 34 / 63,745 |
| Tech | 74 / 182,840 | 60 / 147,329 | 34 / 64,150 | 34 / 50,552 |
| Learning | 64 / 199,542 | 57 / 159,274 | 33 / 57,602 | 33 / 44,004 |
| Competition | 67 / 199,488 | 58 / 151,424 | 32 / 56,021 | 32 / 42,423 |
| Company | 66 / 216,218 | 59 / 158,380 | 32 / 58,218 | 32 / 44,620 |
| Marketplace | 79 / 242,515 | 67 / 187,089 | 35 / 73,339 | 35 / 59,741 |
| Tour: tower | 94 / 325,840 | 75 / 266,602 | 48 / 104,052 (Phase 6) | 49 / 90,820 |
| Tour: overview | 99 / 238,026 | 82 / 215,150 | 52 / 101,438 (Phase 6) | 52 / 87,870 |

High reads lower than in the Phase 7 table only because of the camera pitch: at pitch 0.1 the plaza gives 97 / 280,441, at the default 0.32 it gives 91 / 267,835.

| Check | Result |
|---|---|
| Geometry on the GPU at the plaza | High 16.0 MB; Medium 16.0 → 11.7 MB; Low 15.8 → 10.8 MB. Textures: 20.4 MB on High and Medium, 6.8 MB on Low |
| First load, production build, 375 px (Low) | 25 files and 4,385 kB → 19 files and 3,221 kB |
| Streaming reach, what the eye sees | 12 views on Medium at 118 m and 6 on Low at 113 m, with and without the far district: at most 0.92% of pixels differ on Medium, none on Low |
| Streaming reach, stalls | 375 px, Low, first visit: Tech and Learning were in the scene about 0.36 s after entering their reach; longest frame 39 ms |
| Memory | Three laps round all six districts on Low: geometries (70), textures (29) and programs (18) unchanged |
| Live frame rate (dev server, window visible, 144 Hz) | High 126 to 144 fps, Medium 143 to 144, Low 144 at the six arrivals; highest p95 14.2 ms |
| Auto quality, fed with made-up frame times | 60 fps: stays on High. Fixed 30 fps: tries Medium, sees no gain, returns to High and stops. Slow graphics: High → Medium → Medium at 0.75 resolution, then stays. Very slow: down to Low at 0.75. Window without focus: no change |
| Change to Low while walking | Canvas replaced in 0.75 s; avatar stays where it was and the camera starts behind it |
| Low with wardrobe items | 8 draw calls and at most 11,530 triangles per look; only the light files are requested |
| Doors at 375 px on Low | All eight dialogs open and close |
| Missing light avatar file | Placeholder is shown and the panel says so; the city keeps working |

Not done, with the reason: KTX2 (textures take 20.4 MB against a limit of 256 and 160 MB, and 6.8 MB against 64 MB on Low); packing vertex data tighter (16 MB at most). Playwright smoke tests need a new dependency and wait for the user's decision.

Not measured: a real phone, a 60 Hz screen, a slow network, the signed-in avatar sync (the API was not running).

Known weak points: after jumping with a Travel button to a district that is not loaded yet, Low and Medium show it without its furniture and near models until its files arrive. The step to Low briefly shows the loading screen. First-load GLBs on Low total 2.91 MB (4.18 MB before), still above the 2.5 MB target unless the server compresses them.

## Phase 7 evidence · 2026-12-15 (avatar customization)

Images in `assets-src/blender/reference/`: `avatar-v3-hair.png`, `avatar-v3-tops.png` (Blender), `avatar-v3-dialog.jpg`, `avatar-v3-dialog-375px.jpg`, `avatar-v3-in-world.jpg`, `avatar-v3-running.jpg`, `avatar-v3-missing-wardrobe.jpg` (app).

| Asset (`characters/`) | Shipped | Triangles | Content |
|---|---|---|---|
| `developer-avatar-v3.glb` | 498,276 B (version 2: 475,504 B) | 23,886 (23,880) | Body 14,606, crop 2,554, hoodie 4,970, watch 340, backpack 1,416; five clips |
| `avatar-wardrobe.glb` | 413,504 B, only on demand | 22,844 | Buzz, curls, bob, bun; T-shirt with bare arms, jacket; round and square glasses |

| Check | Result |
|---|---|
| Cost of a look | All 45 combinations of hair, top and glasses at the plaza on High: 98 draw calls each, the same as the default look; 278,909 to 288,149 triangles per frame with shadows |
| Avatar alone on Low | 8 calls, 23,886 triangles (version 2: 8 and 23,880) |
| Memory | 60 changes of hair and top: geometries (95), textures (43) and programs (27) unchanged |
| Live frame rate | Window visible, High, default look, dev server: 131 to 144 fps at the six arrivals, p95 at most 10.4 ms. A Blender build was running at the same time |
| Download | Default look: only the avatar file is requested. The wardrobe file follows at the first choice that needs it |
| Persistence | Hair, colour, top, glasses and outfit chosen by clicking were there after a reload; version 2's saved data still loads |
| Missing wardrobe file | Default look is worn, the dialog says why; the saved choice came back with the file |
| 375 px | No sideways scroll; preview stays in view while the choices scroll; buttons at least 36 px high |
| Server | Not changed and not tested: the API was not running. Its sync still sends only `outfit` and `skinTone` |

Draw calls / triangles per frame with the default look, 1280×800, shadows included:

| Place | High | Medium | Low |
|---|---|---|---|
| Central Plaza | 98 / 282,237 | 80 / 205,979 | 37 / 77,405 |
| Tech | 78 / 182,944 | 63 / 147,385 | 34 / 64,150 |
| Learning | 67 / 202,380 | 60 / 160,758 | 33 / 57,602 |
| Competition | 70 / 201,786 | 61 / 152,456 | 32 / 56,021 |
| Company | 69 / 218,944 | 62 / 158,948 | 32 / 58,218 |
| Marketplace | 82 / 248,619 | 70 / 192,393 | 35 / 73,339 |

These differ a little from the Phase 6 table. The avatar's own share is the same (see above), and the rest depends on the camera zoom and on which districts are still loaded.

Known weak points: the buzz cut is a smooth shell, not stubble; glasses have no lenses; one body type, one face and one model of trousers and shoes; the hair and glasses do not move on their own; no lighter avatar for Low yet.

## Phase 6 evidence · 2026-12-15 (eight interactive buildings)

Images in `assets-src/blender/reference/`: `building-<id>-blender.png` and `building-<id>-in-app.jpg` for all eight, `building-arrival-{central-plaza,tech,learning,competition,company,marketplace}.jpg`, `building-overview-{high,low}.jpg`, `building-tour-tower-high.jpg`, `building-375px.jpg`, `building-missing-file.jpg`.

| Asset (`buildings/`) | Shipped | Triangles | Materials | Design |
|---|---|---|---|---|
| `developer-tower-v2.glb` | 378,968 B | 13,836 | 19 | Three glazed steps with planted terraces, standing CODEARENA letters above the canopy, light lines on the edges, lit crown with CA plates, arcade at street level round the Phase 4 entrance |
| `innovation-hub.glb` | 212,388 B | 7,856 | 21 | Floors stepping back from the arrival corner, terraces, timber top floor, solar roof, glazed lobby on two sides |
| `cloud-data-center.glb` | 175,240 B | 7,958 | 11 | Dark closed volume, racks behind the lobby glass, louvred cooling bays, chillers on the roof |
| `open-source-lab.glb` | 101,356 B | 3,820 | 15 | Two timber-finned wings, tall winter garden with galleries, saw-tooth roof |
| `learning-academy.glb` | 165,148 B | 7,040 | 16 | Stone colonnade with a library behind it, timber storey, four gables |
| `coding-arena.glb` | 197,924 B | 7,606 | 15 | Round bowl with timber slats, leaning ribs, display band, two gates (the second faces the arrival point) |
| `company-hq.glb` | 225,488 B | 10,296 | 17 | Stone colonnade, dark office grid, garden cut out of the arrival corner, open crown |
| `developer-marketplace.glb` | 115,224 B | 4,898 | 14 | Glazed hall under four timber vaults, forked columns, awnings on both street sides |
| `landmarks-far.glb` | 310,656 B | 9,307 | 21 | All eight in simple form; drawn as one mesh in one call |

Together 1,882,392 B. Draw calls / triangles per frame, 1280×800, shadows included. "Before" is the end of Phase 5:

| Place | High before | High now | Medium before | Medium now | Low before | Low now |
|---|---|---|---|---|---|---|
| Central Plaza | 74 / 251,958 | 97 / 286,047 | 74 / 213,230 | 77 / 209,493 | 36 / 78,044 | 36 / 64,851 |
| Tech | 50 / 156,230 | 75 / 182,852 | 50 / 137,960 | 60 / 150,473 | 26 / 55,165 | 30 / 60,140 |
| Learning | 54 / 191,986 | 67 / 201,626 | 54 / 157,076 | 57 / 162,334 | 29 / 52,901 | 33 / 55,640 |
| Competition | 57 / 182,108 | 70 / 201,598 | 57 / 145,462 | 60 / 157,318 | 29 / 44,666 | 31 / 54,969 |
| Company | 58 / 213,594 | 69 / 220,416 | 58 / 162,914 | 59 / 160,158 | 28 / 50,546 | 32 / 56,982 |
| Marketplace | 69 / 228,278 | 82 / 242,075 | 69 / 198,622 | 69 / 192,179 | 33 / 73,440 | 29 / 62,181 |
| Tour: plaza | 64 / 335,191 | 88 / 376,731 | 64 / 262,043 | 63 / 265,805 | 35 / 76,940 | 39 / 83,779 |
| Tour: tower | 78 / 310,406 | 93 / 325,618 | 78 / 284,312 | 74 / 266,380 | 47 / 106,198 | 48 / 104,052 |
| Tour: overview | 92 / 241,412 | 99 / 237,972 | 92 / 240,734 | 82 / 215,096 | 57 / 111,964 | 52 / 101,438 |

Every place is within budget (High 150 / 500k, Medium 100 / 300k, Low 60 / 120k). The user was using the same page during some of the runs, so camera zoom may differ slightly from the "before" column; after the counts were taken one street lamp was removed and the tower sign moved up (24 triangles more). At 375 px (Auto picks Low): 24 to 37 calls and 57,328 to 78,951 triangles at the eight doors, no sideways scroll.

| Check | Result |
|---|---|
| Live frame rate | Window visible, dev server, same machine as Phase 5. 143 to 144 fps at all six arrivals on High, Medium and Low; p95 at most 9.6 ms |
| Interactions | All eight doors: prompt, E opens the dialog with that building's name, Escape closes it |
| Collision | Walking at all four sides of every building stops 0.35 m from the footprint, which is the player's radius. On the north side of the Arena a banner mast stops the player first |
| Tour and map | Clicking the tower in the tour flies to it and the ring shows; the 2D map draws all eight buildings |
| Load and release | Four laps between the far corners end with the same counts (51 geometries, 50 textures) |
| Missing building file | The simple version stays in place; the info panel says "1 shown in simple form" |
| Missing skyline file | Detailed models are shown at any distance; plain blocks stand in while a district is not loaded |
| Tests | 255 of 255 in 27 files. New ones check footprint, height, door, library materials, inside-out faces, coplanar faces and the near/far switch |

Changed around the buildings: the ten planted screens at the Academy and the headquarters are gone (both walls now have windows), three banner masts and one street lamp no longer stand in front of the Arena's gate and scoreboard, and no street tree stands where the camera is behind a player at a door.

Known weak points: lobby back walls are flat lit panels and look beige rather than bright behind the tinted glass; signs are raised letters, so "INNOVATION HUB" is partly hidden by a tree on its west side; at the tour's tower stop the headquarters fills the right edge of the frame, as it did before; the Company court is still in the headquarters' shadow and looks blue on High and Medium.

## Phase 5 evidence · 2026-12-15 (six district settings)

Images in `assets-src/blender/reference/`: `district-arrival-{central-plaza,tech,learning,competition,company,marketplace}.jpg`, `district-overview-{high,low}.jpg`, `district-spawn-375px.jpg`, `district-learning-court.jpg`, `district-market-stalls.jpg`, `district-plaza-city-model.jpg`.

| Asset (`districts/`) | Shipped | Triangles | Content |
|---|---|---|---|
| `setting-central-plaza.glb` | 88,728 B | 4,158 | City model on a table, finger posts, banners, stone benches |
| `setting-tech.glb` | 205,356 B | 9,631 | Plaza with light lines, portal walk, media sign, building totems, data racks, work pods, solar canopies |
| `setting-learning.glb` | 273,196 B | 10,051 | Study court with tables and book walls under a pergola, book stack, code board, planted screens, outdoor amphitheatre |
| `setting-competition.glb` | 143,048 B | 5,898 | Ring plaza, banner masts, idle scoreboard, podium, player desks, floodlights, stands |
| `setting-company.glb` | 318,908 B | 10,842 | Formal court, name wall, flags, fountain sculpture, hedges, planted steel screens, meeting pods |
| `setting-marketplace.glb` | 341,480 B | 16,188 | Gate, stalls, product plinths, string lights, café seating |

Together 1,370,716 B. Draw calls / triangles per frame, 1280×800, shadows included. "Before" is the end of Phase 4:

| Place | High before | High now | Medium before | Medium now | Low before | Low now |
|---|---|---|---|---|---|---|
| Central Plaza | 97 / 236,810 | 74 / 251,958 | 97 / 237,958 | 74 / 213,230 | 64 / 97,488 | 36 / 78,044 |
| Tech | 76 / 116,484 | 50 / 156,230 | 76 / 116,484 | 50 / 137,960 | 35 / 38,970 | 26 / 55,165 |
| Learning | 69 / 161,670 | 54 / 191,986 | 69 / 161,670 | 54 / 157,076 | 36 / 48,782 | 29 / 52,901 |
| Competition | 69 / 135,016 | 57 / 182,108 | 69 / 132,486 | 57 / 145,462 | 40 / 42,672 | 29 / 44,666 |
| Company | 68 / 151,314 | 58 / 213,594 | 68 / 146,956 | 58 / 162,914 | 41 / 50,022 | 28 / 50,546 |
| Marketplace | 89 / 180,602 | 69 / 228,278 | 89 / 176,502 | 69 / 198,622 | 51 / 57,474 | 33 / 73,440 |
| Tour: plaza | 115 / 365,808 | 64 / 335,191 | 115 / 366,380 | 64 / 262,043 | 69 / 87,216 | 35 / 76,940 |
| Tour: tower | 118 / 410,826 | 78 / 310,406 | 118 / 408,858 | 78 / 284,312 | 73 / 114,368 | 47 / 106,198 |
| Tour: overview | 145 / 429,316 | 92 / 241,412 | 145 / 424,492 | 92 / 240,734 | 99 / 137,864 | 57 / 111,964 |

Every place is now within budget (High 150 / 500k, Medium 100 / 300k, Low 60 / 120k). Triangles rose on foot in most places because the districts are new. The narrowest margins are the Low overview (57 calls, 111,964 triangles) and the Medium tower stop (284,312).
At 375 px (Auto picks Low): 25 to 31 calls and 42,186 to 66,958 triangles at the six arrivals, no sideways scroll.

| Check | Result |
|---|---|
| Live frame rate | Window visible, dev server, integrated AMD Radeon, display near 144 Hz. High 124 to 144 fps in two passes, p95 at most 11.5 ms. Medium 142 to 144 fps in three passes; one earlier pass fell to 35 to 106 fps in four districts and did not repeat, cause not found. Low 130 to 144 fps. The tour renders on demand, so its 51 to 93 fps is not comparable; its p95 browser frame interval was at most 13.8 ms |
| Load and release | A district loads within 150 m and is released past 180 m. Walking the four far corners releases the districts that are out of reach and keeps the others. Four laps gave the same counts at each stop (56 to 65 geometries, 59 textures). JavaScript heap not measured |
| Streaming at the centre | From the plaza all six districts are in range, so all 1.37 MB loads at the start and nothing is released in normal fast travel. The radius is part of the kept contract |
| Missing GLB | With `setting-learning.glb` held back, plain boxes stand at the colliders, the rest of the city loads |
| Collision | Keyboard walks stop at the planted screens of Company and Learning, the scoreboard and the tower. The door of every building can be reached from its district's arrival point (automated) |
| Interactions | All eight locations: prompt, E opens the right dialog, Escape closes it |
| Originals | Three original GLBs unchanged (SHA-256 `a66a0ca7`, `54e2c195`, `16e8f09c`) |
| Gates | typecheck, lint and build pass; Vitest 206 tests in 26 files. World3D chunk 1,284.55 kB, 361.85 kB gzip |
| Not checked | A real phone, a 60 Hz display, GPU memory, cold load time, reduced motion in a browser |

Visual critique:

- Learning and Competition arrivals stand on or beside the street and look at a dark building. Screens, banners and signs soften that, but the Coding Arena is still a black drum until Phase 6. The spawn points were kept.
- The Company arrival falls in the shadow of its own tower, so the court looks blue and flat at this sun angle.
- The panel at the top right covers part of the scoreboard, and a street light crosses it.
- The planted screens read as a pattern from close up; tree crowns are still faceted.
- Tech keeps its large plain concrete plate beyond the new paving, part of the original GLB.
- No people or vehicles. Stalls and plinths show plain objects, because no shop exists yet.
- In the overview the violet undersides and flat roofs of the old landmarks stand out (Phase 6).

## Phase 4 evidence · 2026-12-15 (Central Plaza and main city)

Images in `assets-src/blender/reference/`: `city-{spawn,overview,crossing}-blender.png`, `city-building-kit.png`, `city-street-props.png`, and from the app `city-app-{spawn,street,tree-see-through,overview,375px,map-2d,fallback}.jpg`.

| Asset | Shipped | Triangles | Content |
|---|---|---|---|
| `environment/city-streets.glb` | 175,988 B | 10,208 | Roads, pavements, kerbs, markings, crossings, plaza deck and steps, two pools, lit tower entrance and canopy, five district signs |
| `environment/building-kit.glb` | 311,284 B | 11,790 | Four styles, each with a ground floor, two storeys and a roof, plus a pad |
| `environment/street-props.glb` | 199,992 B | 4,994 | Three trees, bush, grass, street and plaza lamp, traffic light, bench, bin, planter, bollard |

Draw calls / triangles per frame, 1280×800, shadows included:

| Place | High before | High now | Medium now | Low before | Low now |
|---|---|---|---|---|---|
| Central Plaza | 71 / 70,620 | 97 / 236,810 | 97 / 237,958 | 55 / 39,160 | **64** / 97,488 |
| Tech | 71 / 70,112 | 76 / 116,484 | 76 / 116,484 | 44 / 34,224 | 35 / 38,970 |
| Learning | 40 / 57,622 | 69 / 161,670 | 69 / 161,670 | 23 / 26,150 | 36 / 48,782 |
| Competition | 40 / 57,926 | 69 / 135,016 | 69 / 132,486 | 23 / 26,434 | 40 / 42,672 |
| Company | 38 / 57,598 | 68 / 151,314 | 68 / 146,956 | 23 / 26,150 | 41 / 50,022 |
| Marketplace | 49 / 59,290 | 89 / 180,602 | 89 / 176,502 | 29 / 27,666 | 51 / 57,474 |
| Tour: plaza | n/a | 115 / 365,808 | **115 / 366,380** | n/a | **69** / 87,216 |
| Tour: tower | n/a | 118 / 410,826 | **118 / 408,858** | n/a | **73** / 114,368 |
| Tour: overview | 121 / 76,216 | 145 / 429,316 | **145 / 424,492** | n/a | **99 / 137,864** |

Bold is over budget (High 150 / 500k, Medium 100 / 300k, Low 60 / 120k). At 375 px on Low: 51 / 57,278 at spawn and 52 / 78,704 on the avenue, no sideways scroll.

| Check | Result |
|---|---|
| Frame time | Before the see-through leaves were added, the live loop gave a median of 6.7 to 7.2 ms on High and 6.9 to 7.0 ms on Low, display-capped. Final build: the live loop could not be timed because a game covered the window and the browser held frames back, even with an empty scene. Frames driven by hand, including a wait for the GPU: median 8.0 to 9.7 ms on High, 3.3 to 5.8 ms on Low, 8.5 to 11.0 ms in the High tour |
| Collision, keyboard | Stopped by a plaza tree, pool, lamp, bench, canopy post and the Company sign; the spawn path reaches the tower door at z 10.35; the avenue pavement and a road crossing are free |
| Interactions | All eight locations: prompt shown, E opens the right dialog, Escape closes it |
| Missing GLBs | With the three files removed the world still loads on the neutral plaza and blocks |
| Originals | The three original GLBs are unchanged (SHA-256 `a66a0ca7`, `54e2c195`, `16e8f09c`) |
| Gates | typecheck, lint and build pass; Vitest 173 tests in 24 files. World3D chunk 1,272.6 kB, 357.9 kB gzip |
| Not checked | A real phone, cold load with the new GLBs, GPU memory, 60 Hz, live frame time of the final build, an automated test for the see-through shader |

Visual critique:

- The spawn view now shows a lit entrance, paving and planting instead of a dark wall, and the neon ring and avenue edges are gone.
- The Developer Tower and the four landmarks (Phases 5 and 6) now look like plain dark boxes beside the new buildings.
- Tree crowns are faceted clumps and read as stylised, not realistic. The grass is one flat colour over large areas.
- Buildings repeat four styles and lit windows have no interior behind them. There are no cars or people, so streets feel empty.
- The tour stop "Central Plaza" looks straight at a city block. Block and camera are both older than this phase; the camera contract was kept.

## Phase 3 evidence · 2026-12-15 (character controller visuals)

No file in `character/controllers`, `character/physics` or `character/input` changed. Measured in the dev build at 1280×800 unless noted.

| Check | Before | After |
|---|---|---|
| Jump pose after leaving the ground | 125 ms | 8 ms |
| Largest height change in one frame at the plaza edge | 0.30 m (simulated) | 0.019 m (drawn) |
| Feet on the avenues | 0.12 m below the paving | On the paving |
| Camera pressed against a wall | Looked through the cut-open head | Avatar dissolved ([before](../../assets-src/blender/reference/controller-wall-before.jpg), [after](../../assets-src/blender/reference/controller-wall-after.jpg)) |
| Slowest frame on the first dissolve | n/a | 14.5 ms (83 ms before the shader was prepared in advance) |
| Shadow under the avatar on Low | None | Contact shadow ([image](../../assets-src/blender/reference/controller-low-contact-shadow.jpg)) |
| Walk and Run change | Legs could cross and cancel out | Same foot stays in front, tested at 12 moments in both directions |

| Other checks | Result |
|---|---|
| Movement | Walk 3.0 m/s, run 6.4 m/s, Idle → Jump → Land → Idle |
| Lean | 3.6° forward, 3.5° back, 6.2° into a turn; returns to 0° |
| Cost | The contact shadow adds 1 draw call and 336 triangles: 71 / 70,620 at spawn on High (was 70 / 70,284). From the plaza travel point: High 70 / 68,844, Medium 70 / 68,772, Low 54 / 37,384. At 375 px 28 / 32,608 |
| Frame time | Median 6.9 to 7.0 ms, p95 7.7 to 8.0 ms on all tiers, display-capped |
| Travel and tour | All six destinations land on the drawn ground; tour shows the standing pose and walking resumes |
| Walls and camera | The tower stops the player at z 10.35 and lets them slide; the Learning Academy at z −47.65. Zoom stays within 2.5 to 14 m. At 7 of 24 angles the camera can sit up to 0.22 m inside a wall face (left as it was) |
| Outfits and touch | Four outfits recolour correctly. At 375 px the joystick walks at 1.23 and 3.0 m/s and Sprint runs at 6.4 m/s |
| Cold load, before the Phase 4 files | Overlay gone after 1.36 s in the production build and 1.57 s in the dev build. A hidden page gets no frames from the browser, so a 15 to 20 s wait measured there is not an app delay |
| Not checked | A real phone, and the reduced-motion setting in a browser |

## Phase 2 evidence · 2026-12-15

| Check | Result |
|---|---|
| Asset | 1,408,972 B staged, 475,504 B shipped; 23,880 triangles, 8 primitives with UVs, 8 materials, 17 bones, 5 clips, height 1.804 m, lowest point 0.0 |
| Contract | 13 original bones keep names and parents; seven material slots and five clip names unchanged. Four leaf bones and `CA_Avatar_Eyes` added. Triangle budget raised from 15,000 to 24,000 |
| Renders | `assets-src/blender/reference/developer-avatar-v2.png` (front, three-quarter, side, back), `-face.png`, `-extremes.png`, `-clips.png`, `-in-app.jpg` |
| Deformation | Arms out level, arm forward with a 135° elbow, arm forward and back, squat, knee to hip height, torso and head twist. The first version stretched the sleeve into a wing with the arms out; the arms were resculpted 40° open and the fault is gone. Walk, Run, Jump and Land frame strips show no tearing |
| Foot contact | Idle 0 drift; Run at most 0.007 m/s; Walk 0.02 m/s average, 0.41 m/s in the worst frame |
| Reproducible | `npm run asset:avatar-v2` gives a byte-identical staged file |
| Browser, 1280×800 | Walk 3.0 m/s, Run 6.4 m/s, Jump, Land and Idle play in order; camera distance 2.5 to 14 m; outfits and skin tones tone1, tone2 and tone5 recolour live |
| Cost at spawn | High 70 calls / 70,284 triangles (was 67 / 25,472); Low 54 / 38,824 (was 52 / 15,530); 375 px Low 27 / 32,272 (was 26 / 10,754) |
| Frame time, dev server | median 7.0 ms, p95 7.4 ms on High and 7.8 ms on Low, display-capped near 144 Hz |
| Gates | typecheck, lint, production build pass; Vitest 138 tests in 21 files pass |

Open after Phase 2: no lighter avatar for Low, no real phone test, GPU memory not measured, no facial animation.

## Phase 1 evidence · 2026-12-15

| Check | Result |
|---|---|
| Shared material library | 23 materials in `src/three/materials/library.json`, read by the app and by Blender |
| Surface maps | 6 tiling surfaces, 18 WebP files at 512², 1.0 MB in total; Low loads the 6 colour maps only. Generated by `scripts/blender/surface_textures.py`, no external images |
| Blender and app comparison | West Portal, same camera, same materials and light: `assets-src/blender/reference/app-look-blender.png` against `app-look.html`. Colour, shadow direction and contrast agree by eye. Not compared numerically |
| Optimiser | West Portal 2,098,932 B to 896,188 B; 33,776 triangles, 19 primitives and material names unchanged; loads with the decoder the app uses |
| Draw calls, 1280×800 | Plaza High 67 (baseline 69), overview High 118 (119), Plaza Low 52, 375 px Low 26 (27). Plaza Low was read with the Tech District loaded but without the baseline's travel step (61), so it is not a like-for-like comparison |
| Frame time, Plaza, dev server | High, Medium and Low: median 6.9 to 7.0 ms, p95 7.3 to 7.5 ms. The display caps near 144 Hz, so this shows no regression, not the headroom |
| Fallbacks | Missing textures give flat library colours; 2D map mounts no canvas; changing tier leaves one canvas |
| Gates | typecheck, lint, production build pass; Vitest 136 tests in 21 files pass |

Open after Phase 1: the old tower, avatar, blocks and landmarks still use their own materials and look dark in the new light until their phases replace them. No physical phone was tested. Texture memory was not measured.

---

The rest of this page is the 2026-12-13 record.

## Scope and evidence

| Check | Result |
|---|---|
| Repository | 23 route entries including the redirect, one world canvas, 29 feature and system entries, six districts, eight registered locations, three GLBs and three corresponding Blender sources. [Detailed inventory](FULL_3D_INVENTORY.md). |
| Blender MCP | No registered server in this client. Blender 4.5.10 LTS and its loopback listener were present. An unsaved scene was open. [Connection check and safe resume procedure](BLENDER_MCP_SETUP.md). |
| Source validation | No Blender file opened, modified or saved. Mesh topology, source dependencies, scratch round trip, rendering and export via MCP remain unverified. |
| Three.js | Three existing GLBs parsed. Binary header, declared length, internal buffers, transformed bounds and normal lengths checked. The five avatar clips advanced to mid-clip in a mixer. No standalone Khronos validator run. |
| Frontend | `npm test` passed 127 tests across 19 files, including asset tests. `npm run typecheck`, `npm run lint` and `npm run build -- --outDir <unique temporary folder>` passed. Existing build output preserved. |
| Browser | Isolated local production preview with no API proxy. WebGL 2 on AMD Radeon. All three assets reported loaded. Inspected rendered frames at desktop and phone width, all six travel destinations, Tour overview and the SVG fallback. Browser log sample included a Three.js Clock deprecation warning. No capture of every network request. |
| Interaction | Walking triggered the tower prompt. E opened its customization and career dialog. Escape returned to the prompt. Switching to the map showed district and building footprints. No physical interior transition exists. |
| Controls and performance | Controller, collision, joystick, streaming and proximity have automated coverage. No physical touch-device test, full wall or camera sweep, manual sprint/jump sequence, new FPS measurement or GPU timing. See [tier samples](FULL_3D_INVENTORY.md). |
| Integration suites | Frontend asset and component tests ran within Vitest. No separate end-to-end or backend integration suite ran during this frontend-only audit. |

## Disposition

| Item | Disposition | Next evidence required |
|---|---|---|
| Developer avatar | Replaced by v2 on 2026-12-15; the first export is kept | Review weighted joint deformation, five clips, material variants and all controller inputs on a candidate. |
| Developer Tower | Retain current export | Demonstrate a legible sidewalk entrance and preserved collider, interaction and tour framing. |
| Tech District | Retain current export | Check all three buildings, prompt paths, streamed release, fallback models and draw cost. |
| City and other districts | Planned | Establish one street section before extending the kit. Four districts currently have preview landmarks. |
| Interiors and modular customization | Conditional | Confirm supported entry, return and selection contracts before adding any models or UI. |
| Reconstruction and final sign-off | Blocked | Complete the MCP probe, then proceed through the [phased plan](3D_RECONSTRUCTION_PLAN.md). |

No asset was replaced, added or removed. No runtime, server, database, dependency or Git history change was made by this audit. Preview screenshots were inspected in session. No new image files were added to the repository.
