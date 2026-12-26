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

No profile removes a building, a car, traffic, animation or a collision. This work changed none of these values.

## Auto and the manual choice

- A choice of Low, Medium or High in the city map is final: `resolveQuality` ignores the measured frame rate, and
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
