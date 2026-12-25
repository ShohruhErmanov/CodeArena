# Vehicle asset audit (2026-12-24, updated 2026-12-25)

Thirteen Sketchfab archives were opened and inspected. Each archive is an untouched download in the owner's `Downloads`
folder; the ten that are used are also kept, unchanged, as `assets-src/external/sketchfab/<uid>/source.zip` (git-ignored,
SHA-256 in `sketchfab.json`). Licence, author and model id come from the model's Sketchfab page.

## Used: six cars, all CC BY 4.0

| | Tahoe | Traverse LT 2025 | Equinox RS | Onix | Cobalt LTZ 2014 | Damas |
|---|---|---|---|---|---|---|
| Registry id | `chevrolet-tahoe-1dd788` | `2025-chevrolet-traverse-lt-da39e6` | `chevrolet-equinox-rs-5ce094` | `chevrolet-onix-bfd798` | `chevrolet-cobalt-ltz-2014-f91cbe` | `chevrolet-damas-70f855` |
| Author | brayaj691 | twr422 | ItsDiyor | uzb_rx7 (uzbek_supra) | Q.SARDOR | own.guest |
| Original triangles | 167,955 | 2,140,985 | 1,670,901 | 310,219 | 1,045,425 | 134,656 |
| Cabin and seats | yes | yes | yes, one shell | yes, driver's seat only | yes | yes |
| Separate steering wheel | yes | yes | yes | yes | yes | yes |
| Driver's door | only the passenger's was modelled | yes | no, one shell | partly joined to the body | yes | yes |
| Wheels | 4 | 4 | 4 | 4 | 16 stacked, 4 kept | 4 |
| Lamp lenses | head, tail, reverse | head, tail, turn | head, tail, reverse, turn | head, tail, turn | head, tail, reverse | head, tail, reverse, turn |
| Skeleton, animations | none | none | none | none | none | none |

Found in the files, and what was done:

- **Tahoe:** the paint texture is missing, so the body has our navy colour. The driver's door is the author's passenger door
  mirrored; its lettering was left out of the mirroring. A texture is called `script_rt_dials_bobcat`, a name used by GTA V
  vehicles. The page says CC BY, but the model may come from a game: **the owner should decide whether to keep it.**
- **Traverse:** three trim versions stacked in one file; 830,778 duplicate triangles removed.
- **Equinox:** body and door are one shell; the door was cut along the B-pillar. The cabin is one shell, coloured by region.
- **Onix:** placeholder paint restated white; the driver's seat mirrored for the passenger.
- **Cobalt:** the page says CC BY, but its text says "a detailed sedan recreated using GTA SA mods" and it is tagged `gta` and
  `mods`: **the same question as the Tahoe's, for the owner to decide.**
- **Damas:** textures are not linked in the material file; colours were restated.

## Used by the owner's exception: three cars, CC BY-NC-SA 4.0

The owner accepted these licences in chat on 2026-12-25 (`licenseException` on each registry entry): **non-commercial use only,
credit the author, share the adapted model under the same licence.** The author of all three is Ddiaz Design.

| | Captiva Premier XL 2024 | Tracker RS 335T 2022 | Monza 2023 |
|---|---|---|---|
| Registry id | `2024-chevrolet-captiva-premier-xl-e951a6` | `2022-chevrolet-tracker-rs-335t-43e737` | `2023-chevrolet-monza-dfda86` |
| Original triangles | 603,331 | 411,310 | 411,785 |
| Cabin, steering wheel, driver's door, four wheels | all separate | all separate | all separate |
| Lamp lenses | head, tail, reverse, turn | head, tail, reverse, turn | head, tail, reverse, turn |
| Skeleton, animations | none | none | none |
| Earlier model its author credits | [vk.com album](https://vk.com/album-84830094_265110560) | [3D Warehouse, "Ghøst"](https://3dwarehouse.sketchup.com/user/u9da13335-caf8-472a-af19-c20647fd81cf/Gh%C3%B8st) | [3D Warehouse, Arq-Vini-Boschetti](https://3dwarehouse.sketchup.com/user/3be4e08f-77c6-43af-8cc4-dc29a9d1f941/Arq-Vini-Boschetti) |

**Open question for the owner:** the author's Sketchfab profile says the account's models are references, not for commercial
use, and asks people not to distribute "modelos de videojuegos o configuradores" commercially. So some of them may come from
games or configurators; it does not say which. This also concerns the 2019 Malibu, by the same author.

The terms of those earlier models were not checked. Left out: lettering, printed icons and heater lines, which need textures
with transparency. The orange of the Tracker and the blue of the Monza are ours; their textures hold no paint colour.

## Not used: four archives

| Archive | Author | Licence | Why |
|---|---|---|---|
| Malibu 2013 (`54f54a00…`) | Q.SARDOR | Sketchfab Free Standard | its author writes: "Actually i downloaded this 3D model from https://www.desirefx.com/ and fixed." |
| Spark (`38334365…`) | Q.SARDOR | Sketchfab Free Standard | its author writes: "The original came from desirefx.com, but I fixed it up and brought it here to Sketchfab." |
| Mercedes G63 (`3f7e69ff…`) | JustRashen | labelled CC BY | same geometry as the G 63 2020 below |
| Mercedes-Benz G 63 2020 (`64db1862…`) | Ddiaz Design | labelled CC BY-NC-SA | its author writes: "Based on a CSR2 3d model". CSR2 is a commercial game and no permission from its publisher is recorded. The owner decided on 2026-12-25 not to publish it |

The owner asked for the first two on 2026-12-25. They are held because the uploaders say the models came from somewhere else,
so their licence label may not be theirs to give; an exception for the label would not cure that.

## Replacements looked for (2026-12-25)

About 230 downloadable CC BY and CC0 results were listed on Sketchfab; none was downloaded. Most Spark, Matiz, Malibu and G-Class
models there are re-uploads or game exports (one Spark says it comes from a GTA SA mod, a 2013 Malibu credits the Hum3D store).
Candidates whose authors appear to have modelled them (judged from their text and other work, not proven):

| Instead of | Candidate | Author | Licence | Triangles | Note |
|---|---|---|---|---|---|
| Spark | [Daewoo Matiz turbo](https://sketchfab.com/3d-models/daewoo-matiz-turbo-b7aafdf572914452a6e4c1858c3f4e9c) | dikijivan8 | CC BY | 387,492 | tuned body; no cabin visible |
| G63 | [Mercedes-Benz G-Class G63 AMG](https://sketchfab.com/3d-models/mercedes-benz-g-class-g63-amg-fa70ea228e5749c2b4951a895385b055) | pranav27 | CC BY | 187,912 | simple shapes; no cabin visible |
| G63 | [MMC Generic Small SUV Car](https://sketchfab.com/3d-models/mmc-generic-small-suv-car-5db696c6ed5d4bdc87905c1040fa072a) | MMC Works | CC BY | 166,928 | own design, no brand; has a cabin |
| Malibu 2013 | [Generic Sedan Car](https://sketchfab.com/3d-models/generic-sedan-car-58c33766470d46e7b2aed542650494e5) | MMC Works | CC BY | 113,191 | own design; has a cabin; tagged NoAI, so ask the author first |

The badges belong to their manufacturers; a model's licence does not cover trademarks. The two earlier cars (Gentra, 2019
Malibu) are audited in [VEHICLES.md](../3d/VEHICLES.md).
