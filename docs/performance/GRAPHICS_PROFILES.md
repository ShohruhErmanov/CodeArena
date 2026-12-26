# Graphics profiles

Source: `src/features/world/config/quality.ts` (what a profile contains) and `adaptiveQuality.ts` (when Auto changes it).

| | Low | Medium | High |
|---|---|---|---|
| Largest pixel ratio | 1 | 1.5 | 2 |
| Shadows (map) | off | 1024 | 2048 |
| Environment map | 64 | 128 | 256 |
| Player model | lite | full | full |
| Cars | lite, far version from 12 m | lite, from 25 m | full, from 35 m |
| Traffic cars / people / birds | 16 / 22 / 8 | 28 / 32 / 14 | 44 / 44 / 20 |
| Traffic lights drawn up to | 130 m | 190 m | 260 m |
| Districts loaded while walking | within 110 m | within 115 m | all |

Since 2026-12-26 (`docs/3d/GRAPHICS_LOOK.md`):

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Shadow map, half-size of its area while walking | none | 1024, 38 m | 2048, 48 m | 4096, 85 m |
| Ambient occlusion, glow, sharpening | no | no | 8 samples, 3 glow steps | 16 samples, 4 glow steps |
| Environment map | 64 | 128 | 256 | 512 |
| Leaves drawn in the shader | no | yes | yes | yes |

Ultra is only ever chosen by hand. It is High with a finer picture (its `tier` is `high`), so tables by tier need no fourth column.

No profile removes a building, a car, traffic, animation or a collision. The performance work of 2026-12-25 changed none of these values.

## Auto and the manual choice

- A choice of Low, Medium, High or Ultra in the city map is final: `resolveQuality` ignores the measured frame rate, and
  `AdaptiveQuality` is not even mounted.
- Auto starts from the device hints and then follows the measured frame time: the 75th percentile of 120 frames, after
  4 seconds of settling, only while the window has the focus.
- It steps down below 45 frames per second and never climbs back on its own. A step that does not make frames at least
  10 % faster is taken back once, and Auto then rests. So it cannot swing between two profiles.
- Steps: High, Medium, Medium at 75 % resolution, Low, Low at 75 %.

## The cost of changing the profile

Shadows are part of every compiled material, so Low needs a new canvas and loads the scene again. That was the worst
freeze in the application. High profile on the reference computer, chosen by hand in the map (`--steps=quality`):

| Change | Longest task before | after | Blocked before | after |
|---|---|---|---|---|
| High to Medium | 658 ms | 71 ms | 1,886 ms | 34 ms |
| Medium to Low (new canvas) | 4,140 ms | 305 ms | 9,730 ms | 1,382 ms |
| Low to High (new canvas) | 1,522 ms | 572 ms | 3,486 ms | 1,096 ms |

Changing to or from Low still shows the loading screen for a moment.

## Performance panel

F9 opens and closes it in development, or in a production build with `?debug` in the address. Nobody else downloads it.
While it is closed nothing is measured; while open it counts the scene twice a second. It shows the frame rate now and
over 10 seconds, frame time and longest frame, draw calls, triangles, visible meshes, programs, geometries, textures,
drivable and traffic cars (with the cost of the simulation), traffic lights, people, the player's animation, the JS heap
(Chromium only), the profile, the district and the loading state. F8 still shows the inner life of the traffic.

## Cost of the look of 2026-12-26

Built site, headless Chrome without the 60 Hz cap, 1600 x 900 at pixel ratio 1, old and new by turns on the development
computer. Median milliseconds per frame:

| | Plaza | Avenue | Lake | Dealership |
|---|---|---|---|---|
| Low, before / after | 5.6 / 4.6 | 4.8 / 5.3 | 5.2 / 6.7 | 6.2 / 8.5 |
| Medium, before / after | 8.2 / 8.6 | 8.6 / 8.9 | 8.0 / 10.7 | 12.3 / 13.3 |
| High, before / after (mean of three runs) | 11.3 / 12.5 | 10.7 / 13.6 | 10.6 / 12.0 | 14.4 / 15.6 |
| Ultra (one run) | 12.2 | 16.4 | 12.8 | 15.7 |

Low, Medium and Ultra were measured once. Runs of the same build differ by up to 5 ms, so small differences mean little.
The slowest 5 % of frames on High took up to 21 ms before and up to 30 ms after. Not measured: pixel ratio 2, a phone, a weaker laptop.
