# 3D assets

All 103 GLB files under `public/assets/3d` were read (header and JSON chunk) on 2026-12-25: 49 MB in total. No file was
changed, because the files were not what caused the freezes: the page waited for shaders and for its own arithmetic, and
the models are already compressed with meshopt and within the budgets that `tests/assets` checks. The three files without
meshopt are the protected originals (`developer-tower`, `developer-avatar`, `tech-district`), which the app does not load.

## By folder

| Folder | Files | kB | Triangles | Meshes | Materials | Pictures |
|---|---|---|---|---|---|---|
| external/vehicles | 22 | 20,852 | 1,558,615 | 152 | 144 | 108 |
| interiors | 13 | 10,473 | 289,531 | 161 | 200 | 76 |
| arcade | 25 | 5,962 | 237,636 | 78 | 412 | 0 |
| districts | 9 | 3,436 | 158,923 | 150 | 89 | 2 |
| characters | 7 | 2,268 | 126,382 | 50 | 42 | 0 |
| buildings | 10 | 2,167 | 80,211 | 18 | 156 | 0 |
| meridian | 7 | 1,428 | 61,973 | 14 | 113 | 0 |
| external/characters | 2 | 1,363 | 21,534 | 20 | 18 | 28 |
| environment | 5 | 1,032 | 37,640 | 70 | 52 | 0 |
| traffic | 2 | 907 | 62,981 | 24 | 10 | 0 |
| seasons | 1 | 288 | 18,775 | 15 | 1 | 0 |

## Largest files

| File | kB | Triangles | Primitives | Materials | Pictures |
|---|---|---|---|---|---|
| vehicles/2019-chevrolet-malibu-premier | 2,245 | 125,006 | 20 | 7 | 10 |
| interiors/node-office | 2,128 | 58,429 | 30 | 19 | 44 |
| interiors/express-studio | 2,090 | 39,244 | 36 | 14 | 32 |
| vehicles/midnight-black-chevrolet-gentra | 1,880 | 98,928 | 7 | 2 | 2 |
| interiors/venue-kit | 1,508 | 44,842 | 270 | 28 | 0 |
| vehicles/chevrolet-tahoe | 1,436 | 103,905 | 27 | 11 | 10 |
| districts/open-world-decor | 1,424 | 77,303 | 95 | 3 | 2 |
| vehicles/2025-chevrolet-traverse-lt | 1,395 | 110,213 | 14 | 6 | 4 |

A car has about 100,000 triangles in its full version and 36,000 to 42,000 in the `-lite` one used by Low and Medium.

## What changed around them

- Far versions of cars and furniture are made in a worker, with the same simplifier and the same result as before.
- Textures of the material library and light maps are decoded by the browser off the page (`src/three/loaders/loadPicture.ts`).
- Pictures of 512 x 512 and more go to the graphics card one at a time, before the object using them is shown.

If the download itself must shrink next, the cars are the place: they weigh twice as much as all interiors. Holding the
cars back until the tower and the player had arrived was tried and taken out again: at 20 Mbit/s the city opened later
(15 to 17 s against 12 to 13 s, three and two runs by turns on a busy computer), because their shaders then came as a
second round. Blender was not connected during this work, and none was needed.
