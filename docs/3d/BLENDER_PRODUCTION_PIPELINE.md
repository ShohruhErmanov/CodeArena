# Blender production pipeline for buildings with rooms

Headless Blender 4.5 through `scripts/blender/run-blender.mjs` (it refuses the protected originals). One Blender at a time: a bake uses
1.6 GB. Blender MCP was not needed; every step is a script in this repository.

| Step | Command | Output |
|---|---|---|
| 1. Layout | `node scripts/interiors/layouts.mjs` (vocabulary in `plan.mjs`) | `src/features/company-interiors/data/<id>.layout.json`, read by Blender and by the app |
| 2. Furniture kits | `npm run asset:office-kit`; `node scripts/blender/run-blender.mjs scripts/blender/venue_kit.py .cache/assets/venue-kit.glb assets-src/blender/venue-kit.blend` | shared kits |
| 3. Rooms and light | `node scripts/blender/run-blender.mjs scripts/blender/company_interior.py .cache/assets/rooms/<id>.glb assets-src/blender/rooms/<id>-rooms.blend <id> 2048 96 none` | rooms GLB, `<id>.lightmap.webp`, `<id>.lightmap.json` with `scale` |
| 4. Open facade | `node scripts/blender/run-blender.mjs scripts/blender/open_shell.py .cache/assets/open/<id>.glb assets-src/blender/open/<id>-open.blend <id>` (the tower: output name `developer-tower-open.glb`, because `developer-tower.glb` is protected by file name) | facade with the rooms cut out, plus the closed stand-in |
| 5. Publish | delete the old output, then `npm run asset:optimize -- <staged> public/assets/3d/interiors/<id>.glb --position-bits=16` for rooms, default flags to `public/assets/3d/arcade/arc-<id>-open.glb` for facades; copy the light map and write its 1024² copy | published files |
| 6. Register | `scale` from `<id>.lightmap.json` into `data/companies.ts`; budgets in `assetRegistry.ts` | |
| 7. Check | `npx vitest run tests/assets src/features/company-interiors`, then the browser | |

Step 3 takes 1 to 3 minutes per building with the graphics card (`office_kit.cycles()` picks it when there is one). Preview renders of
rooms: pass room ids instead of `none`; they land beside the GLB in `.cache/assets/rooms/`.
