# Realistic vehicle physics

How the player's car moves since 2026-12-26. Before that: [REALISTIC_VEHICLE_AUDIT.md](REALISTIC_VEHICLE_AUDIT.md). A simplified
model of real mechanics in plain TypeScript, not a certified simulator; what it measures up to is in
[PHYSICS_VALIDATION_REPORT.md](PHYSICS_VALIDATION_REPORT.md).

## One state

`VehicleState` (with its `chassis`) is the only truth about a car. Wheels, body, lamps, sound, dashboard, marks and spray read
it; none of them invents a value of its own.

```
keys → pedals and steering wheel → engine, clutch or converter, gearbox → driven wheels
road under each wheel (roadSurface.ts) → tyre forces ← load of each wheel ← springs, accelerations
tyre forces + air + slope → speed, slide, yaw → position → collisions → body on its springs
```

| File (`src/features/vehicles/`) | Job |
|---|---|
| `config/profiles.ts` | What each car is ([VEHICLE_SPECIFICATION_PROFILES.md](VEHICLE_SPECIFICATION_PROFILES.md)) |
| `physics/tyre.ts` | Force of one tyre on any surface ([TIRE_DYNAMICS.md](TIRE_DYNAMICS.md)) |
| `physics/powertrain.ts` | Torque curve, gears, converter, clutch, engine braking |
| `physics/chassis.ts` | Loads, wheel speeds, brakes, differentials, driving aids, sum of the forces |
| `physics/vehiclePhysics.ts` | Pedals and hands, position, ground, collisions, body motion |
| `physics/limits.ts` | The same limits in closed form, for the AI drivers and the red-light stop |
| `validation/trials.ts` | Test drives used by the tests and the report |

## The step

A fixed step of 1/60 s, drawn between the last two, so the drive is the same at any frame rate. Inside it the forces take four
substeps of 1/240 s. The speed of each wheel is solved with the tyre force it is about to have (semi-implicit), which is what
keeps it stable at a standstill and on ice.

## Parts

- **Engine:** torque rises to its plateau, then follows the published power to the redline. A closed throttle brakes.
- **Gearbox:** torque converter (multiplies torque while it slips), manual and dual clutch, or a continuously variable ratio. Full
  throttle changes near peak power, gentle throttle early; up and down are 20 % apart, so it does not hunt.
- **Drive:** front, rear or four-wheel; four-wheel drive shares by axle load. Limited-slip differential on the M2, M3 and AMG GT.
- **Top speed** is not a setting. It is where pull and resistance meet, or an electronic limiter if the real car has one.
- **Loads:** weight moves forward under braking and outward in bends: 40 % at once through the arms, 60 % with the springs.
- **Suspension:** pitch, roll and heave as damped springs with the frequency of each car. Every wheel follows the ground, climbs a
  kerb over several steps and has bump stops. The body has no separate spring per wheel.
- **Brakes:** electronic distribution by load, or a fixed share in cars without it. The handbrake locks the rear wheels.
- **ABS** lets the pressure go when a wheel slips past its best grip. **TCS** cuts the engine when a driven wheel spins. **ESC**
  compares the turn with the steering and brakes one wheel. Every car has all three, also those whose originals had none.
- **Hands:** keys know only left and right, so the wheel is turned as far as the tyres can use, a little past that when grip is low, and
  castor helps to catch a slide. Full lock is available when parking.
- **Collisions** as before: four circles against the city's colliders; a hit off the middle also turns the car.

## Controls

Unchanged: W, S, A, D, Space (handbrake), R, E, C and the touch pedals. New: **B** ABS, **T** traction control, **N** stability
control, also as buttons on the dashboard. The choice is kept in `localStorage` (`codearena.driving-aids`).

The dashboard shows speed, the limit of the road, gear, engine speed, tyre state (hold, near the limit, slide) with the slip angle,
the road in one word, the outside temperature, and a lamp for each aid that is working.

## What is approximated or missing

- Steering and throttle are on or off on a keyboard; the pedals move over tenths of a second instead.
- No tyre temperature, wear or pressure loss; no brake fade, fuel, engine temperature or damage.
- No aerodynamic lift; drag area is estimated. No separate unsprung masses, no camber, no anti-roll bars as parts.
- Cars pass over pedestrians' places as before: people are decoration.
- Numbers marked as estimated in `profiles.ts` shape the feel of every car.
