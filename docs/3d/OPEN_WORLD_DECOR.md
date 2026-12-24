# Decoration of the open world

Since 2026-12-24 the quarters around the old city are furnished with ready-made models: fountains, statues, playgrounds, courts,
pavilions, cafes, shops, houses, boats, landing stages, stops, signs, lamps, cars, trees and flowers. None is modelled here.

## From the download to the city

| Step | Where |
|---|---|
| Originals as downloaded, with `sources.json` (title, author, link, licence, SHA-256) | `assets-src/third-party/open-world/` |
| Which file becomes which piece, at what size, turned how, with how many triangles | `scripts/assets/lib/open-world-pieces.mjs` |
| Build: colours of materials and palettes go into the vertices, front to +Z, metres, simplified | `npm run asset:open-world` |
| Written by the build | `openworld/decorSizes.json` (layout and colliders), `src/three/loaders/openWorldCredits.json` (`/credits`) |
| Published file | `public/assets/3d/districts/open-world-decor.glb`, budget in `assetRegistry.ts` |
| Where everything stands, quarter by quarter | `openworld/decor.ts` |
| Ready-made houses and shops on the lots, trees, lamps and benches | `openworld/layout.ts` (`furnish`, `tree`, `READY_MADE`) |
| Drawing | `openworld/decorBatch.ts`, `components/Decor.tsx`, `components/Posters.tsx` |

Rebuild and publish (the optimiser never overwrites, so delete the old output first):

```bash
npm run asset:open-world
npm run asset:optimize -- .cache/assets/open-world-decor.glb public/assets/3d/districts/open-world-decor.glb
```

## Rules

- `put` refuses a piece that would stand on a carriageway, in the water, in another piece, or on an area's entry, and notes it in
  `decor.skipped`. A test fails when more than a fifth is left out: move the scene instead of raising the limit.
- Everything is one of two materials: things, and plants (wind, seasons, see-through before the player). Each is one draw call
  whatever the number of kinds. Only pieces whose drawing is a picture (`textured`, the two courts) have their own.
- The alpha of a vertex colour is the light at night (`glow` in the piece table). The halo around lamps is one set of points (`lampGlow`). No real lights are added.
- A piece is drawn up to a distance that depends on its size (`reachOf`); half of it on the Low tier.
- Plants use the `crowns` surface (`climateMaterial.ts`): green and pink crowns turn and thin out with the seasons; trunks and the bluish
  firs do not, so keep fir colours bluer than green leaves. Summer flowers are hidden in winter.
- Courts and car parks lie on level ground (`PADS` in `plan.ts`); the land around eases into their height.
- `READY_MADE` replaces the look of the kit's benches, lamps and traffic lights outside the old city, not their places or solids.
- CC BY models must stay on `/credits`; the info panel links there.
- To add a model: check its licence on its own page (CC0 or CC BY only), keep the original, add it to `sources.json`, the piece
  table and `decor.ts`.
