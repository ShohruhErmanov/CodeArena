# Pedestrians: contact and danger

Two systems move the people of the streets: `crowd.ts` (old city, walk map) and `strollers.ts` (open world, lanes). Both
use the same small, pure modules in `src/features/world/people/`. There is no physics engine; bodies are circles, cars are
boxes, walls are the colliders of the world.

| Module | Job |
|---|---|
| `nearGrid.ts` | Neighbours by 4 m squares; nobody is compared with the whole city |
| `ground.ts` | What each world says about road, pavement and solids |
| `cars.ts` | `CarBody`, `CarField` (cars by the squares they will cross in 3 s), `threatOf` (time to arrival, bend, braking) |
| `danger.ts` | `mindCars` (step aside, run, calm down) and `goAroundCars` (corners of a standing car) |
| `contact.ts` | `resolveContacts`: person and person, player, car, wall; the last word of every step |
| `reactions.ts` | `Alert` of a person: pushes, `Stumble`, `Fall`, `Tumble`, getting up |
| `streetCars.ts` | Turns drivable cars and AI traffic into `CarBody` |

## Order of a step
Plan the way, `mindCars` (or `avoid` and `goAroundCars`), `move`, `resolveContacts`, `animate`.

## Who meets whom
| | Person | Player | Car | Wall |
|---|---|---|---|---|
| Person | both give way, standing people less; friends never stumble | person moves, player loses speed | person moves, car loses 7–18 % of its speed | person stays outside |

People in a doorway meet neither cars nor walls. While the player drives, their own body is switched off: people meet the car.
A person between a car or the player and a wall blocks them.

## Numbers
Closing speed decides (`CONTACT`): below 1.1 m/s a touch, above it a stumble. A car nudges from 0.7 m/s and knocks people
over from 3 m/s. A push is at most 7 m/s, along the ground, and the same body cannot be hit again for 1 to 2.5 s.
Looks for cars happen every 0.1, 0.25 or 0.6 s by distance to the player. AI traffic is `careful`: only an emergency
frightens people, and its drivers brake for anybody who runs, lies or walks on the road.

## Clips
`Run`, `Stumble`, `Fall` and `Tumble` come from the same CC0 originals by Quaternius (`scripts/assets/build-people.mjs`).
They are baked only with `moves: true`, so offices, showrooms and drivers are unchanged. Getting up is `Fall` in reverse.

Tests: `contact.test.ts`, `strollers.test.ts`, `crowd.test.ts`, `traffic/pedestrians/roadRules.test.ts`, `tests/assets/city-people.test.ts`.
