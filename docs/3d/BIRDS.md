# Birds

Birds live in the whole world: the old city and everything around it. All code is in `src/features/world/birds/`, mounted by `Birds.tsx`
while the city is explored (not with `prefers-reduced-motion`). Birds are decoration: they grant and record nothing, and are not shared between players.

| Kind | Model | Behaviour |
|---|---|---|
| Storks | `cityBird` | Fly high over the whole world, never land (`flight.ts`, `safeHeight.ts`). Half of their targets lie around the player |
| Pigeons, crows, gulls | `perchingBirds` | Fly, land, walk, peck, preen, sleep, flee (`perching.ts`) |

Counts per quality tier (`config/quality.ts`): `birdCount` 8 / 14 / 20 storks, `perchingBirdCount` 34 / 60 / 90 others.

## Where they land (`landings.ts`)

- **Trees:** `perches.json` holds points on the real wood and crowns of each tree model, each with the directions in which a bird gets away without
  touching the model. It is generated: run `npm run asset:perches` after changing a tree. Crowns are used only while they have leaves.
- **Roofs and railings:** parapets of flat roofs, handrails of bridges.
- **Ground and water:** lawns, park paths, the plaza, lake shores; lakes and the river. Not on roads or the dealers' plots.

A place counts only if at least one way out is free (`exitsOf` in `route.ts`), and only one bird sits there.

## How they fly (`route.ts`)

A flight is planned once, before it starts: straight out of the perch, a winding course, straight in. The planner looks at the collision world, tree
crowns and terrain, and keeps birds above or beside all of it. In flight a bird only follows its route: speed, braking, banking, beating and gliding.

## What they react to

- **People:** each bird has its own distance and delay; running scares more than standing. Alarm spreads to some of its neighbours. Tree birds
  go to other trees. They remember where they were and may return once the player is more than 22 m away. Moving cars and pedestrians scare them too.
- **Hour and weather** (`conditions.ts`): at night most sleep in trees and on roofs; rain drives them under the leaves; in strong wind they fly lower
  and less and leave the tree tops; in winter nobody sits on bare crowns. The number of pigeons, crows and gulls never changes. Some storks leave out of sight.

## Cost

- Six instanced draw calls for the three species at most; animation runs in the vertex shader (`perchingBatch.ts`). Nothing touches React per frame.
- Birds farther than 55, 110 and 260 m are simulated in larger steps, and not drawn beyond 100 / 160 / 220 m by tier.
- Only one bird per frame may look for a new place, because that is the expensive part.
- About 62 % of the birds are kept within 170 m of the player; birds move there only from out of sight, or at once after a jump across the map.

## Checks

`perching.test.ts`, `flight.test.ts`, `safeHeight.test.ts`, `tests/assets/perching-birds.test.ts`, `tests/assets/city-bird.test.ts`.
With `?debug` in the URL the flock is readable as `window.__codearenaBirds`.

Credits: `assets-src/third-party/README.md`. The CC BY credits in the info panel and on `/credits` must stay.
