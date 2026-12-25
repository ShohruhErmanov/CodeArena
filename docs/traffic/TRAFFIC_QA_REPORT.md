# Traffic QA report

2026-12-25, development build, built-in browser of the Claude desktop app, Windows 11.

## All 45 junctions in the browser

A script flew to every junction in turn, watched it for 11 s and took a picture; every simulated car was checked in every frame.

| Checked | Result |
|---|---|
| Junctions visited | 45 of 45 (25 with lights) |
| Cars past a red light | 0 |
| Cars overlapping each other | 0 |
| People hit | 0 |
| Hardest braking seen | 3.9 m/s² |
| First car at red, distance to the stop line | 0.23 to 0.26 m on 75 lanes, never over it |
| Movements seen | 36 straight, 51 right, 16 left |

At learning/west, company/competition/south, garden/linden, the learning bend and the plaza ring nobody turned during those 11 s.
All but the learning bend are used in the longer simulation below.

Six pictures were blocked by a building and were taken again from above. Checked by eye: posts beside the road and facing their
traffic, lenses, signs, crossings, queues behind the line, cars on the road and in their lane, wheels on the ground.
This is one or two pictures per junction, not a long watch of each from several sides.

## Simulation runs

| Run | Result |
|---|---|
| 12 runs, seeds 1, 2, 3 and 5: whole city (90 cars, 3 min), around the centre (44 and 66 cars, 4 min) | 0 collisions, 0 hits of parked cars, 0 red lights, no braking over 6 m/s², longest wait 45 s |
| Whole city, 110 cars, 6 min | 44 of 45 junctions used, 309 of 324 turns and arcs used |
| Centre, 44 cars, 6 min | 21 different cars on the plaza ring |

Not used: the learning bend, closed by the parked Onix.

## Player

| Checked | Result |
|---|---|
| Full throttle towards red, Cobalt | stops in front of the line, display "Red" with seconds, goes on at green |
| Player's car and a parked car | solid, stops |
| Entering a building | traffic stands still, goes on after leaving |
| Tour | lights work, no cars; cars return in explore mode |
| Density Light / Normal / Heavy (Low profile) | 11 cars and falling after 9 s, 16, 24 |
| Phone 375 × 812, 740 × 360, 812 × 375 (emulated) | light display covers no other panel |
| F8 | lanes, stop lines, crossings, boxes and text shown; off again with F8 |
| Console | no errors of the app; 502 for the API, which was not running |

## Faults found and repaired

- The player's car crept over the line at red.
- Cars promised a way behind another one braked at the last moment: now they slow down early enough to come after it.
- A car slowing down for a turn could reach its line just after yellow had ended.
- In narrow side streets a turning car's rear could touch somebody who was nearly over the crossing.
- With heavy traffic new cars came too slowly, so fewer drove than wanted.
- The light display covered the speed panel on small phones held sideways.

## Automated tests

See `TRAFFIC_IMPLEMENTATION_PROGRESS.md` for what was run and how it ended.

## Not checked

- A real phone, another browser, a screen reader, sound by ear.
- Every junction for a long time from several cameras.
- Playing for longer than some minutes in one go.
