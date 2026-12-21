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

## people/ (the city's pedestrians)

Ten characters by [Quaternius](https://quaternius.com), downloaded from Poly Pizza on 2026-12-20. Each brings its own
skeleton and 24 clips; the men share one rig and the women another.

| File | Title and source | Licence on its page | Shipped as | SHA-256 |
|---|---|---|---|---|
| `business-man.glb` | [Business Man](https://poly.pizza/m/JFrLIKqvCH) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Man_Business` | `82b81257c1e94cd9ee48cb1dcbe5ff506e81c9ce67cd0c5af542d8712dca546e` |
| `casual-character.glb` | [Casual Character](https://poly.pizza/m/kZ3DmIoGip) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Man_Casual` | `fea7e71271203e7073f1a073fa1208de7402df276f87f80e149bf7589b5d46b4` |
| `hoodie-character.glb` | [Hoodie Character](https://poly.pizza/m/gKLBoRsyKe) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Man_Hoodie` | `0de1bcd789d409214cf82f66f61daeb53d2f7de6d914b23e7b3660bfb3dee61e` |
| `worker.glb` | [Worker](https://poly.pizza/m/Yg2bQZO6Hj) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Man_Worker` | `9c28614f465b7dc105f908c20c22fc045f4b07caf8c5ef0e9f8049eceb6dd38d` |
| `adventurer-man.glb` | [Adventurer](https://poly.pizza/m/5EGWBMpuXq) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Man_Backpacker` | `4a8639cd8eee9d8a150464edc25eb0536ced464790704a64e40c8620d99f66db` |
| `woman-casual.glb` | [Animated Woman](https://poly.pizza/m/qJ2gsTUBHL) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Woman_Casual` | `a2212729826b718e59e698211ed3951c22459b48733b1ee6a24fac0abf74dca8` |
| `woman-dress.glb` | [Animated Woman](https://poly.pizza/m/nIItLV9nxS) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Woman_Dress` | `a6522fe53d15de21130a957d1bf2b8a9a58d4e4e9a12af646645b667a9bb2d17` |
| `woman-suit.glb` | [Suit](https://poly.pizza/m/sOUciDsoVV) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | `Woman_Suit` | `12aece21fecd08fb079d2fa390faa40c705e26ea8f779b5005b8bf6cbe501837` |
| `adventurer-woman.glb` | [Adventurer](https://poly.pizza/m/ZwF0K7WBmu) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Woman_Backpacker` | `38e4e6429d8af5849bb23e9585266f8c17dfe3e987bda89dec58f606aaedcf31` |
| `punk-woman.glb` | [Punk](https://poly.pizza/m/djXoqejw6w) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `Woman_Street` | `77cbb6838bf207fc948848ddb389ea43d4bb30c52ec62c5a2fc84bbf35c88c52` |

Both licences allow commercial use. CC0 asks for nothing; "Suit" needs a visible credit, so the info panel names the author
of all ten (`world.peopleCredit`). Keep it as long as the model ships.

Changes (`scripts/assets/build-people.mjs`): parts merged into one mesh per character, simplified to 2,600 triangles near by
and 420 from afar, finger joints merged into the wrist, materials turned into vertex colours that can be recoloured per
person, four clips kept (Walk, Idle, Wave, and Interact as Talk). Shipped as `public/assets/3d/characters/city-people.glb`.

```bash
npm run asset:people
npm run asset:optimize -- .cache/assets/city-people.glb public/assets/3d/characters/city-people.glb --float-positions
```
