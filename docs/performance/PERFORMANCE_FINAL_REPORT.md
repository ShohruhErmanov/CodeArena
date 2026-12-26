# Performance: final report

2026-12-25, branch `feat/assessment-authoring`, compared with commit `74db20a`. Conditions and the old numbers are in
[PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md), causes and evidence in [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md).

## Result (High, 1920 x 1080, laptop with RTX 4060, headless Chrome 159)

| | Before | After |
|---|---|---|
| City visible | 8.7 s | 4.2 s |
| Player moves | 9.7 s | 4.5 s |
| Longest freeze while starting | 5.5 s | 0.5 s |
| Worst frame looking around | 349 ms | 15 to 21 ms |
| Worst frame getting into a car and driving | 557 ms | 32 to 35 ms |
| Worst frame, fast travel | 197 ms | 75 to 104 ms |
| Worst frame, entering and leaving buildings | 731 ms | 127 to 202 ms |
| Tasks over 50 ms in all eight parts of play | many, up to 726 ms | none in the last two runs |
| Changing to Low by hand, longest task | 4,140 ms | 305 ms |
| First chunk of code | 1.2 MB | 660 kB |
| Transferred at the first visit | 27.6 MB | 27.6 MB |
| Heap after playing | 49 to 51 MB | 53 to 55 MB |
| Average frame rate, standing | 103 | 103 to 112 |

The average frame rate was good before and is the same now: the problem was freezes, not speed.

## Main cause

three.js compiled about ninety shaders one after the other while the page waited, and again whenever something new came
into view. `src/three/utils/programGate.ts` now has them compiled beside the page. The other fixes move arithmetic
into workers or slices.

## Changed files

- Measuring: `scripts/perf/`, `package.json` (`perf:*`), `src/features/world/debug/` (panel, F9), `src/lib/debugging.ts`
- Shaders: `src/three/utils/programGate.ts`, `src/features/world/systems/BackgroundShaders.tsx`
- Workers and slices: `src/lib/workerClient.ts`, `src/lib/inSteps.ts`, `openworld/layout.worker.ts`, `people/routes.worker.ts`,
  `src/three/geometry/simplify.worker.ts` and their callers
- Start: `World3D.tsx`, `WorldPage.tsx`, `LoadingOverlay.tsx`, three languages of `i18n/messages/world.ts`
- Streaming: `openworld/sectors.ts`, `company-interiors/systems/furniture.ts`, `InteriorScene.tsx`, `kitBatches.ts`
- Sound: `src/lib/audioOutput.ts`

Backend, database, API, authentication, model files, vehicles' places and graphics profiles are unchanged. Nothing was
removed from the city.

## Tests run

- `vitest` (interface and assets): 1,138 passed, 8 skipped, 0 failed
- `tsc -b`, `eslint .`, `vite build`: clean
- Backend tests were not run again, because no backend file changed.
- Screenshots of the plaza and the junction compared with the old build: same picture, other cars and people.

## What is left

1. **Start:** pieces of up to 0.5 s under the loading screen, from mounting the scene and baking the environment map.
2. **Changing the profile** rebuilds much of the scene. About 70 ms to Medium here, but 900 ms in a run with a processor
   slowed down three times. Auto does this a few times at most.
3. **27.6 MB** at the first visit, half of it cars. Matters on slow lines.
4. **One unexplained task of 515 ms** in one of about five runs through the doors.
5. On an emulated phone the city still needs about ten seconds.

## After merging the dealerships, economy, birds and navigation (late on the same day)

`main` had brought two car dealerships, birds that land, a mini-map with navigation and the economy. Both builds by turns,
High, best of the runs while the computer was quiet:

| | Before the merge | After it |
|---|---|---|
| City visible | 5.4 s | 4.2 s |
| Standing, frames per second | 102.8 | 103.2 |
| Standing, script per frame | 5.8 ms | 6.2 ms |
| Transferred | 27.6 MB | 28.2 MB |

The start is not really faster: the difference is how busy the computer was, and in the pair before both took 6.0 s. Tasks
over 50 ms while playing: none, also on the way into both dealerships (worst frame there 183 to 240 ms, right after the
script's jump). Step: `npm run perf:play -- --steps=dealer`.

Six visits to the dealerships: all memory 303 to 304 MB, buffers, textures and programs steady, the heap 64.4 to 65.9 MB.
That last rise, 0.3 to 0.4 MB a visit, is not explained yet; it is small, but worth another look with a longer run.

## Limits of these numbers

No physical phone, no weaker computer, no 60 Hz screen and no visible browser window was measured. Another program used
the same computer during part of the evening. Runs that were clearly disturbed are not in the tables, except the
fifteen-minute session, where it is said.
