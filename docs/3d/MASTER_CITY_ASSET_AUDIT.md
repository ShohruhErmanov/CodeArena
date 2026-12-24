# Master city asset audit

Measured on 2026-12-23 in the working copy of `feat/assessment-authoring` (HEAD `41dbbd6`, uncommitted work on top). Sizes are the
published files; triangles and materials are read from them. Every building of the city is listed, including the ones without rooms.

## Buildings with an identity and a door (the building registry)

`src/features/world/config/buildings.ts` lists nine buildings. They are the ones with a name, a location panel and an entrance, so they
are the ones this work treats as eligible for rooms.

| Building | District | Purpose | Facade (bytes / triangles / materials) | Rooms (bytes / triangles / materials) | Light map 2048² + 1024² | Floors | Rooms | Room doors | Furniture | Staff | Things to use | Stairs / lift |
|---|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---|
| `developer-tower` | central-plaza | Corporate headquarters of the platform | 465,596 / 17,210 / 20 | 389,200 / 11,506 / 13 | 245,924 + 72,678 | 4 | 14 | 2 | 134 | 8 | 17 | 2 flights / lift to floor 11 |
| `innovation-hub` | tech | Startup forum, prototyping, research | 271,508 / 9,931 / 22 | 414,392 / 12,610 / 12 | 260,362 + 75,342 | 3 | 12 | 2 | 109 | 7 | 14 | 2 / lift |
| `cloud-data-center` | tech | Operations, server hall, plant rooms | 241,664 / 10,492 / 12 | 362,652 / 11,736 / 12 | 164,052 + 51,972 | 2 | 9 | 5 | 158 | 7 | 11 | 1 / lift |
| `open-source-lab` | tech | Winter garden, workshop, maintainers | 157,500 / 5,623 / 15 | 617,192 / 19,668 / 14 | 289,638 + 92,886 | 3 | 12 | 4 | 144 | 7 | 15 | 2 / lift |
| `learning-academy` | learning | Lecture hall, computer lab, library | 230,256 / 9,481 / 20 | 542,216 / 16,954 / 13 | 316,176 + 83,770 | 2 | 10 | 5 | 160 | 4 | 10 | 1 / lift |
| `coding-arena` | competition | Stage, team rooms, gallery | 263,784 / 10,039 / 15 | 545,480 / 16,578 / 13 | 300,616 + 92,244 | 2 | 11 | 3 | 92 | 6 | 11 | 1 / lift |
| `company-hq` | company | Reception, workspace, executive floor | 253,908 / 11,282 / 17 | 379,264 / 10,986 / 13 | 281,670 + 76,020 | 3 | 10 | 4 | 119 | 8 | 13 | 2 / lift |
| `developer-marketplace` | marketplace | One hall: gallery, presentations, cafe | 200,624 / 7,930 / 17 | 83,408 / 2,414 / 8 | 87,926 + 26,444 | 1 | 4 | 0 | 39 | 3 | 7 | none (one storey) |
| `nodejs-building` | backend | Runtime lobby, API lab, data floor | 239,796 / 9,629 / 16 | 336,544 / 9,758 / 13 | 257,620 + 69,748 | 3 | 10 | 3 | 79 | 5 | 12 | 2 / lift |

Shared furniture: `interiors/office-kit.glb` (1,189,560 B) and `interiors/venue-kit.glb` (1,544,168 B), loaded with the first building
entered. Sources: `scripts/blender/company_interior.py`, `open_shell.py` (`company_hq_shell.py` for the headquarters), `office_kit.py`,
`venue_kit.py`; layouts from `scripts/interiors/layouts.mjs`. Editable files: `assets-src/blender/rooms/<id>-rooms.blend`,
`assets-src/blender/open/<id>-open.blend`; the headquarters `company-hq-interior.blend` and `arcade/arc-company-hq-open.blend`.

## Buildings without rooms

| Group | Count | What they are | Why no rooms |
|---|---:|---|---|
| FRONTEND city lesson plots | 37 | `frontend-city.glb`, one building per HTML/CSS lesson | Their door opens the lesson page (`/practice/...`); the lesson is the interior. A walkable room would duplicate it |
| Backend District towers | 25 placements | `backend-district.glb`, 17 CC0 models | Scenery around the Node.js Building, no identity or panel |
| City blocks | 36 / 64 / 96 by tier | `building-kit.glb` | Filler that gives the streets walls; no identity |

Whether any of these should get rooms is a product decision; nothing in the data says they should.
