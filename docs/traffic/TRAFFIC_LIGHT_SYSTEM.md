# Traffic lights

## Standard

Uzbekistan follows the Vienna Convention, so the sequence is **red, red with yellow, green, flashing green, yellow, red**.
Values in `config/signalTiming.ts`:

| | Seconds |
|---|---|
| Green (flashing part included) | 20 (plaza ring 16) |
| of it flashing | 3 |
| Yellow | 3 |
| Red for everybody | 1.5, up to 4 more while a vehicle is still inside |
| Red with yellow | 1 |

One full cycle of two phases takes 51 s (ring 43 s). `JUNCTION_TIMING` overrides single values by junction id. Cycles start at
different moments so the city does not change all at once. This is a consistent game standard, not a copy of the technical
norm of a real junction.

## Controller

`signals/controller.ts`: one `SignalController` per junction. Arms belong to phases (opposite arms together); only the *active*
phase can ever leave red, so **two conflicting directions cannot be green together** by construction. It answers
`light(phase)`, `secondsLeft(phase)`, `pedestrian(phase)`, `mayWalk`, `countdown`, and has the modes `normal`, `all-red` (emergency)
and `flashing-yellow` (out of service, right of way applies). `signals/signals.ts` holds all controllers.

**One source of truth:** drawn lenses, AI drivers, pedestrians, the player's car, its display and the sounds all read the same
controller. A test renders 70 s and compares every lens with it.

25 of the 45 junctions have lights: 22 T-junctions, two crossroads and the plaza ring, whose four entries take turns in pairs. All
have two phases. The others work by right of way, as the city was drawn: it had no lights there.

## Models

`scripts/blender/traffic_signals.py` (`npm run asset:traffic-signals`) makes `assets-src/blender/traffic-signals.blend` and
`public/assets/3d/traffic/traffic-signals.glb` (45 kB): a post, a mast with an arm over the lane, a pedestrian post with
countdown, lenses, and three signs (give way, no entry, one way). It ran in headless Blender 4.5. Lens positions are written to
`config/signalModel.json`, which the app reads.

## Placement

`signals/placement.ts` puts a post at the stop line on the right, a mast behind the junction facing the same drivers, and
pedestrian posts at both ends of each controlled crossing: 104 posts, 52 masts, 156 pedestrian posts, 24 signs. Where the city
already had a light, the new one stands exactly there (its collider stays valid); others look for the nearest free pavement.

Drawn by `render/signalBatch.ts`: one batch of posts (hidden beyond `signalReach`), three instanced lens meshes, one of
countdown numbers near the camera. Lenses are bright without being lamps: they do not light the street.
