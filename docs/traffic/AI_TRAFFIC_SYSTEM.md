# AI traffic

Cars that drive through the city by themselves: real decisions in a simulation, drawn separately. Code: `src/features/traffic/`.

| Folder | Job |
|---|---|
| `network/` | Road graph and routes (ROAD_NETWORK_ARCHITECTURE.md) |
| `signals/` | Controllers and places of the lights (TRAFFIC_LIGHT_SYSTEM.md) |
| `simulation/` | Vehicles, drivers, junctions. No three.js, no React, no clock |
| `pedestrians/` | Rules for people (PEDESTRIAN_TRAFFIC_INTEGRATION.md) |
| `player/` | Red lights for the player's car |
| `runtime.ts` | The one running traffic: ties simulation, player, parked cars and solids together |
| `render/` | Cars, drivers, lights |
| `audio/`, `debug/`, `components/` | Sound, F8 view, React mounting and the driver's display |
| `config/` | Cars, light timing |
| `store.ts` | Density (saved in the browser) and what the display shows |

## A step

`TrafficSimulation.step()` runs 30 times a second whatever the frame rate, and drawing interpolates between two steps. Every
step: lights, index of who is where, one decision per driver, movement, vehicles that come and go. The same seed and input give
the same traffic (tested).

## A driver

Car following is the **Intelligent Driver Model** (Treiber, Hennecke, Helbing 2000): acceleration from the wanted speed, the gap
and the closing speed. Every reason to slow down (car in front, red light, people, parked car, junction, player) is expressed as
such a gap, and the most urgent one counts. Drivers differ: 1.5 to 2.2 m/s² pulling away, 2.2 to 2.8 m/s² braking, 1.1 to 1.6 s
distance, 86 to 100 % of the limit. The hardest braking is 8 m/s²; beyond 4.5 it is called an emergency stop.

**Road and car** (2026-12-26, `simulation/roadState.ts`): `simulation.setRoad({ grip, sight })` tells the drivers what the weather has made of the
streets. Accelerations follow the grip, speeds its root, time gaps grow; the thresholds for braking and for stopping at yellow shrink with it. In poor
sight they drive only as fast as they can stop in half of what they see. Each car has the profile of its model, so its engine and tyres set the most
it can do ([seasons](../vehicles/SEASONAL_DRIVING_PHYSICS.md), [limits](../vehicles/VEHICLE_SPEED_AND_ROAD_LIMITS.md)). AI cars follow their lanes: they do not skid.

The wanted speed comes from the lane at every metre, so cars slow down *before* bends. The rear axle follows the path behind the
front one, so long cars cut corners as real ones do.

**State** (`simulation/state.ts`) is a pure function of the facts: SPAWNING, DRIVING, APPROACHING_INTERSECTION,
APPROACHING_TRAFFIC_LIGHT, WAITING_AT_RED, WAITING_IN_QUEUE, PREPARING_TO_TURN, TURNING_LEFT, TURNING_RIGHT, DRIVING_STRAIGHT,
YIELDING_TO_PEDESTRIAN, FOLLOWING_VEHICLE, EMERGENCY_BRAKING, DESPAWNING. `hold` beside it says what a driver waits for.

**Parked cars** in a lane are driven around, taking turns where only one direction fits. `runtime.ts` measures the lanes again when
one of the player's cars moves away or stops somewhere else.

**Routes** are A* by driving time to a random road, renewed on the way.

## Coming and going

Cars live within 215 m of the player, more of them near than far. New ones appear only on a free stretch of road, away from
junctions, and either beyond 185 m or behind the camera (and at least 45 m away). Surplus and stuck cars go under the same
rule. After fast travel the new place is filled at once, nobody closer than 32 m.

## Cars

Light copies of five of the city's drivable cars, all CC BY 4.0: Cobalt, Damas, Onix, Equinox, Traverse
(`scripts/assets/build-traffic-cars.mjs`, `npm run asset:traffic-cars`, 884 kB). Each has a near body with cabin (about 10,000
triangles), see-through windows, and a far body (about 2,000). Cars with non-commercial licences (Malibu, Captiva, Tracker,
Monza) are not used, nor Tahoe (too wide for the lanes) and Gentra (textured body). Sources and authors: `/credits`.
**To add one**: put it into that script and into `config/trafficVehicles.ts` (weight, steering wheel, seat height).

Wheels roll by the distance driven and steer; brake lights, headlights and tail lights at night and turn signals follow the
simulation; the body leans under braking.

**Drivers** are the city's people in a seated pose with both hands on the wheel, in the 12 nearest cars that show their cabin.
Farther away the windows are dark and nobody is missed.

## The player

- On foot the player is something drivers brake for, everywhere.
- The player's car is seen like any other: followed, waited for, driven around after it has stood for 9 s.
- AI cars near the player are solid for body and car; they never touch the player's controls.
- **Red lights stop the player's car** (`player/redLight.ts`). A layer over the input can only take away the throttle and brake,
  and only in front of a red light; steering, reversing and everything else stay with the player. At yellow the car is let
  through if it could not stop any more. The brake comes earlier and softer on slippery roads, but on ice the car may still slide over the line. The display at the top shows the light, its seconds and why the car waits.
- A driver kept waiting by the player for 4.5 s uses the horn.

## Density

Light, Normal and Heavy in the location panel: 0.5, 1 and 1.5 times the number of the graphics profile.

| Profile | Light | Normal | Heavy |
|---|---|---|---|
| Low (phones) | 8 | 16 | 24 |
| Medium | 14 | 28 | 42 |
| High | 22 | 44 | 66 |

With "reduce motion", in the tour and in buildings the streets are empty or stand still.

## Sound

Made in the browser, no recordings: engine and tyres of the nearest 2 to 4 cars, a murmur for the rest, horn, and the tick of a
pedestrian light at green. The switch for the car's sound (M) turns it off as well.

## Limits

- One lane per direction everywhere, so nobody overtakes moving cars.
- The two dead ends of the Tech District and the learning loop (while the Onix is parked in its bend) have no traffic.
- Cars exist only around the player.
- AI cars cannot be pushed; a player who rams one is stopped by it.
