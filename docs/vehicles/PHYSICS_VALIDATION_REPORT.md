# Physics validation

Measured on 2026-12-26 with `src/features/vehicles/validation/trials.ts`: an endless flat road, one driver, fixed step 1/60 s. **This is a
comparison with published figures, not a proof of accuracy.** Tyre grip was fitted to some of them (see the
[profiles](VEHICLE_SPECIFICATION_PROFILES.md)); such a figure agrees by design. No real car was measured for this.

## A, B, C: dry road

Published values in brackets. Seconds, km/h, metres, g.

| Car | 0–30 | 0–60 | 0–100 | 0–60 mph | Top speed | 100–0 | 70–0 mph | 60–0 mph | Bend |
|---|---|---|---|---|---|---|---|---|---|
| gentra | 2.2 | 5.3 | 12.5 (13.1) | 11.7 | 182 (179) | 43.3 | 54.8 | 40.6 | 0.83 |
| malibu | 1.8 | 3.7 | 7.1 | 6.8 (5.7) | 209 | 40.9 | 51.4 (52.1) | 38.2 | 0.87 (0.86) |
| tahoe | 1.6 | 3.5 | 7.6 | 7.2 (7.2) | 180 | 45.6 | 57.2 (58.2) | 42.5 | 0.76 (0.75) |
| traverse | 1.4 | 3.1 | 6.8 | 6.4 (7.3) | 210 | 43.5 | 55.0 | 40.9 | 0.80 |
| equinox | 1.6 | 3.9 | 8.9 | 8.4 (9.1) | 200 | 43.2 | 54.7 | 40.5 | 0.81 |
| onix | 1.9 | 4.2 | 9.3 | 8.8 | 202 | 42.5 | 53.4 | 39.8 | 0.84 |
| cobalt | 2.2 | 5.2 | 11.9 (12.6) | 11.2 | 180 (170) | 43.2 | 54.4 | 40.4 | 0.82 |
| damas | 3.1 | 10.0 | 30.7 (24.5) | 27.8 | 119 (112) | 48.7 | 61.1 | 45.5 | 0.71 |
| captiva | 2.1 | 4.3 | 9.6 (9.5) | 9.0 | 180 (180) | 44.3 | 56.3 | 41.7 | 0.78 |
| tracker | 2.0 | 4.0 | 8.0 (8.9) | 7.6 | 198 (198) | 43.1 | 54.4 | 40.3 | 0.82 |
| monza | 2.2 | 5.0 | 11.2 (12.9) | 10.6 | 183 (175) | 42.3 | 53.3 | 39.5 | 0.84 |
| bmw-x5 | 1.3 | 2.8 | 6.1 (5.5) | 5.8 | 243 (243) | 39.8 | 50.0 | 37.0 | 0.86 |
| bmw-m2 | 1.4 | 2.9 | 5.1 | 4.9 (3.9) | 250 (250) | 36.7 | 46.3 | 34.2 (34.4) | 1.05 (1.07) |
| bmw-m3-e36 | 1.6 | 3.1 | 6.0 (5.5) | 5.8 | 250 (250) | 39.3 | 49.3 | 36.6 | 0.89 |
| amg-gt | 1.3 | 2.5 | 4.3 (4.0) | 4.1 | 304 (304) | 35.5 | 44.8 | 33.2 | 1.03 |
| mercedes-300-sl | 2.0 | 3.9 | 7.8 (9.3) | 7.5 | 222 (235) | 50.2 | 63.3 | 46.9 | 0.70 |
| g-class | 1.2 | 2.7 | 5.7 (5.9) | 5.4 | 210 (210) | 44.1 | 55.8 | 41.5 | 0.76 |

- Top speeds equal to the published ones come from an electronic limiter (AMG GT included): they show that the car has power enough, no more.
- **Largest deviations:** Damas 0–100 +25 %, M2 0–60 mph +26 %, Malibu +19 %, 300 SL −16 %, Monza −13 %, Traverse −12 %, E36 +10 %.
  Probable reasons for the slow sporty cars, not tested: the model starts from idle without launch control, and American magazines leave out the
  first foot of the run. The Damas nears its top speed at 100 km/h, so small errors in drag weigh heavily; its test belongs to an older version.
- Braking and skidpad agree within 3 % where a figure exists; that is the fitted part.

The tests allow −20 % to +33 % for acceleration and −8 % to +9 % for top speed.

## D: five surfaces and more

Gentra, summer tyres; with driving aids / without.

| Surface | 0–30 km/h, s | 0–60 km/h, s | 60–0 km/h, m (ABS / locked) | Bend, g |
|---|---|---|---|---|
| Dry | 2.2 / 2.2 | 5.3 / 5.3 | 16.0 / 16.8 | 0.83 |
| Wet | 2.3 / 2.8 | 5.5 / 6.0 | 19.1 / 23.1 | 0.68 |
| Gravel | 3.1 / 3.5 | 6.9 / 7.3 | 25.9 / 25.9 | 0.52 |
| Snow | 6.5 / 7.0 | 14.6 / 15.1 | 45.9 / 47.0 | 0.25 |
| Slush | 9.4 / 10.3 | 21.5 / 22.4 | 53.4 / 55.1 | 0.19 |
| Ice | 20.2 / 21.7 | never | 127.4 / 131.2 | 0.08 |

Order and proportions follow the published friction values. One magazine test in the research stops a Golf from an unstated speed in 45 m locked and 32 m with
ABS on dry asphalt, and shorter locked than with ABS on snow and ice. The model shows neither the large gain on dry asphalt nor the reversal on snow.

## Keeping the car in hand

Largest angle in degrees between where the car points and where it goes, keyboard input, summer tyres: full throttle in a bend from 30 km/h /
a lifted foot in a bend at 80 km/h. Before 2026-12-26 the Damas and the 300 SL had no aids and the M3 E36 only ABS: they spun round.

| Car | Dry | Wet | Snow | Before, dry | Before, snow |
|---|---|---|---|---|---|
| malibu (reference) | 6 / 9 | 5 / 11 | 3 / 12 | same | same |
| damas | 3 / 10 | 2 / 10 | 11 / 11 | 7 / 80 | 72 / 35 |
| bmw-x5 | 5 / 6 | 3 / 10 | 8 / 12 | same | same |
| bmw-m2 | 4 / 14 | 3 / 8 | 11 / 11 | same | same |
| bmw-m3-e36 | 6 / 8 | 4 / 11 | 12 / 12 | 76 / 9 | 75 / 23 |
| amg-gt | 4 / 14 | 3 / 7 | 11 / 11 | same | same |
| mercedes-300-sl | 4 / 10 | 5 / 10 | 12 / 12 | 77 / 79 | 74 / 31 |
| g-class | 5 / 9 | 3 / 11 | 7 / 12 | same | same |

`trials.test.ts` holds every car to these limits on dry, wet and snowy roads. With the aids switched off (B, T, N) the rear steps out as before.

## E: tyre marks

Checked by tests and by pictures from the browser: nothing in normal driving, dark pairs under locked wheels, curved pairs in a slide, tracks in snow
and slush, almost none in standing water. By night the marks and the headlight beam look right.

## F: the same road through the seasons

Table and comparison with tyre tests: [SEASONAL_DRIVING_PHYSICS.md](SEASONAL_DRIVING_PHYSICS.md).

## Behaviour checked by tests

Front-wheel drive runs wide, rear-wheel drive steps out under power without ESC and holds with it; TCS limits wheelspin; a car driven straight on
stays straight on every surface; ABS keeps it steerable on a wet road; a stopped car does not creep; hydroplaning needs speed and depth; the result is the
same every time. AI traffic on four levels of grip over 150 s: no collisions, never beyond the tyres' limits, no red light run on snow or ice.

## In the browser

Headless Chrome on the development computer (integrated AMD Radeon): getting in, driving, stopping and getting out; dashboard, limit sign, aids, brake lights; every
trial weather; desktop, portrait and landscape phone sizes. No errors in the console apart from a deprecation notice of three.js.

## Not verified

- No comparison with a real car or a professional simulator, and no video was used.
- No real phone, no gamepad or steering wheel, no 60 Hz display check.
- The red-light stop cannot beat physics: on ice, seen 90 m ahead, a fast car may slide over the line.
