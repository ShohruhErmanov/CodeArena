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
