# The open world around the city

Since 2026-12-24 the old city (the square of ±150 m) stands in a landscape of about 1.1 km across, with a river, three lakes, a
central park, seven new areas and a ring of wooded hills. Code: `src/features/world/openworld/`. Nothing in the old city moved.

World axes: x east, z south, metres. The old city is flat at height 0.

## Areas

| Id | Character |
|---|---|
| `central-park` | West: lake with a footbridge, groves and meadows, fountain square |
| `residential` | North-west: apartment houses on tree-lined streets |
| `mirror-lake` | North: the largest lake, walk around it |
| `waterfront` | East: both banks of the river, promenades |
| `business` | Beyond the river: towers |
| `shopping` | South: gallery quarter around a fountain square |
| `suburb` | South-west: low houses around the garden pond |

Names are translated in `src/i18n/messages/world.ts` (`areas`). Areas are not districts: they have no gameplay, buildings that can
be entered or progress. The map (`WorldMap`) lists them and travels to their `entry`.

## Where things are decided

| File | Content |
|---|---|
| `plan.ts` | Every number: roads, roundabouts, river, lakes, hills, bridges, squares. Change the layout here |
| `areas.ts` | Bounds, entries, `areaAt`, place of the name on the map |
| `terrain.ts` | Ground height, water, what surface lies at a point |
| `layout.ts` | Buildings, trees, benches, lamps, traffic lights, railings, seasonal spots, colliders; computed once |
| `roadGeometry.ts`, `terrainGeometry.ts`, `materials.ts` | Meshes and their materials |
| `sectors.ts`, `components/OpenWorld.tsx` | Streaming of buildings and props around the player |
| `decor.ts`, `decorBatch.ts`, `components/Decor.tsx` | Ready-made models: `OPEN_WORLD_DECOR.md` |
| `dealerships/` | Mercedes-Benz and BMW dealerships: `DEALERSHIPS.md` |
| `components/OpenPlan.tsx` | The same plan drawn as SVG for the map |

Drawing, collision, map and pedestrians all read the same plan, so a road cannot be in one and missing in another.

## Rules

- `surfaceKindAt` and `openGroundAt` answer what is at a point. Do not measure from meshes.
- `buildOpenWorld` is the collision world of the player and the cars; `buildCollisionWorld` is the old city only (walk map).
- Road over road: every surface has a vertex attribute `room` (distance to the surface that goes first); fragments below 0 are
  discarded. New strips must keep the winding (left edge first), or they are invisible from above.
- Slopes: cars take pitch and roll from the ground under their wheels. Colliders stand at the height of the ground.
- The edge: steep wooded hills, closed by `outside` inside the slope. The river leaves between them; its deep water is solid.
- Pedestrians use the walk map in the old city and `people/strollers.ts` outside it: the same people, never both at once.
- Weather, seasons, New Year and day/night are the systems of `CLIMATE.md`. Snow does not lie on water (`surface: "water"`).
- The model `city-streets.glb` still holds the old painted skyline (`Waterfront`); `CityKit.tsx` leaves it out, because the
  avenues now lead through it.

## Known limits

- The apartment houses and offices are still stacked from the repository's own building kit; decoration, shops, suburb houses,
  most trees, lamps and benches are ready-made models (`OPEN_WORLD_DECOR.md`).
- The 2D fallback page (no WebGL) shows only the old city. The normal map shows everything.
- Only the old city has buildings that can be entered.
- Traffic, working lights and signs are the job of `src/features/traffic/` (`docs/traffic/`). It reads the roads from `plan.ts`; the
  `Traffic_Light` props of `layout.ts` only keep their places and colliders.
