# Performance regression tests

Two kinds, kept apart on purpose. Unit tests check *causes* (a resource not released, a second download, a listener left
behind) and never a frame rate, so they do not flake. Frame rates and times are measured by a separate script.

## Unit tests (`npm test`)

| Guards against | Test |
|---|---|
| Shaders compiled while the page waits; programs asked for twice (normals, shadow depth setup, fog); renderer methods not given back | `src/three/utils/programGate.test.ts` |
| Model downloaded twice, released too early or never | existing `src/three/loaders/*.test.ts` |
| A new worker per call, idle workers kept, lost answers when a worker crashes | `src/lib/workerClient.test.ts` |
| Long work in one piece; failures in a later slice swallowed | `src/lib/inSteps.test.ts` |
| Several AudioContexts; output running while nobody is heard | `src/lib/audioOutput.test.ts` |
| Several open-world squares built in one frame | `src/features/world/openworld/sectors.test.ts` |
| Loading bar at 100 % or moving back while work is left; endless loading screen; unhandled missing model | `src/components/layout/LoadingOverlay.test.tsx` |
| Fast attribute reading that differs from three.js | `src/three/geometry/attributes.test.ts` |
| Performance panel on by default, or its key listener left behind | `src/features/world/debug/PerformancePanel.test.tsx` |
| 3D chunk loaded on devices without WebGL 2 | `src/pages/WorldPage.test.tsx` |
| Model files over their budget, wrong parts, bad far versions | `tests/assets/` |

## Measuring

```
npm run build
npx vite preview --port 4173      # in a second terminal; the API is optional
npm run perf:startup -- --runs=3
npm run perf:play
npm run perf:memory -- --runs=6
npm run perf:session -- --minutes=15
```

The script starts a fresh headless Chrome with an empty profile and needs no extra package.

| Option | Meaning |
|---|---|
| `--tier=high\|medium\|low` | Graphics profile, chosen through the device hints Auto reads |
| `--steps=stand,look,run,travel,junction,openWorld,dealer,seat,enter,home,drive,sky,quality` | Parts of `play`. Also `officeIn,office,officeOut`: into Company Headquarters, a working floor, out again (leave before `home`) |
| `--cpu=4 --mbit=20` | Slower processor and network |
| `--width --height --dpr --mobile` | Phone-sized window with touch. Emulation, not a phone |
| `--profile --tasks=5` | What the longest tasks were busy with |
| `--trace` | Long tasks of the graphics process |
| `--url --dist --out` | Another build, its source maps, a JSON file for the result |

What to look at: `longest` and `blocked` (main-thread tasks over 50 ms), `over100` (frames over 100 ms), `waited for
shaders` (must stay empty in `play`; it names the shader and the caller), and in `perf:memory` whatever still grows
after the second round.

Rules that keep numbers comparable:

- Compare two builds by turns (A B A B) and within minutes: the speed of a laptop drifts by up to a factor of three.
- Nothing else may run at the same time, in particular no tests and no build.
- `fps` is capped by the display timing of headless Chrome. For the cost of a frame look at `cpu` (milliseconds of script
  per frame).
