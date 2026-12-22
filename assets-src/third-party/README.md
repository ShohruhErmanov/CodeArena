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

## backend/ (the Backend District)

Seventeen low-poly models by [Kenney](https://kenney.nl) (buildings, satellite dish) and [Quaternius](https://quaternius.com)
(street furniture, roof equipment), downloaded from Poly Pizza on 2026-12-21. Every page states
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): public domain, commercial use allowed, no credit required. The
file's copyright string and the info panel still name both authors.

| File | Title and source | Author | Triangles | SHA-256 |
|---|---|---|---|---|
| `skyscraper-glass.glb` | [Skyscraper](https://poly.pizza/m/JTsKOSB23Y) | Kenney | 732 | `9e4587c640afbb45b3def91b3a9fd40c7b705391c9668e304f245886d1cb1cdd` |
| `skyscraper-ribbed.glb` | [Skyscraper](https://poly.pizza/m/XST1j6kYsL) | Kenney | 456 | `43bbf6529e19c16ecfdf7ea563c63a1a46311997c6da5508a40d0977f927750c` |
| `skyscraper-corner.glb` | [Skyscraper](https://poly.pizza/m/BwEXdOoUSO) | Kenney | 986 | `bc14d7ede562bd87c9d0a3c5a85c8a20eb54e8b63b084ae4a9f0b55c96e42efe` |
| `skyscraper-wide.glb` | [Skyscraper](https://poly.pizza/m/jIRx0AhYOR) | Kenney | 572 | `6137b8892acea9711f305d8c7f2adafb0eec5d51ec489fd8c3cb754fac28b080` |
| `tower-stacked.glb` | [Low Building](https://poly.pizza/m/dYEbYdPfJr) | Kenney | 268 | `163fc505646c0ff577147387314a2e43eba7c7833fbca62411fe6006cdd46de1` |
| `office-large.glb` | [Large Building](https://poly.pizza/m/sxXonOmtct) | Kenney | 1,388 | `ae5dec9ad99229c23943af2d5db4390dbdda63edf7e7135a6eabcfa4c1d845c6` |
| `tower-slim.glb` | [Low Building](https://poly.pizza/m/BscTSjaMQ0) | Kenney | 140 | `5cec85fa77f938391223bffa3039ba12147116ee8105ae56fa0371ff53790502` |
| `streetlight-double.glb` | [Streetlight](https://poly.pizza/m/Wp6Eh4r9VX) | Quaternius | 646 | `1b709d37b5c01617c1186ce7622277a3d18e2018c4820dc0e3a3e463d4cc5b25` |
| `tree.glb` | [Tree](https://poly.pizza/m/9nvGuZlbpE) | Quaternius | 1,810 | `67b06cf4a7f08ea8124e6971854c58a47ca25284d28aee60b4b4fd86a1d83c9b` |
| `bush.glb` | [Bush](https://poly.pizza/m/ooG6CkLyE8) | Quaternius | 360 | `917de9eee116cd439637abeca201ac0a823cb534c4618e15dcbca34d3a916782` |
| `bench.glb` | [Bench](https://poly.pizza/m/jLxjFxFRpw) | Quaternius | 376 | `9e923fef29388cca35f8eb473e95bc5ef32fea733682e9e54b6b944e3c055204` |
| `satellite-dish.glb` | [Satellite Dish](https://poly.pizza/m/IDRrztoAMB) | Kenney | 390 | `2554b1b1ccfd0537ecba4304e3b3a173305d0046f77111bb8e4612608fe1ee2a` |
| `roof-radar.glb` | [Roof Radar](https://poly.pizza/m/V7XQDxF8JC) | Quaternius | 972 | `3de2bc7a0848794e233ad646198d1367b6364fea816c2a59caa29fc51e956057` |
| `roof-antenna.glb` | [Roof Antenna](https://poly.pizza/m/Fbdg52kqJ6) | Quaternius | 492 | `26a099187aae0bcef5f189065ef7a57da559c53723a049a98053f24f75855cb0` |
| `air-conditioner.glb` | [Air Conditioner](https://poly.pizza/m/amFuyE3IF6) | Quaternius | 946 | `2f5f6b5f4c1a048ab10c7c023c3a1202b3ef00907931de9e16fdb7ade6b7aba8` |
| `metal-fence.glb` | [Metal Fence](https://poly.pizza/m/qWKhREFj7H) | Quaternius | 218 | `9b14012a4d2bd7e0702f4823e33907a672e417d2288e82b2dfdb5671039117ba` |
| `solar-panels.glb` | [Solar Panel Structure](https://poly.pizza/m/snXloZEimW) | Quaternius | 1,432 | `659197242b8345404558377a4a4555f1092adb7d0e952cdfeb1c8aa82ab854e1` |

Changes (`scripts/assets/build-backend-district.mjs`): each model flattened into world space, recentred on its base, its
materials sorted into three shared surfaces (walls with colours baked into vertex colours, glass, lit trim), the Kenney
buildings recoloured to the city's dark slate, flat normals. Shipped as one file,
`public/assets/3d/districts/backend-district.glb`, one node per model; the district places and merges the copies at run time
(`src/features/world/config/backendDistrict.ts`, `src/features/world/backend/`). The build uses `sharp`, which is already
installed with `@gltf-transform/functions`.

```bash
npm run asset:backend
npm run asset:optimize -- .cache/assets/backend-district.glb public/assets/3d/districts/backend-district.glb
```
