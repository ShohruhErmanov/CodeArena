# Vehicle audit before the physics rebuild

Written on 2026-12-26 at commit `9db9555`, before any code changed. The figures were measured by driving the model of that
commit with a script (full throttle, then full brake from 60 km/h, fixed step 1/60 s).

## What was there

| Part | File | What it did |
|---|---|---|
| Motion | `src/features/vehicles/physics/vehiclePhysics.ts` | One speed along the heading; constant pull fading to a fixed top speed |
| Engine | `physics/engine.ts` | Revolutions and gear worked out from the speed, for sound only |
| Numbers | `config/tuning.ts` | Chosen for play, as its comment said |
| Loop | `systems/vehicleLoop.ts` | Fixed step with interpolation, getting in and out, red-light stop |
| Sound | `audio/` | Three oscillators, filtered noise, synthetic one-shots; not spatial |
| AI traffic | `src/features/traffic/simulation/` | Lane following (Intelligent Driver Model), own fixed step |
| Weather | `src/features/world/climate/` | Measured weather of Tashkent, drawn only |

## Measured limits

| Car | Top speed | 0–60 km/h | 0–100 km/h | 60–0 km/h |
|---|---|---|---|---|
| gentra | 71 km/h | 8.3 s | never | 14.2 m |
| malibu | 82 km/h | 5.9 s | never | 13.6 m |
| tahoe | 76 km/h | 5.8 s | never | 15.7 m |
| traverse | 76 km/h | 6.5 s | never | 14.5 m |
| equinox | 73 km/h | 7.1 s | never | 14.2 m |
| onix | 77 km/h | 6.2 s | never | 14.2 m |
| cobalt | 68 km/h | 9.7 s | never | 14.2 m |
| damas | 49 km/h | never | never | 16.3 m |
| captiva | 71 km/h | 8.1 s | never | 14.2 m |
| tracker | 74 km/h | 6.7 s | never | 14.2 m |
| monza | 75 km/h | 7 s | never | 14.2 m |

The published top speed of the Gentra is 164 to 179 km/h and of the Damas 112 km/h. No car reached 100 km/h, and every braking
distance was the same on dry, wet and snowy roads.

## The ten questions

1. **Why does it feel artificial?** The car always moves exactly where it points. Nothing can slip, so nothing can lose grip.
2. **Real physics or position updates?** A speed and a heading integrated directly. No forces, no mass.
3. **Are wheels simulated?** No. One shared roll angle was drawn on all four; a locked or spinning wheel was impossible.
4. **Is tyre grip calculated?** No. Steering was clipped so that the lateral acceleration never passed a constant.
5. **Mass and inertia?** No mass. A yaw response time stood in for the yaw inertia.
6. **Does the suspension react to surfaces?** The body moved on a spring, driven by smoothed accelerations and synthetic waves; wheels
   carried no load of their own.
7. **Are braking and acceleration coherent?** With each other yes, with the engine no: gear and revolutions had no effect.
8. **Does the audio follow revolutions?** Yes, but of the cosmetic engine. Squeal followed the clipped lateral acceleration.
9. **Do seasonal road conditions exist?** Only as a picture: rain and snow changed the shader and nothing else.
10. **Replace, extend, preserve?** See below.

## Decision

- **Replace:** `vehiclePhysics.ts`, `engine.ts`, `tuning.ts`.
- **Extend:** the climate (ice, slush, temperature), the sound, the dashboard, the AI drivers, the red-light stop.
- **Preserve:** keys and touch controls, getting in and out, doors, lamps, cameras, colliders, streaming, far cars, signals, economy.
- **No physics library.** The city's collision world is a set of circles, boxes and segments shared with the walking player; a rigid-body
  engine would be a second world to keep in step. A four-wheel model of about 500 lines needs none.

## Limits known in advance

- Browser, one main thread: the player's car gets the full model, traffic a reduced one with the same grip.
- Models have no measured masses or tyre data. Published figures are used where found; the rest is marked as estimated.
