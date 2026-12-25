# Performance baseline

The state before this work: commit `74db20a`, built with `npm run build`. Measured on 2026-12-25.

## Conditions

| | |
|---|---|
| Computer | Laptop: AMD Ryzen 9 8945HS (8 cores), 16 GB memory (about 4 GB free), Windows 11, Balanced power plan, on mains power |
| Graphics | NVIDIA GeForce RTX 4060 Laptop, through ANGLE on Direct3D 11 |
| Browser | Chrome 159, headless (`--headless=new`), empty profile for every run |
| Window | 1920 x 1080, pixel ratio 1 |
| Network | Local server, so transfer time is close to zero unless a limit is named |
| Tool | `scripts/perf/measure.mjs`, see [PERFORMANCE_REGRESSION_TESTS.md](PERFORMANCE_REGRESSION_TESTS.md) |

No physical phone and no weaker computer was available. "Phone" below is an emulated 390 x 844 window with touch, pixel
ratio 3, and a processor slowed down four times, still with the graphics card above. The laptop's speed drifts with its
temperature and with other programs, so differences below about 20 % mean nothing.

## First visit

Milliseconds from the start of the navigation. High is the median of three runs, the others are single runs.

| | High | Medium | Low | Phone (emulated) |
|---|---|---|---|---|
| First interface | 600 | 438 | 445 | 1,022 |
| Canvas | 2,277 | 1,984 | 2,017 | 9,023 |
| City visible | 9,479 | 8,531 | 8,270 | 17,337 |
| Player moves | 10,606 | 10,191 | 9,509 | 18,271 |
| Longest task | 5,878 | 5,335 | 5,152 | 7,256 |
| Blocked in total (part of tasks over 50 ms) | 12,041 | 9,857 | 9,407 | 19,514 |
| Requests | 79 | 74 | 62 | 56 |
| Transferred, MB | 27.64 | 19.27 | 18.42 | 14.83 |

The counts for the phone stop two seconds after the city opens, the others after five.

## Playing (High)

| Part | fps | Worst frame, ms | Frames over 33 / 100 ms | Longest task, ms | Blocked, ms |
|---|---|---|---|---|---|
| Standing on the plaza | 103 | 20 | 0 / 0 | 0 | 0 |
| Looking around | 77 | 349 | 5 / 5 | 351 | 931 |
| Running | 106 | 56 | 1 / 0 | 0 | 0 |
| Fast travel through all districts | 88 | 197 | 16 / 6 | 133 | 473 |
| Busy junction | 129 | 139 | 2 / 1 | 143 | 93 |
| Entering and leaving two buildings | | 731 | - / 6 | 726 | 2,458 |
| Getting into a car and driving | 121 | 557 | 7 / 4 | 476 | 880 |

Memory after these parts: 49 to 51 MB of JS heap, 206 listeners. Frame rates over 100 come from the 144 Hz timing of the
browser; only differences in the worst frames and tasks matter here.
