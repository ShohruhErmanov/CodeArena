# Performance audit

What was slow, how that was found, and what was done. Every cause was found with a CPU profile of a production build,
with the WebGL calls timed (`scripts/perf/probe.js`) or with a Chrome trace. Numbers before the changes:
[PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md).

## Causes

| # | Symptom | Cause | Evidence | Fix |
|---|---|---|---|---|
| 1 | The city opens after nine seconds, with one freeze of almost six | three.js asks the driver for each shader and waits for it, one after the other: 89 programs, about 90 ms each | The time is inside `getProgramParameter` and `getUniforms` | `ProgramGate`: all programs are requested together and compiled beside the page. An object is drawn once its program is ready |
| 2 | Turning round freezes 349 ms; the first car 557 ms | The same, for materials first seen while playing | `linkMs` in the slow frames | The gate also looks for materials behind the camera or hidden and prepares them |
| 3 | The loading screen itself stands still | The open world's layout (about 0.7 s of arithmetic) ran on the page | CPU profile | Computed in a worker; the result is identical, checked by hash |
| 4 | Freezes while people appear | Path search and pose tables (357 ms) on the page | CPU profile | Path search in a worker, lanes in slices of 6 ms, pose tables shared |
| 5 | Freeze when coming near a building | Furniture was cut and simplified on the page (120 ms), and its light map decoded during drawing (43 ms) | CPU profile of the travel step | Cutting in slices, simplifying in a worker, pictures decoded off the page |
| 6 | About 100 ms again at every building | Programs were deleted with the last material and compiled again at the next building | Program count falling and rising | Programs stay as long as the renderer: about a hundred in the whole world |
| 7 | Slow first use of cars | Far versions of eleven cars simplified on the page | CPU profile | Same worker |
| 8 | Several open-world squares in one frame | Streaming mounted all wanted squares at once | Upload size per frame | One new square a frame, nearest first |
| 9 | Pause at the first sound | Two AudioContexts, created in the moment of use | CPU profile | One, created early, asleep while silent |
| 10 | About 40 empty draws a frame | Batches with no visible piece still set up their shader | Counted `renderBufferDirect` calls | Skipped |
| 11 | 1.2 MB of code before the first picture | The map without 3D pulled the city plan into the first chunk | Bundle analysis | A chunk of its own: 1.2 MB to 660 kB |
| 12 | Changing to the Low profile freezes four seconds | A new canvas compiled everything again as in 1 | `--steps=quality` | Follows from 1 |

Found late, and worth remembering: the first version of the gate asked for the shadow programs with the scene's fog, while
three.js draws shadows without a scene. The programs had the same source but another key, so each was compiled twice, the
second time with the page waiting. Correcting it saved about another second at the start. `waited for shaders` in the
measuring script shows this at once.

## Looked at and left alone

- **API.** The city makes no request twice and none in a chain. Practice data is fetched once for signed-in visitors only
  and again on return or focus. Authentication, CSRF and roles were not touched.
- **`/favicon.svg` twice** at the start is the browser itself.
- **`frameloop="demand"`** is right: while the player walks every frame asks for the next, and the tour rests.
- **Two-sided glass** has its shader state worked out anew every frame (three.js draws it in two passes). Tiny.
- **The `THREE.Clock` warning** comes from the installed fiber version, not from this code.
