# GPS navigation and mini-map

Code: `src/features/navigation/`. A destination is chosen on the full map (`src/features/world/map/`), the way is found
on a network made from the city's own plan, and it is shown on both maps, as a line on the ground and as instructions.
It is all client-side and decorative to progression: it reads positions and changes no game data.

## From the city to a route

| Step | File | What it does |
|---|---|---|
| Roads | `graph/roads.ts` | Centre lines of the old city's streets and of `openworld/plan.ts`, roundabouts, the drives of the dealerships |
| Pavements | `graph/walks.ts` | Both pavements of every street, crossings, park paths, foot bridges, squares, short links over grass |
| Weaving | `graph/graph.ts` | Cuts lines where they meet **on one level**, joins ends, keeps what is connected both ways, lists the rest in `unconnected` |
| Obstacles | `graph/footing.ts`, `detour.ts` | The world's colliders and water: where one can stand, and ways bent around shelters and signs |
| Search | `route/search.ts` | A* with one-way edges, weights (never below 1) and closed roads |
| Start and end | `route/anchors.ts` | The nearest road for a car; on foot a small grid search from the player to the network |
| Instructions | `route/steps.ts` | Turns, roundabout exits (every road that leaves the circle counts), turning around |

`getNetwork()` builds both graphs once, in idle time. **A new road needs nothing here**: put it into the plan and it is in
the network; `graph.test.ts` fails if it is not connected or leads through water or a wall.

Traffic keeps to the right, so roundabouts and the plaza ring run anticlockwise. The Marketplace square interrupts the old
south avenue for cars. A car's route ends at the road; when the destination is more than 30 m from it, the rest is walked.

## While on the way

`navigator.ts` looks five times a second (`NavigationLayer.tsx`), never per frame:

- in a car the route is for cars, on foot for walkers; changing keeps the destination and plans anew;
- leaving the route or going back along it plans again, at most every 2.5 s; a respawn plans at once;
- each instruction is announced twice at most: ahead of time and at the turn;
- on arrival the route ends by itself.

`store.ts` holds what the interface shows. The metres already travelled change all the time and live in `live.ts`.

## Mini-map

`MiniMap.tsx` draws on one canvas about 30 times a second, and not at all when nothing moved. The plan is painted once into
a picture (`planImage.tsx`) from the same SVG as the full map. Two modes: turning with the player (they stand lower, to
see more ahead) and north up. In a car it shows more the faster one drives. It can be switched off in the full map's
settings; inside buildings it is hidden. Choices are kept in `localStorage` (`codearena.navigation`).

Places come from `LOCATIONS`, `AREA_LOCATIONS` and the areas (`pois.ts`); a new location appears by itself.

A learning campus chosen in the introduction (`docs/phase-3/ONBOARDING.md`) is a waypoint of the kind `education`: a cyan marker
with a graduation cap instead of the yellow one, on both maps, and a cyan light in the city.

Spoken directions use the browser's own voices, only those that work on the device, and are off by default. Many systems
have no Uzbek voice; the button then says so.

## Checks

`graph.test.ts`, `planner.test.ts` (car routes between all places stay on roads), `navigator.test.ts` (rerouting,
arrival, getting in and out, respawn), `drawMiniMap.test.ts`, `NavigationLayer.test.tsx` and `WorldMap.test.tsx`.

Frame rate on 2026-12-25 on the development computer (quality High, 1280×800, same place and camera, walking, three
alternating runs of 4 s): 36.9 fps without mini-map and route, 36.9 with both. Driving, at 1024×720: 60 (the screen's limit) either way.
