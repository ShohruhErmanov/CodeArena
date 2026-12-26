# Tyre dynamics

`src/features/vehicles/physics/tyre.ts`. Each of the four tyres turns slip and load into a force, 240 times a second.

## The curve

Pacejka's Magic Formula, `F = load · grip · D · sin(C · atan(B·s − E·(B·s − atan(B·s))))`. Slip along the wheel (κ) and across it (tan α)
are each divided by their own peak and combined into one, so braking takes grip from cornering and the other way round.

| Surface | B | C | D (peak) | E | Peak slip | Peak angle, tan α | Rolling | Where from |
|---|---|---|---|---|---|---|---|---|
| dry | 10 | 1.9 | 1.00 | 0.97 | 18 % | 0.15 | 0.012 | MathWorks |
| wet | 12 | 2.3 | 0.82 | 1.00 | 9 % | 0.13 | 0.013 | MathWorks |
| snow | 5 | 2 | 0.30 | 1.00 | 31 % | 0.20 | 0.030 | MathWorks |
| ice | 4 | 2 | 0.10 | 1.00 | 39 % | 0.18 | 0.013 | MathWorks |
| gravel | 7 | 1.7 | 0.60 | 0.90 | computed | 0.20 | 0.020 | D from a table, rest **estimated** |
| grass | 7 | 1.7 | 0.45 | 0.90 | computed | 0.20 | 0.050 | **estimated** |
| slush | 6 | 2 | 0.24 | 1.00 | computed | 0.20 | 0.040 | **estimated** |
| mud | 6 | 1.8 | 0.32 | 0.95 | computed | 0.20 | 0.070 | **estimated** |

B, C, D and E of the first four rows are published typical values for force along the wheel. **All peak angles are estimated**, and so
is the use of the same curve sideways with 93 % of the grip. Rolling resistance: asphalt and gravel from a table, the rest estimated.

A tyre usually stands on a mixture (half snow, half wet asphalt); the shares are added up. See
[ROAD_SURFACE_SYSTEM.md](ROAD_SURFACE_SYSTEM.md).

## What changes the grip

- **The car's own tyre** (`tyre.grip` in the profile), fitted to published braking and skidpad figures where they exist.
- **Load:** a tyre pressed down twice as hard loses 10 % of its coefficient (estimated). That is why weight transfer costs grip.
- **Winter tyres:** dry ×0.94, wet ×0.96, slush and snow ×1.2, ice ×1.3. The snow value lies between the test figures found; the others are
  estimates.
- **Water:** see below.

## Hydroplaning

Critical speed from Horne's formula, 10.35·√p mph (p in psi), times the sixth root of 2.5 mm over the depth of the water, times 1.12 for the tread.
From 70 % of that speed on the grip fades, down to 8 % in deep water. A film below 0.6 mm does nothing.

Published: the formula, for smooth tyres in deep water. **Assumed:** the reference depth, the tread factor, the thin film and the way
the grip fades. It shows the right behaviour (faster, deeper and softer tyres float earlier); its numbers are an approximation.

## What it gives

Measured stops and lateral grip on every surface are in [PHYSICS_VALIDATION_REPORT.md](PHYSICS_VALIDATION_REPORT.md).
On snow and ice the peak is flat and lies at large slip, so a locked wheel stops almost as well as ABS there; on wet asphalt ABS wins clearly.
The snow plough that builds up before a locked wheel in deep snow is not modelled.
