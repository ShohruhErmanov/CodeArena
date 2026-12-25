# Traffic performance

Measured on 2026-12-25 on the development computer (Windows 11, 16 threads), development build, 1211 × 908 pixels. No real
phone and no other computer was measured.

## How the cost is kept low

- One fixed-step simulation (30 Hz, at most 6 steps per frame) for everybody; drawing interpolates between two steps.
- Vehicles are indexed per lane, conflicts between lanes are worked out once with the network, so nobody compares all with all.
- All cars of one kind of surface are one `BatchedMesh`, all lenses of one kind one `InstancedMesh`, posts one batch.
- Near cars show cabin and driver, far cars a simple body with dark glass. Reach per profile: `trafficDetailReach` in `quality.ts`.
- Nothing goes through React per frame. The display is updated about four times a second.
- In buildings, in the tour and with "reduce motion" nothing is simulated.

## Settings per profile

| | Low (phones) | Medium | High |
|---|---|---|---|
| Cars (Normal density) | 16 | 28 | 44 |
| Cabin and driver up to | 16 m | 28 m | 42 m |
| Lights drawn up to | 130 m | 190 m | 260 m |
| Car shadows | contact only | yes | yes |

## Cost of drawing

The same picture drawn 60 times with and 60 times without the traffic, in turns, waiting for the graphics card each time
(median milliseconds; "calls" and "triangles" as counted by the renderer).

| View | Profile | With | Without | Difference | Calls | Triangles |
|---|---|---|---|---|---|---|
| Market Street / South Avenue | Low | 14.4 | 13.7 | 0.7 ms | +8 (135) | +50k (237k) |
| | Medium | 27.1 | 27.0 | 0.1 ms | +10 (159) | +81k (474k) |
| | High | 26.7 | 26.0 | 0.7 ms | +14 (167) | +151k (632k) |
| Learning / North Avenue | Low | 13.8 | 13.2 | 0.6 ms | +8 (127) | +47k (268k) |
| | Medium | 16.9 | 16.4 | 0.5 ms | +9 (187) | +66k (605k) |
| | High | 20.9 | 20.1 | 0.8 ms | +10 (233) | +87k (944k) |

Waiting for the card after each picture makes the absolute times longer than in the running game; only the difference says
something about the traffic. The computer was doing other work at the time.

## Cost of the simulation

| | Cars | Time |
|---|---|---|
| Browser, per frame (smoothed), Low | 16 | 0.2 to 1.4 ms |
| Browser, per frame (smoothed), Medium | 28 | 0.5 to 1.3 ms |
| Browser, per frame (smoothed), High | 44 | 0.5 to 1.5 ms |
| Tests (Node), per step, around the player | 44 | 0.13 to 0.15 ms |
| Tests (Node), per step, around the player | 66 | 0.21 to 0.22 ms |
| Tests (Node), per step, whole city | 90 | 0.33 to 0.34 ms |

After a slow frame several steps are made up for, which is where the higher browser values come from.

## What could not be measured

The browser pane was hidden during the measurements and then draws about once a second, so **no frame rate is claimed here**.
While it ran freely, frames came at the display's own pace (13.9 ms) on every profile, but not without interruptions. A frame
rate on a 60 Hz screen, on a mid-range laptop and on a phone still has to be measured; Auto quality lowers the profile, and
with it the number of cars, when frames get slow.

## Files

| File | Size | Budget |
|---|---|---|
| `traffic-cars.glb` | 884 kB | in `assetRegistry.ts`, checked by `tests/assets/traffic.test.ts` |
| `traffic-signals.glb` | 45 kB | same |

The road network is worked out in small slices after the page has started.
