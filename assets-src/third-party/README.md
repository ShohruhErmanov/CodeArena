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

## birds/ (crow, pigeon, gull)

Six models from Poly Pizza, all CC BY 3.0, by Poly by Google and madtrollstudio: each species standing and flying. Titles, authors,
pages, licences and SHA-256 sums are in `birds/sources.json`. Changes: scaled to metres, turned, one material with vertex colours
(`scripts/assets/build-perching-birds.mjs`, which also writes `src/three/loaders/birdCredits.json` for `/credits`).
Shipped as `public/assets/3d/environment/perching-birds.glb`:

```
npm run asset:perching-birds
npm run asset:optimize -- .cache/assets/perching-birds.glb public/assets/3d/environment/perching-birds.glb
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

The developer campus on the ground of the district (2026-12-22): twenty-seven more models from Poly Pizza, every page checked
for [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) on the day of the download.

| File | Title and source | Author | Triangles | SHA-256 |
|---|---|---|---|---|
| `orbit-sculpture.glb` | [Planet](https://poly.pizza/m/hKZtOOMadH) | Quaternius | 2,586 | `83b6fd9000a8b210bb6f9e62b3e8a401958e01d2d4f153d79f5080754c76db6c` |
| `helix-sculpture.glb` | [Plant](https://poly.pizza/m/RptHDDjUGW) | Quaternius | 196 | `d8d3e6594fe97cbe1f78cb3017539d18c00c885da210dee896ec33e387fc097c` |
| `spiral-sculpture.glb` | [Tree Spiral](https://poly.pizza/m/poFJzEWCk8) | Quaternius | 748 | `16b571e404dff48380d8289a92596d41a5b49e75fae9e0151d1a3fc1fc0a4e86` |
| `fountain.glb` | [Fountain](https://poly.pizza/m/WHc7dwttlk) | Isa Lousberg | 1,646 | `0a8f2884303228dc19764684dfaba94e7de4c305916466d5f33688647122526c` |
| `light-totem.glb` | [Light Square](https://poly.pizza/m/PSoamNnBPO) | Quaternius | 148 | `da9bda0c916a047f462e0c2017d6e71ac1ff101e5ed22c600fa07b849093834b` |
| `info-board.glb` | [Ad Board](https://poly.pizza/m/8G0qJ84VDS) | Uykucukoala | 400 | `5cf95b769fe2ba1948bd5831a6b7921410725f2a88ba32b4be6387ae974ee65c` |
| `signpost.glb` | [Sign](https://poly.pizza/m/lGC5MHYT85) | Quaternius | 228 | `7767ceccefc82301306f8b595b82143201c4be5ace8dc6ea1bea4f5a3fea88f7` |
| `pedestal.glb` | [Pedestal](https://poly.pizza/m/wUeoDKnFBF) | Quaternius | 1,182 | `502b3644c09ecd77568aec90889bb7e801843e17d1fb45afe9de2a4abac4567b` |
| `laptop.glb` | [Laptop](https://poly.pizza/m/GnbwSUiVty) | Kenney | 136 | `387328b3c6530213770fb579545fa8cc27cc4ee6cf710f3f01bb28873da99b5e` |
| `round-table.glb` | [Round Table](https://poly.pizza/m/BPgHpBVxac) | Kay Lousberg | 312 | `c194b5e72e5abaa4769be21ed87ed6c21e18f63b70d753058478384a159090cb` |
| `long-table.glb` | [Table](https://poly.pizza/m/41R2HTYj1O) | Kenney | 240 | `3adce498a9ec1774ba9f606980148291fb1112fe3f6ef42adbcea9a009432189` |
| `picnic-table.glb` | [Table Cross](https://poly.pizza/m/wKoIHI7aZE) | Kenney | 356 | `6f669b4d7236f88a2e6c5d62adfc0e00a594f762ef942d0f9f803f098ff02bd3` |
| `cafe-chair.glb` | [Chair](https://poly.pizza/m/kLViSk9EhX) | Quaternius | 736 | `2543ed8f64d54737e6344dd4cc1042f42f0dd581499f8aeb90147bf9bd698f12` |
| `lounge-chair.glb` | [Lounge Chair](https://poly.pizza/m/RY93lbAIFg) | Kenney | 256 | `20380f25e5b8890dff7ab2b5310882b1caba472603a3527803aa2896a3567380` |
| `lounge-sofa.glb` | [Lounge Design Sofa](https://poly.pizza/m/xYNuGPF9wK) | Kenney | 232 | `5fd843acd15c4a1ef449040ab3a7907ebb9d72cf465b6677b6de9006395beecb` |
| `corner-sofa.glb` | [Lounge Design Sofa Corn](https://poly.pizza/m/628b6bvYF8) | Kenney | 342 | `e37973c8d9ae45b67eb9cf91f6b8288e274fa7aba0c07b13cb1aa21baed7b2f6` |
| `cup.glb` | [Cup](https://poly.pizza/m/aSF8ANEIsX) | Kenney | 80 | `28594dce6e5ff4b5ae34dd201645c2fea6d63b4b8f9c42984c45d21b89e948c2` |
| `hedge.glb` | [Hedge Straight Long](https://poly.pizza/m/So5EAOMoNy) | Isa Lousberg | 372 | `350c39ed9a383ac759bcdd77b6dd3dcdeb91b0b6a6656023a05c43cd6de046f8` |
| `large-pot.glb` | [Large Pot](https://poly.pizza/m/svKwC59PIO) | Isa Lousberg | 288 | `ff4fc49e5c48ded583053fb8f848f62e6c99ced92a69fcee103256dcf7a03202` |
| `snake-plant.glb` | [Houseplant](https://poly.pizza/m/VtJh4Irl4w) | Quaternius | 316 | `2fae615bc57539dddc8494e482b3e13f9efe30392ff099a52b241e580e133006` |
| `leaf-plant.glb` | [Houseplant](https://poly.pizza/m/bfLOqIV5uP) | Quaternius | 449 | `0de1daa8be12b908fb8d1bf6bd9261e2a50061783e2ebe204bfb434768ca7c53` |
| `flowers.glb` | [Flowers](https://poly.pizza/m/RP8p3h7JHJ) | CreativeTrio | 496 | `ce8aa5de34d238bf3135882aca67cd079c59969ae923e285fce3c4735589e6ea` |
| `bin.glb` | [Trashcan](https://poly.pizza/m/2UXIdGYkg9) | Isa Lousberg | 504 | `3d29f5350aff4ac32db1f18ca7b47cb4db44a3f3bb7c5cc036648b1a2082dbe0` |
| `gate-column.glb` | [Column](https://poly.pizza/m/6y1EFzpRI9) | Quaternius | 440 | `c5c0692f7622f152efa2d565ddb8a85d7002e0ee7948c1fca5410a287f0e4fe0` |
| `gate-truss.glb` | [Metal Support](https://poly.pizza/m/ZyUjmgnTyw) | Quaternius | 540 | `083a06dfcbaf200f2658fdf1ba319e9daf96b78c1015ffcd6399dfc8e4b9b04b` |
| `gate-panel.glb` | [Border High](https://poly.pizza/m/Y9cHZDVPvh) | Kenney | 20 | `3db7a2964c3792ed2a3062efe7da684793a1946a140844c903b56d1032c51995` |
| `gate-light.glb` | [Column Thin](https://poly.pizza/m/mLfz7vks6c) | Kenney | 44 | `94f24d3ba6657214f2aa371530812c3799df7fdd4045326b0a68908c11bea3a7` |

The four `gate-` models are the parts of the entrance arch (2026-12-22, `ARCH` in the build script, `backendGate.ts`).
The others are recoloured by the tables in `CAMPUS` in the build script and placed by `src/features/world/config/backendCampus.ts`.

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

## offices/ (the two walkable Backend offices)

Added 2026-12-22, all CC0 1.0. Built by `scripts/assets/build-offices.mjs` into `public/assets/3d/interiors/node-office.glb` and
`express-studio.glb`; placed by `src/features/interiors/plans/`. Scaled, turned, recoloured, simplified; textures 512 px WebP.
The laptop, cup, long table, round table, plants and bin come from `backend/` above. Server racks, glass walls, counters and
screens have no downloaded model: they are plain geometry in the code.

| File | Source (Poly Pizza) | Author | SHA-256 |
|---|---|---|---|
| `models/books-lean.glb` | [Books](https://poly.pizza/m/dxt7dETAy9) | CreativeTrio | `beb13bec381d4a95cbcd8f174791c767f53c5d768117505c13fcee472890b4bf` |
| `models/books-row.glb` | [Books](https://poly.pizza/m/M2cJ5sVUgJ) | Kenney | `8f634cc101d94538e36f57fb6c29aabbe6d35e70b157eb51db806cbca16d2326` |
| `models/coffee-machine.glb` | [Kitchen Coffee Machine](https://poly.pizza/m/jBUiOz36vs) | Kenney | `f60200ffaca35f5d29b7ce4ddc67a79445e4736949cccfb2f30fe6c80afeffbe` |
| `models/corkboard.glb` | [Wall Corkboard](https://poly.pizza/m/U8yQZ9l0HZ) | CreativeTrio | `251ef29e18dfaff8d5aca202ae21bb8ddd6d4d6cd601cc2aa09d394cf41aca05` |
| `models/couch.glb` | [Couch Medium](https://poly.pizza/m/mWgQ94zhDZ) | Quaternius | `7003e8c52669c171090231f8589aa23090d53eb9a4bb8d4b3adecef93561c30d` |
| `models/couch-corner.glb` | [Couch](https://poly.pizza/m/ZAezzWDcmU) | CreativeTrio | `2c769f56f3f3f8d91b05f955caf1b700135cbe43cc7a5dcab2dde600997905e5` |
| `models/desk-chair.glb` | [Desk Chair](https://poly.pizza/m/CKSz6PB1vO) | Kenney | `5973bad42af36b2c312521066c3269e21cc5c100839c7fdd98838770d319fb53` |
| `models/fridge.glb` | [Refrigirator](https://poly.pizza/m/G2vcjG4nvK) | CreativeTrio | `d9babe01bc0873bdbbd9bb74a60274860bb1708efbc272a90497b9fab4b5362b` |
| `models/keyboard.glb` | [Computer Keyboard](https://poly.pizza/m/vsqTUPFSw6) | Kenney | `9f7dac7d106c90471cf8530286ca4e355cce7015504561609958f2c63b02d818` |
| `models/monitor.glb` | [Monitor](https://poly.pizza/m/PvSjEbz11k) | CreativeTrio | `52e01381d65cbcab7d8c8551f594d6fe1a46f6737a6174c7714bda7700c7c729` |
| `models/mouse.glb` | [Computer Mouse](https://poly.pizza/m/V2Ebx3pvo4) | CreativeTrio | `75ed200f645b00c86ab4580aecf9d8c72af924e306c4c987bb8426e6d043b8ed` |
| `models/office-chair.glb` | [Office Chair](https://poly.pizza/m/UfKvrZBK6C) | Quaternius | `0f1a9180dbe0dc4116fa17b9b03e6002f75110e2a0f4ed0ff20a40b384240a76` |
| `models/pendant.glb` | [Light Ceiling Single](https://poly.pizza/m/JT44JUXU2d) | Quaternius | `4e307b591d68d8aff049f07b59e5aa75b81e8da211fd48b752bf847918eded1b` |
| `models/printer.glb` | [Printer](https://poly.pizza/m/77K2TCL5Lz) | CreativeTrio | `57339092a6c88504ef4e2874700206419ba552606d0f7cfc39ee55178fad37c5` |
| `models/shelf-zigzag.glb` | [Bookshelf](https://poly.pizza/m/30Iealxb0p) | CreativeTrio | `9057e36b4b6ff5a78f3b1b46787413adbde073195e4307264b60acca6fd18c90` |
| `models/speaker.glb` | [Speaker Small](https://poly.pizza/m/YaVrUj51TV) | Kenney | `20a8c305cd9d47e5500169df8c32bacb375e49ff3bbe7b69fe4455feb679ecf5` |
| `models/work-table.glb` | [Table](https://poly.pizza/m/KndwzSWSHR) | CreativeTrio | `d3b254887884b9487897d34c3ede50a668a676c553082c818537593780a20d3c` |

From [Poly Haven](https://polyhaven.com/license) (CC0, 1k glTF and JPG, MD5 checked against its API at download):

| Folder or file | Source |
|---|---|
| `polyhaven/CoffeeCart_01/` | https://polyhaven.com/a/CoffeeCart_01 |
| `polyhaven/coffee_table_round_01/` | https://polyhaven.com/a/coffee_table_round_01 |
| `polyhaven/hanging_industrial_lamp/` | https://polyhaven.com/a/hanging_industrial_lamp |
| `polyhaven/hanging_picture_frame_01/` | https://polyhaven.com/a/hanging_picture_frame_01 |
| `polyhaven/metal_office_desk/` | https://polyhaven.com/a/metal_office_desk |
| `polyhaven/mid_century_lounge_chair/` | https://polyhaven.com/a/mid_century_lounge_chair |
| `polyhaven/modern_arm_chair_01/` | https://polyhaven.com/a/modern_arm_chair_01 |
| `polyhaven/modern_ceiling_lamp_01/` | https://polyhaven.com/a/modern_ceiling_lamp_01 |
| `polyhaven/modern_coffee_table_01/` | https://polyhaven.com/a/modern_coffee_table_01 |
| `polyhaven/modern_wooden_cabinet/` | https://polyhaven.com/a/modern_wooden_cabinet |
| `polyhaven/potted_plant_02/` | https://polyhaven.com/a/potted_plant_02 |
| `polyhaven/potted_plant_04/` | https://polyhaven.com/a/potted_plant_04 |
| `polyhaven/sofa_02/` | https://polyhaven.com/a/sofa_02 |
| `polyhaven/steel_frame_shelves_03/` | https://polyhaven.com/a/steel_frame_shelves_03 |
| `polyhaven/wall_clock/` | https://polyhaven.com/a/wall_clock |
| `polyhaven/wooden_display_shelves_01/` | https://polyhaven.com/a/wooden_display_shelves_01 |
| `textures/dark_brick_wall_*.jpg` | https://polyhaven.com/a/dark_brick_wall |
| `textures/herringbone_parquet_*.jpg` | https://polyhaven.com/a/herringbone_parquet |
| `textures/oak_veneer_01_*.jpg` | https://polyhaven.com/a/oak_veneer_01 |
| `textures/painted_plaster_wall_*.jpg` | https://polyhaven.com/a/painted_plaster_wall |
| `textures/poly_wool_herringbone_*.jpg` | https://polyhaven.com/a/poly_wool_herringbone |
| `textures/rubber_tiles_*.jpg` | https://polyhaven.com/a/rubber_tiles |

```bash
npm run asset:offices
npm run asset:optimize -- .cache/assets/node-office.glb public/assets/3d/interiors/node-office.glb
npm run asset:optimize -- .cache/assets/express-studio.glb public/assets/3d/interiors/express-studio.glb
```

## seasons/ (trees, flowers and New Year decorations) and winter clothes

Downloaded 2026-12-23. The licence was read on each model's own page; both allow commercial use, CC BY 3.0 with credit and a note of
changes (the credit is in the city's info panel, `SeasonsCredit` in `src/components/layout/WorldInfoPanel.tsx`: keep it).

| File | Source (Poly Pizza) | Author | Licence | SHA-256 |
|---|---|---|---|---|
| `seasons/christmas-tree.glb` | [Christmas Tree](https://poly.pizza/m/bmiq-VrAaCF) | Vice Cooper | CC BY 3.0 | `982bd108c53ed066ad9a8188084dc1c8150df897cab4539d16a6dfb846ef959b` |
| `seasons/holiday-lights.glb` | [Holiday lights](https://poly.pizza/m/2LU0ahKH437) | Poly by Google | CC BY 3.0 | `e69c25b5686465e67b6db6ecc42a13c836087b7596cf31ab18678109729f6351` |
| `seasons/cherry-tree.glb` | [Cherry tree](https://poly.pizza/m/1FSDzk-LRdA) | Poly by Google | CC BY 3.0 | `d2caa82896be2da29bbd995335e5beca6a17ed1f015adb897141be05570d80be` |
| `seasons/snowman.glb` | [Snowman](https://poly.pizza/m/cKYkfU3kdWC) | Carlos Sanchez Witt | CC BY 3.0 | `74ba4eae375ea10c1ddbfd25905d342359e4ea1a888627b15d074117fe19b869` |
| `seasons/present.glb` | [Present](https://poly.pizza/m/LVg3ynJDxa) | CreativeTrio | CC0 1.0 | `8fa0fa6c4c8b019e328d71a2d9683ed2f73f586764680651489125c5fdb6e36e` |
| `seasons/snowflake.glb` | [Snowflake](https://poly.pizza/m/VHDU6OgUHN) | Quaternius | CC0 1.0 | `93931cd4d4f94caf0c1b900961724cffd4741e607cd20da5923452155b61f5bf` |
| `seasons/birch.glb` | [Birch](https://poly.pizza/m/k6cozoNfLH) | Quaternius | CC0 1.0 | `d96160192eca609b88890040e9e98e0d196a06e30189747f391ed639fff641c8` |
| `seasons/birch-bare.glb` | [Birch Dead](https://poly.pizza/m/RieYOsjDj8) | Quaternius | CC0 1.0 | `c7579e51c2ae8f225195a2ab096b0fe1a4ccd4fd0d41e096ef0bba6d8b2dc1d0` |
| `seasons/birch-snow.glb` | [Birch with Snow](https://poly.pizza/m/R4NgnzZHcK) | Quaternius | CC0 1.0 | `47e8529b6a2f431be63d7633abee13274df341e5920bbdebd9c7cba9afb67d3d` |
| `seasons/bush-snow.glb` | [Bush Snow](https://poly.pizza/m/H4IEAwYl1z) | Quaternius | CC0 1.0 | `9c55ccbc56c5afb181b866749f232f730c316703c3ec7b5ede3c1845298dbbbb` |
| `seasons/flower.glb` | [Flower Single](https://poly.pizza/m/rHBoS64rRL) | Quaternius | CC0 1.0 | `d7f6d9bb536b99ffa8ebe0854804f77c3623f0d244b5356c8074184212b26239` |
| `people/beach-character.glb` | [Beach Character](https://poly.pizza/m/DojKLcO34E) | Quaternius | CC0 1.0 | `67c366f8c1e9ba3d3767213bc8660579a4f8028ed647a33c53d05596e8dd888c` |
| `people/beanies.glb` | [Beanies](https://poly.pizza/m/81nsVRXaniY) | Poly by Google | CC BY 3.0 | `4e221823de886722fcca5a03ed7bfdcad81cfef268ab4038fa7ff336aba5d9b5` |

Changes to `seasons/`: joined, scaled, stood on the ground, recoloured (golden and amber birch, three flowers), textures turned into
vertex colours, `christmas-tree` and `holiday-lights` simplified. The alpha of a vertex colour says how strongly a bulb glows.
`beach-character` and `beanies` go into `city-people.glb` (`npm run asset:people`): the beach character is dressed and
recoloured, one beanie is fitted to the head of each character that has room for it.

```bash
npm run asset:seasons
npm run asset:optimize -- .cache/assets/seasons.glb public/assets/3d/seasons/seasons.glb
```

Not found under a compatible licence: a rigged scarf and a long winter coat. Nothing was made up in their place.

## Decoration of the open world (`open-world/`, 95 models)

Downloaded 2026-12-24 for the quarters around the old city (`docs/3d/OPEN_WORLD_DECOR.md`). CC0 1.0 or CC BY 3.0 only; the CC BY
credit is on `/credits`: keep it. The same data for the build is in `open-world/sources.json`.

| File | Source | Author | Licence | SHA-256 |
|---|---|---|---|---|
| `open-world/archway.glb` | [Archway](https://poly.pizza/m/erbvRcGd7YA) | Poly by Google | CC BY 3.0 | `96e4d7b30f253c6f70979a6de795100f593dadf9201b9286b0af5a4de5e59dc1` |
| `open-world/bakery.glb` | [Bakery](https://poly.pizza/m/6BGhNQlUzRR) | Poly by Google | CC BY 3.0 | `9147ca777148dfd28b73ec46b3a0ca95fe03d065d49b920bb3bd54e9fe50cc81` |
| `open-world/basketball-court.glb` | [Basketball court](https://poly.pizza/m/85FpUr2fHkH) | Poly by Google | CC BY 3.0 | `fcf675ae08e7bcd9ceea62036545e19cc340f60176d7b4cf4ff99842c63d9d38` |
| `open-world/bicycle.glb` | [Bicycle](https://poly.pizza/m/b6USSQA731J) | Poly by Google | CC BY 3.0 | `1ea41b6121ca7835bc75748dafa38a39f56efe34e18f2cbc36de780367f0751f` |
| `open-world/bike-rack.glb` | [Bike Rack](https://poly.pizza/m/DzsJ2LPVKZ) | J-Toastie | CC BY 3.0 | `cc98e27bec3ea868a1a7459748085f75fde052a2539544d01906c40d020ada45` |
| `open-world/billboard.glb` | [Billboard](https://poly.pizza/m/fRlaAsoTE-3) | Poly by Google | CC BY 3.0 | `f08a83b18fc1dc6987043239713b7845750f187f46a8b4b9be01c6bc3c07d4ec` |
| `open-world/birch.glb` | [Birch Tree](https://poly.pizza/m/k6cozoNfLH) | Quaternius | CC0 1.0 | `d96160192eca609b88890040e9e98e0d196a06e30189747f391ed639fff641c8` |
| `open-world/bus-stop.glb` | [Bus Stop](https://poly.pizza/m/OWczicNWhO) | Zsky | CC BY 3.0 | `8c45977779f6bbd241109840298b489b9fcbb10beed65b8e5e034dcbc4768201` |
| `open-world/cafe-chair.glb` | [Restaurant Bits: chair](https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0) | Kay Lousberg | CC0 1.0 | `a07769b94072a8099f03e58f11f011adbe206f328d881213971325d63823156e` |
| `open-world/cafe-table.glb` | [Restaurant Bits: round table](https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0) | Kay Lousberg | CC0 1.0 | `655897acc1a2db7d8817afa15890e0dac4f5499692a50c154af5afef1b578568` |
| `open-world/car.glb` | [Car](https://poly.pizza/m/Cz6yDaUcM9) | Quaternius | CC0 1.0 | `bf00f2f0386a25aa310abc0424d22586e46a59ee6c737e6b375c97c9f01bd462` |
| `open-world/cattail.glb` | [Cattail](https://poly.pizza/m/9uT74BMpRrl) | Poly by Google | CC BY 3.0 | `3ec5aa72ea7fef986e70bbfbb3fbb776d5bf51ebc0b2d7eb0951c2db22fad861` |
| `open-world/cherry-tree.glb` | [Cherry tree](https://poly.pizza/m/1FSDzk-LRdA) | Poly by Google | CC BY 3.0 | `d2caa82896be2da29bbd995335e5beca6a17ed1f015adb897141be05570d80be` |
| `open-world/classic-building.glb` | [Big Building](https://poly.pizza/m/AVCS8jUd2l) | Quaternius | CC0 1.0 | `d3b2454f1adb22db87345cb3d5e903593b76b55640f288de1fecf327086b1549` |
| `open-world/cruise-ship.glb` | [Cruise ship](https://poly.pizza/m/8dw7mnAVeVl) | Poly by Google | CC BY 3.0 | `db6a2447595741b9675d46f7662da3288202f4ade58d87117b600b2892aea9eb` |
| `open-world/daisies.glb` | [Daisy](https://poly.pizza/m/4r0WBz3RZz) | Zsky | CC BY 3.0 | `8f1b08204d73d87c3706d714b7760ab18d7598e427a109a272a84eb90248e3fa` |
| `open-world/dining-car.glb` | [Dining car](https://poly.pizza/m/5teci4b6krG) | Poly by Google | CC BY 3.0 | `55cac72e0f7c3c2d9cebe75aae37d46572d75d9a28e48eb5d37a0f436369d308` |
| `open-world/dock-long.glb` | [Dock Long](https://poly.pizza/m/bN9Oz3niNm) | Quaternius | CC0 1.0 | `5a519a1fa1e61787f54b0884794d94ab65f607ccc9c28a86fa969979ac6b65c7` |
| `open-world/dock-wide.glb` | [Dock Wide](https://poly.pizza/m/XndOrGa7rN) | Quaternius | CC0 1.0 | `46d3640be8a3210fc90f6463adc845decd624a3e202ecdfbc1c9899ec4ccd37b` |
| `open-world/farm-house.glb` | [Farm house](https://poly.pizza/m/bHyQe5jzdiQ) | Poly by Google | CC BY 3.0 | `a8bb55a1908680c10fe8d73c8227f655549f92a6f28ae31682ca577504a3a275` |
| `open-world/fir-tree.glb` | [Fir tree](https://poly.pizza/m/5mED_iGhudj) | Poly by Google | CC BY 3.0 | `c0713a600394d03e35d4cf737c75df09487b9dfacd03336fdc687ff5dba86bfc` |
| `open-world/fire-hydrant.glb` | [Fire hydrant](https://poly.pizza/m/eNPaSEPrst8) | Poly by Google | CC BY 3.0 | `4e4cf07aef98fbad1edeb3bfe0de8e309f216ff3d8147155fa1442a7447a5fe6` |
| `open-world/fishing-boat.glb` | [Boat](https://poly.pizza/m/1ZuSXvhkRg_) | Poly by Google | CC BY 3.0 | `15c3a16e3eae04ab2738c8456f9c00a292890e478913bb371f7e6e43bc4da01f` |
| `open-world/food-truck.glb` | [Sushi Truck](https://poly.pizza/m/OgrROxABGT) | Quaternius | CC0 1.0 | `dde09b72a30012b1d818d7ff5b441b6bd4b7bd37aef1317e06526b24004c558c` |
| `open-world/fountain-cascade.glb` | [Fountain](https://poly.pizza/m/4KKY7CmNe_r) | Poly by Google | CC BY 3.0 | `d8202d380b364cd8238af1b669f93a2e18daaaabf7820c1e45b989c61684ee0d` |
| `open-world/fountain-pool.glb` | [Fountain](https://poly.pizza/m/7AydBrjR2Ss) | Poly by Google | CC BY 3.0 | `c65dbf50e7b254a3b5e188dcaf184942b9e1d8283bed62fa3a4e7b6d3305794e` |
| `open-world/fountain-tiers.glb` | [Fountain](https://poly.pizza/m/0YTMlW0CUHU) | Poly by Google | CC BY 3.0 | `60d16ee9d10fc681979185773fd9da19a51a40594417f0c2bcdfff3a45dfebf9` |
| `open-world/fox-statue.glb` | [Fox Statue](https://poly.pizza/m/abxyXID5EA) | Quaternius | CC0 1.0 | `62b22264c61ed4db1596dc9f1a8ffe68bca30dcbe86b23c31c17a2c7e2155acc` |
| `open-world/garden.glb` | [Garden](https://poly.pizza/m/3vUUYmsouMM) | Poly by Google | CC BY 3.0 | `ff3f1c07d793f169b5ef237004c0bcc4ef8fc0d4f5bd995095b7e67753286d60` |
| `open-world/gazebo-rails.glb` | [Gazebo](https://poly.pizza/m/8avgVfZaE42) | Poly by Google | CC BY 3.0 | `202e7068a7512d9e6d940c3b7a91f7774a070ff334703b23e968c55a20896b0e` |
| `open-world/gazebo.glb` | [Gazebo](https://poly.pizza/m/b_p530Qy_-t) | Poly by Google | CC BY 3.0 | `18059fd1f01286506e5b8fe232330d3878c952fdb9577713c7d368f43e911162` |
| `open-world/hedge.glb` | [Hedge Straight Long](https://poly.pizza/m/So5EAOMoNy) | Isa Lousberg | CC0 1.0 | `350c39ed9a383ac759bcdd77b6dd3dcdeb91b0b6a6656023a05c43cd6de046f8` |
| `open-world/horse-statue.glb` | [Horse Statue](https://poly.pizza/m/AK9CmjFnL6) | Quaternius | CC0 1.0 | `e9d22843b9bef1a6a943b8d59bcee99e5a3702904150fba4a4e4ba1af53448c2` |
| `open-world/houseboat.glb` | [Houseboat](https://poly.pizza/m/cAhxYWQ2dW1) | Poly by Google | CC BY 3.0 | `e92eda317497a6d4a6c9db657b17879e8caa68d36ef88b2d1b9fd3e2a9f69148` |
| `open-world/jungle-gym.glb` | [Jungle gym](https://poly.pizza/m/0-7U_RTHzKT) | Poly by Google | CC BY 3.0 | `68cf8592c0112170d01fe7d8accb97a4ce824ae5401432b1cb9b015e1c05dabe` |
| `open-world/kayak.glb` | [Kayak](https://poly.pizza/m/enpSMQVsNKY) | Poly by Google | CC BY 3.0 | `5c7dcb90bd1b10b9982a7f851df5a6bb3be703bcf633eddf70706cc7a0d69459` |
| `open-world/kaykit-building-a.glb` | [City Builder Bits: building A](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Kay Lousberg | CC0 1.0 | `040baa74e393b1c149cf33cbaba7e6a2437ba733ce0769504c3ba204dacdfaeb` |
| `open-world/kaykit-building-e.glb` | [City Builder Bits: building E](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Kay Lousberg | CC0 1.0 | `b6987d56fed43f3564ba233d3e66c574516e170ddd5c60269f80b7917149da49` |
| `open-world/kaykit-building-g.glb` | [City Builder Bits: building G](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Kay Lousberg | CC0 1.0 | `32885cb93e39012d97e221e00441250f7d6cc8b39bc5f04d48a22feb75ad5bb8` |
| `open-world/kaykit-building-h.glb` | [City Builder Bits: building H](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Kay Lousberg | CC0 1.0 | `c9d9167aa5eba9cd57c32fa2fb4f8e6745cd7d108d13a6721afb72a2da5d01ab` |
| `open-world/kenney-house-a.glb` | [Two story house](https://poly.pizza/m/hmXhiLDf8D) | Kenney | CC0 1.0 | `ebdd5f55ed834bff60f043258ff32d5f9edb60c11753047c6cefcbfff9b895f9` |
| `open-world/kenney-house-b.glb` | [Two story house](https://poly.pizza/m/htvFgnVP4d) | Kenney | CC0 1.0 | `2862667e387614ab12521be9a07d57341ba0ba2289d35ab881e55f9ca560633f` |
| `open-world/kenney-house-c.glb` | [Two story house](https://poly.pizza/m/md92wqkDqS) | Kenney | CC0 1.0 | `06a4636cfa704411c1614dd8c92178ea73c38665538dc1c9fe73cff166163ae7` |
| `open-world/kenney-house-d.glb` | [House](https://poly.pizza/m/7VSVwAg2T3) | Kenney | CC0 1.0 | `3331c4307674478cd57e2e033b1ccb805ab155d356f4551c1a08e7587e5756f7` |
| `open-world/kenney-house-e.glb` | [Two story house](https://poly.pizza/m/sGgL4Nt7I7) | Kenney | CC0 1.0 | `d3920d35f8f373a788d5becebe523cbda61fdbbda06eacdffe13b2180c74ea48` |
| `open-world/lamp-post.glb` | [Lamp post](https://poly.pizza/m/ez9fM9NvtRB) | Poly by Google | CC BY 3.0 | `c23ff650da2743efd985a0cc2ca071369e866c89d663a36b761ce238bce90afe` |
| `open-world/mailbox.glb` | [Mailbox](https://poly.pizza/m/5S86YsVBun8) | Poly by Google | CC BY 3.0 | `897bb4be29ed895d62e454b3f79fb95d60ee6b5fea169f27358537d7775aab5e` |
| `open-world/mallard-duck.glb` | [Mallard duck](https://poly.pizza/m/frSLi6b6Vid) | Poly by Google | CC BY 3.0 | `729f23cb3a217cdcc3b0a2456db49eba6357d785ee252cf155c9c911919f0ac1` |
| `open-world/market-cart.glb` | [Cart](https://poly.pizza/m/l7bDe7ak6j) | Quaternius | CC0 1.0 | `c98eee1d2a91a1a894bbbe5b54f0b262bfcfc268d4eab17fbbde5b0a40885f53` |
| `open-world/market-stand.glb` | [Market Stand](https://poly.pizza/m/DGIM5HGISb) | Quaternius | CC0 1.0 | `19b9b99c84d41c0b1124fe286ac3b99668d2f2d489d44affa559188881448d75` |
| `open-world/menu-board.glb` | [Restaurant Bits: menu](https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0) | Kay Lousberg | CC0 1.0 | `de000353538e77f9e3dd88a54ec2395dfcab9f81eb73a8ca0247728a3a324330` |
| `open-world/modern-bench.glb` | [Modern Bench](https://poly.pizza/m/3rcNKBeKqdt) | Jarlan Perez | CC BY 3.0 | `80c91e2994d9879e48e098abb2649d0dcc7a38eff6f0568eda8f4d42d666f698` |
| `open-world/motorboat.glb` | [Boat](https://poly.pizza/m/c2SYxaiPfF3) | Poly by Google | CC BY 3.0 | `be26750793fda4ea02d5604ae68f33892e25808fa0a8a31ef6b05479fab9bed9` |
| `open-world/parasol.glb` | [Parasol](https://poly.pizza/m/FLEbO2jluO) | Zsky | CC BY 3.0 | `12252961579ee8cd9335d3d0eafbd050c9085eaddab2264220f42ff653e4f1f6` |
| `open-world/park-bench.glb` | [Park Bench](https://poly.pizza/m/kn0sMwbspb) | J-Toastie | CC BY 3.0 | `e623874777c91c8ccf04dfadb7f09e5b6c584ee2ebc61368bcf39d0e77e862d4` |
| `open-world/parking-meter.glb` | [Parking Meter](https://poly.pizza/m/SIePMtqLF8) | Zsky | CC BY 3.0 | `7089550eab902f0240a7dcf8b6906dffb1723f0d7a0cca6c24e46d037e9fa057` |
| `open-world/picket-fence.glb` | [Picket fence](https://poly.pizza/m/cBoHb45Rbbl) | Poly by Google | CC BY 3.0 | `a5c2ddd2b64936e82e6f5deef33856da2c929682ec1bf6b36f4354060d2ca320` |
| `open-world/pickup-truck.glb` | [Pickup Truck](https://poly.pizza/m/qn4grQgHm8) | Quaternius | CC0 1.0 | `9d6b2e33af0d37bf42b2e7af850949f4efd0ddbb9a88077812d152d8b4c1c3eb` |
| `open-world/picnic-table.glb` | [Picnic Table](https://poly.pizza/m/GQieALI2C4) | J-Toastie | CC BY 3.0 | `d6df1c5d89ed8e207faf5a1bbe39864ad94d3fbeaa3ef2c992ddb4672f5e497d` |
| `open-world/pine-trees.glb` | [Pine tree](https://poly.pizza/m/bpV3f5je3rl) | Poly by Google | CC BY 3.0 | `646b00bf424fa9d13c2ab6e1b1806c889d14c21bd101dd805a48e271c8090c51` |
| `open-world/pizza-corner.glb` | [Pizza Corner](https://poly.pizza/m/78W2Ab2Uvt) | J-Toastie | CC BY 3.0 | `dbe28d57a7981f752be2834aae6eb341af5d6c046410f62afec38a77e532aa73` |
| `open-world/planter-bushes.glb` | [Planter & Bushes](https://poly.pizza/m/wn85Xr9lM3) | J-Toastie | CC BY 3.0 | `07430fef272800cd70ef3f5be00e09cbd1bfc1cf93d8fcbd0b5e9e1bbea124f6` |
| `open-world/road-sign.glb` | [Road Sign Double](https://poly.pizza/m/zjqn0wVnWw) | J-Toastie | CC BY 3.0 | `2a0250ca6cd4a6eaa0c8ae52ec4bb1ec1e16b6f17179c8ca7363029f16d6eaa0` |
| `open-world/rock.glb` | [Rock Medium](https://poly.pizza/m/KZdEP3uUpa) | Quaternius | CC0 1.0 | `c2ab966f16264b4e77de53b61a8a310028eb0a0a74ee40603dba7cf23ca3f322` |
| `open-world/rocks.glb` | [Rocks](https://poly.pizza/m/OQvi8PIZ40) | Quaternius | CC0 1.0 | `f2085fb5edfe6ec33b7fe9dd8969fdc016900c18649b94c9ba703d8413cdcd97` |
| `open-world/rose.glb` | [Rose](https://poly.pizza/m/TwBI02Ogvu) | Zsky | CC BY 3.0 | `3ca65c9b811321a60774fce4426faf56060dc92870a2e1a4f0e3142eca0d90b4` |
| `open-world/rowboat.glb` | [Rowboat](https://poly.pizza/m/adoP7kR7S17) | Poly by Google | CC BY 3.0 | `44ac6836a1d0d560dc82e127f51b16d0665ba083a9d1a96a9035955e2e4eed58` |
| `open-world/sailboat-red.glb` | [Sailboat](https://poly.pizza/m/6okvxHsSdzO) | Poly by Google | CC BY 3.0 | `77cdae07151a387e0df995f6be40918d210355c66889bf1eb912e860693bb580` |
| `open-world/sailboat-small.glb` | [Sailboat](https://poly.pizza/m/7AOnch2wREC) | Poly by Google | CC BY 3.0 | `927ba742128f7bd844c71c63d8385f7477552b833574d9e9432f97b2c409dd3b` |
| `open-world/sailboat.glb` | [Sailboat](https://poly.pizza/m/5u49Hzbo5WH) | jeremy | CC BY 3.0 | `0fe7fb60815f5ba324a0bcd7606862f3c39b207d6016b5798e278ed4762000cc` |
| `open-world/scooter.glb` | [Scooter](https://poly.pizza/m/eHdEFPwUfCt) | Poly by Google | CC BY 3.0 | `f35f1882f2751561fcbb965f5b517c6fb5c1aeb915d90995fb8d07e8750d56f9` |
| `open-world/seesaw.glb` | [Seesaw](https://poly.pizza/m/fBaX63DY389) | Poly by Google | CC BY 3.0 | `e4253e1f8cac0663b40a3da3433b8a626932f9c25add3428000f1638a8d13913` |
| `open-world/signpost.glb` | [Signpost](https://poly.pizza/m/3U2lj1gpeH) | Kenney | CC0 1.0 | `22dfa49158f1912622190d4e3c46d40f320e77fe742994e5b1f2839c75163697` |
| `open-world/slide.glb` | [Slide](https://poly.pizza/m/dDe3njWPbg0) | Poly by Google | CC BY 3.0 | `e4812925fa8a38a7b0bec04133d33144535ccd563c5ec3009292963745fde33c` |
| `open-world/snack-stand.glb` | [Bakery](https://poly.pizza/m/wLLO1TC0hy) | Zsky | CC BY 3.0 | `a9ba78957059efb4acba28256f8eb51375fc3f18a4358f4a7849298f6e2a5cb2` |
| `open-world/soccer-goal.glb` | [Soccer goal](https://poly.pizza/m/7t4hmicGHV4) | Poly by Google | CC BY 3.0 | `9003a357899939c33c0216628fb34641784d88dbefb17e9c4732a3c9c7736b78` |
| `open-world/sports-car.glb` | [Sports Car](https://poly.pizza/m/1mkmFkAz5v) | Quaternius | CC0 1.0 | `bbb1c718d2aaf5f4344e9fb2cd66d8332a998a515b09ddd4dfa14698d787124e` |
| `open-world/stag-statue.glb` | [Stag Statue](https://poly.pizza/m/cKloIsNcT8) | Quaternius | CC0 1.0 | `d9cfa42091b968123c90fd6d7ee90838e307d76c198d7fb145846ddb97775161` |
| `open-world/street-light.glb` | [Street Light](https://poly.pizza/m/nFwrlcLvM5) | Quaternius | CC0 1.0 | `812b82718233f91850490805b67afd6166a17ed802907521ccc8a2280839f275` |
| `open-world/suv.glb` | [SUV](https://poly.pizza/m/xsMtZhBkxL) | Quaternius | CC0 1.0 | `1a9ce2bba813dca5005abab09715b01b8b5f4a9c48d7260463afdfeb876aa8b6` |
| `open-world/swing-set.glb` | [Swing set](https://poly.pizza/m/e-IJdcqZH4p) | Poly by Google | CC BY 3.0 | `0f52984c52698edd1e8806f8a53468cf7c7a9a735de9597367e087f6f3aa6599` |
| `open-world/table-tennis.glb` | [Table tennis table](https://poly.pizza/m/4O2XeSYYnvM) | Poly by Google | CC BY 3.0 | `fe7f315afe953df18eadb6bad05cce0ad0bc6799a51701bf20d75bc689a03847` |
| `open-world/taxi.glb` | [Taxi](https://poly.pizza/m/x43lOScTpN) | Quaternius | CC0 1.0 | `14b2f982f8a501565702ecb56f917c82e9abae914fa3f76d2f622a8670598af1` |
| `open-world/tennis-court.glb` | [Tennis court](https://poly.pizza/m/7cVH1Xt-LYy) | Poly by Google | CC BY 3.0 | `5b6725dc1fd8fdf969008c68326fde0636011dbced6e1e76a39d984b76253f8f` |
| `open-world/thinker-statue.glb` | [Statue](https://poly.pizza/m/VerAznL5lK) | Zsky | CC BY 3.0 | `c3884315cb49db7c7ae3e4f17a80928d2780cc92e29668664db1c15ac4a1bed5` |
| `open-world/town-house.glb` | [Town House](https://poly.pizza/m/sDQJBImZuw) | Quaternius | CC0 1.0 | `f2f463c5d09aa7a851e8094064df80fbd3a80211aa6d336535cc0ee982fac740` |
| `open-world/traffic-light.glb` | [Traffic Light](https://poly.pizza/m/lg9AKWejnF) | Quaternius | CC0 1.0 | `948cae85241d59b35bde0e585e6da6894055da791efa37a06cd75eac82786079` |
| `open-world/trampoline.glb` | [Trampoline](https://poly.pizza/m/44njxNdC0gt) | Poly by Google | CC BY 3.0 | `34a9bfcbde326f78f972c8b814ccc939630756b09f0eae1701b6b625a52bb252` |
| `open-world/tree-grand.glb` | [Tree](https://poly.pizza/m/6pwiq7hSrHr) | Poly by Google | CC BY 3.0 | `c2fb03e8dd4686082222e3faf0fc248bfd0e333289138133579ba6dc7e7d1cbd` |
| `open-world/tree-oak.glb` | [Tree](https://poly.pizza/m/2paAm1ja4w) | Quaternius | CC0 1.0 | `61c05d351070fb5fb9f7c1b46b53f59cfd9625ddd16ba8de1ef3855f35557f72` |
| `open-world/tree-round.glb` | [Tree](https://poly.pizza/m/i4QMw4L64D) | Quaternius | CC0 1.0 | `c894e2487a9bdf8fbd6658799340d8a2e52e0fc68952d13212a70d5895f4fc5c` |
| `open-world/treehouse.glb` | [Treehouse](https://poly.pizza/m/5jnXittYHwG) | Poly by Google | CC BY 3.0 | `417280155af272d277a4f68bdcdef2a45e1a7adf03d8d45ece649c93ca08b30b` |
| `open-world/waterfall.glb` | [Waterfall](https://poly.pizza/m/7mrPbZToHh2) | Poly by Google | CC BY 3.0 | `2a2fd20f7fd5a5ea5b284257fce6731f9400c97c6ec7c2620ac8ea81cdd37b9a` |
| `open-world/wild-flowers.glb` | [Flowers](https://poly.pizza/m/RP8p3h7JHJ) | CreativeTrio | CC0 1.0 | `ce8aa5de34d238bf3135882aca67cd079c59969ae923e285fce3c4735589e6ea` |
| `open-world/willow.glb` | [Willow](https://poly.pizza/m/mBrUbIp9Zd) | Quaternius | CC0 1.0 | `bd640b0e9b7a291b7a393abdea78b1f50eccfa32306839195cef36c4f3816285` |

Changes: parts joined or left out, scaled, turned to face +Z, some recoloured, textures turned into vertex colours (not on the two
courts), simplified. Windows and lamps carry their night light in the alpha of the vertex colour.

## Car dealerships (2026-12-24)

Chosen and downloaded on the owner's request ("take ready-made ones from the internet"), outside the Sketchfab pipeline. Built by
`npm run asset:dealerships`; see `docs/3d/DEALERSHIPS.md`. Logos are free of copyright but remain trademarks of their owners.

| File | Work | Author | Licence | SHA-256 |
|---|---|---|---|---|
| `dealerships/car-store.glb` | [Store (car store)](https://poly.pizza/m/yzNqr0VvSP) | Mrhadley | CC BY 3.0 | `4666bcce2e3c2dec7896d5cb5c7f485df2e32f3c242f9be8a54335b60e7dafe3` |
| `dealerships/portal-store.glb` | [Store (showroom)](https://poly.pizza/m/TJwNAgLlrS) | Mrhadley | CC BY 3.0 | `db14d708c289cf65060a4876449ab436e9ce81384035bca2b5019c9284d4885b` |
| `dealerships/bmw-x5.glb` | [BMW X5 2018 (G05)](https://github.com/bmwcarit/digital-car-3d) | BMW (bmwcarit/digital-car-3d) | CC BY 4.0 | `68d3a6cd73d8fa36c07eeb3e84aa07e015808299688d388b4205f8a61425b452` |
| `dealerships/bmw-m2.glb` | [BMW M2](https://sketchfab.com/3d-models/394feedd0a0742c595917c7b0f6edcad) | Manuel Contento | CC BY 4.0 | `95ef71aa3b02d4b150ebf8d514d6517b0ba4b8aacc5579a957afd116d7fef0dc` |
| `dealerships/bmw-m3-e36.glb` | [BMW E36 M3](https://sketchfab.com/3d-models/762b90efd3dc413cb61c3e3c8097b8ac) | Martin Trafas | CC BY 4.0 | `39347b4b1cff7df44670fe154d5cbe05758ed2d3ef798492b68559882f82f344` |
| `dealerships/mercedes-amg-gt.glb` | [Mercedes Benz AMG GT](https://sketchfab.com/3d-models/mercedes-benz-amg-gt-661dcab94455463784651a3ebc63cfb9) | Yan Carvalho | CC BY 4.0 | `28984b3c53ab43ed18d7006ab12609313f69aeb18118ba529586491d8289710e` |
| `dealerships/mercedes-300-sl.glb` | [Mercedes-Benz 300 SL Gullwing](https://sketchfab.com/3d-models/mercedes-benz-300-sl-gullwing-505241c829c540a4921533000736904e) | Lexyc16 | CC BY 4.0 | `2fd0f8b1a458398ecd5ee7ea01b2d28ee63c00078e45ada987ef981f1a8b9056` |
| `dealerships/mercedes-g-class.glb` | [Mercedes Benz G-class W263](https://sketchfab.com/3d-models/mercedes-benz-g-class-w263-1a2a52b16cad4e618af347461817895c) | Lexyc16 | CC BY 4.0 | `b6b8da455396b791ed4f09766e3a33a167da625ed6ff7acb1cf7f62f5ccfc2b2` |
| `dealerships/bmw-roundel.svg` | [BMW logo](https://commons.wikimedia.org/wiki/File:BMW.svg) | BMW AG | Public domain (trademark) | `b2226efc7bfb81d6b4f6d3002205ff2d2da2e5eb75455694dcd9645ba6e460a7` |
| `dealerships/mercedes-star.svg` | [Mercedes-Benz star](https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Star_2022.svg) | Mercedes-Benz Group AG | Public domain (trademark) | `1c35cb516ffff6dc694730726a19241b0af8ad5c5d4a5e8e449954601b9d46c9` |
| `dealerships/mercedes-wordmark.svg` | [Mercedes-Benz logo](https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Logo_2010.svg) | Mercedes-Benz Group AG | Public domain (trademark) | `ae0399588c2b3c0c9946273137b17b84627461163b3f6744a7b201f101df7e55` |

Changes: X5 and AMG GT reduced to their exterior and simplified (`prepare-dealership-cars.mjs`); the three Mercedes, the M2 and the M3 come from the
Objaverse dataset (`allenai/objaverse`), which keeps the Sketchfab licence; buildings recoloured and glazed; everything scaled and
turned to face +Z. The cars that can be driven (`public/assets/3d/vehicles/`, `npm run asset:owned-cars`) are made from the same files:
wheels separated, further simplified.
