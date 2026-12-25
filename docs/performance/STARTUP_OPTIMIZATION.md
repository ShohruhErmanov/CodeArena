# Startup

## Order of the first visit

1. The first chunk (660 kB, 212 kB gzip) draws the interface. The map without 3D has its own chunk.
2. The 3D chunk (1,404 kB, 416 kB gzip) starts the downloads of the tower, the player and the street kits, and the worker
   that lays out the open world.
3. The canvas appears, the scene is mounted, all shaders are requested together.
4. When everything in view is compiled the loading screen opens. It waits for shaders no longer than 6 seconds, so a slow
   driver cannot lock the player out: things then appear one by one.
5. Behind the open screen: shaders for what is not in view, far versions, sounds.

## What the loading screen says

It names the real stage: starting the renderer, loading the city, loading your character, preparing the scene, preparing
light and materials. The bar follows the files (up to 90 %); the rest belongs to the shaders. It never moves back, and it
shows 100 % only when the city opens. A failed file is said, and does not keep the screen closed.

For scripts and the browser's tools the page sets the marks `codearena:models` and `codearena:open`.

## Before and after

Milliseconds; conditions as in [PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md).

High, both builds by turns, median of three runs each, late in the evening of 2026-12-25:

| | Before | After |
|---|---|---|
| First interface | 527 | 244 |
| Canvas | 2,153 | 1,415 |
| City visible | 8,712 | 4,161 |
| Player moves | 9,738 | 4,480 |
| Longest task | 5,456 | 493 |
| Blocked in total | 8,817 | 2,112 |

The best single run after the changes, on a quiet computer: visible at 3,767, blocked 1,312.

Other profiles, single runs, city visible / player moves / longest task:

| | Before | After |
|---|---|---|
| Medium | 8,531 / 10,191 / 5,335 | 3,715 / 4,010 / 437 |
| Low | 8,270 / 9,509 / 5,152 | 3,306 / 3,507 / 447 |
| Phone, emulated (processor 4 times slower) | 17,337 / 18,271 / 7,256 | 10,423 / 11,120 / 1,639 |

The bytes did not shrink (27.6 MB in High with everything around the plaza). On a line of 20 Mbit/s there is no fair
comparison: the runs fell into a time when the computer was busy with other work. The old build took 15.2 s in one run,
the new one 11.9 and 12.9 s in two, so expect a smaller gain there than on a fast line.

## What is left

One to two seconds of blocked time in High, in pieces of up to 500 ms, all under the loading screen: mounting the scene (roads,
backend district, decoration) and baking the environment map, where three.js still waits for four small shaders of its own
(about 290 ms together). Mounting the scene in stages would shorten the pieces, not the total.
