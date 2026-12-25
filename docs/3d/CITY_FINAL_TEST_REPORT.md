# City final test report

2026-12-23, branch `feat/assessment-authoring`, HEAD `41dbbd6`, nothing committed. Node 26.15.1 is installed on this computer, although
the project expects Node 20 (see CLAUDE.md).

## Gates

| Check | Result |
|---|---|
| Typecheck (`npm run typecheck`) | clean |
| Lint (`npm run lint`) | clean |
| Frontend tests (`npx vitest run`) | 700 passed, 8 skipped, **7 failed** in 3 files: `i18n.test.ts`, `avatarStore.test.ts`, `editorPrefs.test.ts`. All 7 use `localStorage`; with `NODE_OPTIONS=--no-experimental-webstorage` those files pass (38 of 38). Cause: Node 26's own `localStorage` hides jsdom's. Not touched by this work |
| Asset tests (`tests/assets`, part of the above) | 185 passed, 8 skipped |
| Interior tests (`src/features/company-interiors`) | 56 passed, including the new fast-lift test |
| Build (`npm run build`) | passes |
| Backend unit tests (`npm run api:test`) | 754 passed, **1 failed**: `practice-js-grader.test.ts`, "mounts jsdom and its dependencies only for challenges with a page". The backend was not changed |

### After the Low and Medium reduction (same day)

| Check | Result |
|---|---|
| Typecheck, lint, build | clean, clean, passes; the simplifier is its own 54 KB file (19 KB gzipped) |
| Frontend tests, `NODE_OPTIONS=--no-experimental-webstorage npx vitest run` | 79 files, 718 passed, 8 skipped, 0 failed (after the far cars) |
| New tests | `farVersion.test.ts` (3), `shadowHold.test.ts` (2), `farCar.test.ts` (3), far cars in `tests/assets/vehicles.test.ts` (2), and in `tests/assets/interiors.test.ts` every building's furniture built on each tier: High stays fully detailed, the batches do not grow, all far below half |
| Browser | every room of all nine buildings on Low and on Medium ([optimisation](CITY_ASSET_OPTIMIZATION.md)); close-ups of the far furniture in the Headquarters workspace and the Academy library |

## In the browser

Dev server on port 5173, in-app browser, 1280×800 and 375×812, WebGL 2 on AMD Radeon.

| Check | Result |
|---|---|
| Enter each of the nine buildings with E | all nine, 6.1–8.2 s from arrival to standing in the reception (this includes loading the rooms) |
| Leave each building | all nine, 3.5–4.1 s, ending 3.0–3.6 m south of the doorway |
| Every room, four directions | 92 of 92 rooms: on the right storey, lit (see [visual QA](CITY_VISUAL_QA.md)) |
| Lift | tower: called, entered, floor chosen in the panel, ridden to floor 11 (46.8 m), and back; closed lift doors block on two upper floors |
| Room door | Data Center server hall: prompt, opens on its hinge, walked through |
| Phone width | Marketplace at 375 px: Auto picked Low, entered, exit by the hand button, no sideways scrolling |
| Graphics tiers inside | Low, Medium and High switched while inside the Coding Arena; the player stayed inside |

## Not tested

- A real phone, a 60 Hz display, a slow network.
- The lift ride in seven buildings in the browser (same code; the headquarters ride and the tower at 10 fps are automated tests).
- Vehicles, the 2D map, sign-in and signed-in panels, and the Backend District's practice link were not re-run in this pass; nothing in
  them was changed.
- Blender preview renders of the rooms.
