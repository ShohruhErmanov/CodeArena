# Traffic: state of the work

2026-12-25.

| Phase | State |
|---|---|
| 1. Audit | done: `TRAFFIC_CITY_AUDIT.md` |
| 2. Road network | done: 460 lanes, 45 junctions, 135 crossings, computed from the city's own road data |
| 3. Light and sign models | done: `asset:traffic-signals`, headless Blender, source in `assets-src/blender/` |
| 4. Working lights | done: 25 junctions, one controller each |
| 5. Cars and junctions | done: five models, 14 states, right of way, no entry without room behind the junction |
| 6. People | done: crossings, lights, gaps in traffic |
| 7. Drivers, player, sound, debug view | done |
| 8. Profiles and measurements | done on one computer: `TRAFFIC_PERFORMANCE.md`; no frame rate, no phone |
| 9. Tests and browser check | done with the limits named in `TRAFFIC_QA_REPORT.md` |

## Checks that were run on the final code

| Check | Result |
|---|---|
| `tsc -b`, `eslint .`, `vite build` | no errors |
| Frontend and asset tests | 1,104 passed, 8 skipped, 0 failed (after the G 63 was taken out) |
| Backend unit tests | 846 passed, **1 failed** |
| Backend integration tests | 157 passed, **18 failed** |

The backend was not changed by this work. Its failures:

- Unit, `mounts jsdom and its dependencies only for challenges with a page`: the test looks for `/node_modules/` in a path that has
  backslashes on Windows.
- Integration, JavaScript and React practice: the sandbox reads jsdom from a Windows folder through Docker Desktop. Reading its
  1,354 files took 13.6 s, loading it more than 40 s, and the runner stops earlier. Solutions that need a page cannot be checked on
  this computer until that is faster.

Two waiting times in tests were raised, because laying out the open world (existing code) takes about five seconds the first time:
`testTimeout` in `vite.config.ts` and the wait for the map in `WorldMap.test.tsx`. What they check is unchanged.

## Known limits

- Left out on purpose: the two dead ends of the Tech District, the lane in front of the arena and the inner part of South Avenue
  (reasons in the audit).
- The parked Onix closes the learning loop. It opens as soon as somebody drives the car away.
- One lane per direction: no overtaking of moving cars.
- Cars live within 215 m of the player and appear out of sight or far away.
- Nothing happens to a player for traffic offences; since 2026-12-26 red lights no longer hold the car.

## Open

- Try it on a real phone and on a 60 Hz screen.
- Decide whether the Onix may be parked elsewhere.
