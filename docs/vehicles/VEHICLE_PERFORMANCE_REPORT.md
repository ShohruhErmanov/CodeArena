# Performance of the new vehicle physics

Measured on 2026-12-26 on the development computer (integrated AMD Radeon), old build (commit `9db9555`) against new build, both served by `vite preview`.

## Processor

| Work | Cost |
|---|---|
| One physics step, plain road | 7.8 µs |
| One physics step with the road under each wheel | 10.7 µs |
| Marks and spray of one step | 0.75 µs |

Measured in Node. At 60 steps a second that is under 0.1 % of one core. Only the driven car runs the full model; parked cars rest, and AI cars use the closed
formulas of `limits.ts`.

## Frame rate, 1920×1080

Frames per second of repeated runs of the same drive, headless Chrome.

| Scene | Old build | New build |
|---|---|---|
| Driving, High | 60, 90, 68, 92, 83 | 62, 59, 70, 95, 82 |
| Driving, Low | 131, 129 | 131, 86 |
| Busy junction, High | 84, 107 | 95, 132 |

**The spread between runs of one build is larger than the difference between the builds** (the computer slows down as it heats up). No loss was found; a small one
cannot be excluded. Draw calls are about the same, shader programs +2, heap about +1 MB.

## Hitches

- Getting in caused one stall of about 130 ms in the new build: Chrome compiled drawing pipelines for the animated engine-speed bar. The bar is now plain rectangles, and
  the stall is gone.
- Marks and puffs are drawn once behind the loading screen, so that the first skid does not compile a shader.
- One stall of 100 to 150 ms about ten seconds into the test drive remains. The old build has it too; its cause was not looked for.

## Memory

Six trips in and out: heap 64.6 → 67.2 MB, buffers steady near 2,016, DOM nodes and listeners constant. Marks and puffs live in arrays of fixed size.

## By graphics profile

| | Low | Medium | High |
|---|---|---|---|
| Marks | 500 | 1,200 | 2,048 |
| Puffs | 60 | 160 | 320 |

The physics is the same on every profile. The cost of the sound was not measured on its own.

## Not measured

A real phone, a 60 Hz display, battery use.
