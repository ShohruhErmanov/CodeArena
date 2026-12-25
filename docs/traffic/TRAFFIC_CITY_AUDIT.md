# Traffic: audit of the city

What the city had before the traffic was built (2026-12-25), read from its own data, and what follows from it. Nothing of
the existing roads, buildings or parked cars was moved.

## Where roads are defined

| Source | What it holds |
|---|---|
| `src/features/world/config/city-streets.layout.json`, `streets.ts` | Old city (±150 m): plaza ring, four avenues, side streets |
| `src/features/world/openworld/plan.ts` | Open world: roads, roundabouts, river, areas |
| `openworld/terrain.ts`, `roadGeometry.ts` | Heights, half widths, what is drawn |
| `openworld/layout.ts` | Zebra crossings, lamps, the first (unlit) traffic lights, colliders |

There was no road graph: roads were middle lines with widths, junctions were places where the lines cross. World axes: x
east, z south, metres. Traffic drives on the **right**.

## Roads

| Road | Half carriageway | Half with pavements | Lanes | Limit |
|---|---|---|---|---|
| Plaza ring | 25.4 to 30.4 m from the middle | 33 | 1, one way (anticlockwise) | 40 km/h |
| Avenues, inside ±150 m | 4 | 8 | 1 each way | 40 |
| Avenues, outside (grow between 150 and 166 m) | 5.5 | 9 | 1 each way | 60 |
| Inner ring (±190 m, 1,441 m) and outer ring (3,351 m) | 5.5 | 9 | 1 each way | 60 |
| Streets of the open world (11, 70 to 860 m long) | 3.6 | 5.8 | 1 each way | 40 |
| Side streets of the old city | 2.4 | 3.4 | **1, one way** | 20 |
| Four roundabouts (0, ±190), (±190, 0) | island 9, road 19 | 23 | painted 2, traffic uses the outer one | bend speed |

Together 16.7 km of lanes between junctions.

## Junctions

45 places where a driver has to decide or turn. "Turns" counts left / straight / right movements.

| Junction | x, z | Shape | Arms | Turns | Control | Crossings | Light posts |
|---|---|---|---|---|---|---|---|
| learning+north-avenue | 0, -41 | side-street | 3 | 0 / 2 / 1 | right of way | 1 | 0 |
| learning+west-avenue | -56, 0 | three-way | 3 | 1 / 2 / 1 | right of way | 1 | 0 |
| company+competition+south-avenue-inner | 0, 75 | three-way | 3 | 2 / 1 / 0 | right of way | 2 | 0 |
| competition+west-avenue | -43, 0 | side-street | 3 | 0 / 2 / 1 | right of way | 1 | 0 |
| company+east-avenue | 72, 0 | three-way | 3 | 1 / 2 / 1 | right of way | 1 | 0 |
| inner-ring+maple-street | -190, -140 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| inner-ring+school-street | -120, -190 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| gallery-street+inner-ring | 120, 190 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| inner-ring+theatre-street | -120, 190 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| north-avenue+outer-ring | 0, -430 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| outer-ring+south-avenue | 0, 430 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| outer-ring+west-avenue | -430, 0 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| east-avenue+outer-ring | 480, 0 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| maple-street+outer-ring | -430, -140 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| linden-street+outer-ring | -430, -290 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| garden-street+outer-ring | -310, -430 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| outer-ring+school-street | -120, -430 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| market-street+outer-ring | -430, 310 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| gallery-street+outer-ring | 120, 430 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| outer-ring+theatre-street | -120, 430 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| cottage-street+outer-ring | -318, 430 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| exchange-street+outer-ring@north | 410, -422 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| exchange-street+outer-ring | 410, 422 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| bank-street+outer-ring | 480, -215 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| harbour-street+outer-ring | 480, 215 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| linden-street+north-avenue | 0, -290 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| market-street+south-avenue | 0, 310 | four-way | 4 | 4 / 4 / 4 | lights | 4 | 16 |
| garden-street+west-avenue | -310, 0 | three-way | 3 | 2 / 2 / 2 | lights | 3 | 12 |
| east-avenue+exchange-street | 410, 0 | four-way | 4 | 4 / 4 / 4 | lights | 4 | 16 |
| garden-street+maple-street | -310, -140 | four-way | 4 | 4 / 4 / 4 | right of way | 4 | 0 |
| garden-street+linden-street | -310, -290 | four-way | 4 | 4 / 4 / 4 | right of way | 4 | 0 |
| linden-street+school-street | -120, -290 | four-way | 4 | 4 / 4 / 4 | right of way | 4 | 0 |
| gallery-street+market-street | 120, 310 | three-way | 3 | 2 / 2 / 2 | right of way | 3 | 0 |
| market-street+theatre-street | -120, 310 | four-way | 4 | 4 / 4 / 4 | right of way | 4 | 0 |
| cottage-street+market-street | -318, 310 | three-way | 3 | 2 / 2 / 2 | right of way | 3 | 0 |
| bank-street+exchange-street | 410, -215 | three-way | 3 | 2 / 2 / 2 | right of way | 3 | 0 |
| exchange-street+harbour-street | 410, 215 | three-way | 3 | 2 / 2 / 2 | right of way | 3 | 0 |
| learning-bend | -56, -41 | bend | 2 | 0 / 1 / 0 | right of way | 0 | 0 |
| competition-bend | -43, 75 | bend | 2 | 0 / 1 / 0 | right of way | 0 | 0 |
| company-bend | 72, 71 | bend | 2 | 0 / 1 / 0 | right of way | 0 | 0 |
| plaza-ring | 0, 0 | ring | 4 | 0 / 0 / 8 | lights | 12 | 16 |
| roundabout-north | 0, -190 | roundabout | 4 | 0 / 0 / 8 | right of way | 4 | 0 |
| roundabout-south | 0, 190 | roundabout | 3 | 0 / 0 / 6 | right of way | 3 | 0 |
| roundabout-west | -190, 0 | roundabout | 4 | 0 / 0 / 8 | right of way | 4 | 0 |
| roundabout-east | 190, 0 | roundabout | 4 | 0 / 0 / 8 | right of way | 4 | 0 |

The ring, the roundabouts and the bends have no left or straight movement: everybody turns right into them and right out.

## What was missing or does not suit traffic

| Finding | What was done |
|---|---|
| `tech-north` and `tech-east` end after 26 m at walkways | **Left out**: no room to turn round. Not altered |
| `competition-front`, a 31 m dead end | Left out |
| South avenue between z 78 and 164: the Marketplace stands across it | Left out; the piece from the plaza to z 75 is used, and the south roundabout has three arms |
| Side streets are 4.8 m wide, with cars parked in them | One-way loops (learning, competition, company) with one-way and no-entry signs |
| The player's cars are parked in lanes: Tahoe, Damas, Monza, Cobalt | Traffic drives around them, taking turns where only one car fits |
| **The Onix is parked in the bend of the learning street** and leaves less than a car's width | The learning loop is closed to traffic while it stands there, and opens by itself when a player drives it away. Moving it is the owner's decision |
| The traffic lights were models that never changed | Replaced by working ones on the same spots; the old colliders stay |
| No light for people anywhere | 156 pedestrian posts added on free pavement |
| Pedestrians crossed whenever they liked | See PEDESTRIAN_TRAFFIC_INTEGRATION.md |

## Systems it had to fit in with

- **Player's cars** (`src/features/vehicles`): own physics, loop at frame priority -1, cylinder colliders. Not changed, except
  one call that lets the red-light layer see the input.
- **People** (`src/features/world/people`): a crowd in the old city and strollers in the open world, both on a map of walkable
  cells. Zebras were ordinary walkable ground.
- **Collision** (`config/worldLayout.ts`): static solids plus some marked `moves`. Traffic borrows a small pool of those.
- **Rendering**: three.js BatchedMesh for repeated things, no post-processing, three graphics profiles in `config/quality.ts`.
- **Drawing distance**: fog begins near 105 m by day and closes near 442 m.
- **Bottleneck**: the scene itself (about 0.6 to 1.2 million triangles). The traffic was designed to add few draw calls.
