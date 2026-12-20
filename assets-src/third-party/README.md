# Third-party models

Everything else in the world is made by this repository's scripts. The files here are the approved exceptions, kept
exactly as downloaded.

## flying-stork.glb

| | |
|---|---|
| Title | Flying Stork (from the "3 Dreams of Black: Creatures" bundle) |
| Author | Google Data Arts Team |
| Source | https://poly.pizza/m/iO3aMS7KK8, downloaded 2026-12-20 |
| Original project | https://github.com/dataarts/3-dreams-of-black (its README says Apache License 2.0) |
| Licence | [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/), as stated on the Poly Pizza page; commercial use allowed |
| SHA-256 | `27a4c1c7deae6057a24d564b3d8b49f7f0b925038fb5b8f198fd3b61e4c14f9a` |
| Content | 542 triangles, one material, vertex colours, no textures, one 13-frame wing beat (morph targets) |
| Changes | Scaled to metres, centred on the body, renamed, compressed (`scripts/assets/build-bird.mjs`, then `asset:optimize`) |
| Shipped as | `public/assets/3d/environment/city-bird.glb` |

The licence requires a visible credit: it is in the world's info panel (`world.birds*` in `src/i18n/messages/world.ts`).
Keep it as long as the model ships.

Rebuild (the optimiser never overwrites, so delete the old output first):

```bash
npm run asset:bird
npm run asset:optimize -- .cache/assets/city-bird.glb public/assets/3d/environment/city-bird.glb
```
