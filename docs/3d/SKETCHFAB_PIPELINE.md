# Third-party models: the Sketchfab pipeline

Built 2026-12-19. Until then every CodeArena model was original and script-made; this pipeline is the only
sanctioned way to add someone else's model, and every such model keeps its source and licence.

For the local STDIO host, see [Desktop setup](CHATGPT_DESKTOP_MCP.md). Use the [GitHub checklist](GITHUB_ASSET_WORKFLOW.md) when preparing delivery.

## Flow

```
request ("bookshelves for …")
  → codearena_find_assets      several queries, licence gate, score (sketchfab-mcp)
  → sketchfab_get_model_preview  look at the top candidates
  → the user approves the batch (model, author, licence, download size)
  → operator in terminal         npm --prefix sketchfab-mcp run approve -- <uid> <category>
  → sketchfab_download_model     assets-src/external/sketchfab/<uid>/source.glb + sketchfab.json, registry "downloaded"
  → codearena_process_asset      scripts/blender/import_external.py → scripts/assets/optimize-external.mjs
                                 public/assets/3d/external/<category>/<id>.glb, registry "optimized"
  → codearena_integrate_asset    src/features/world/config/external-placements.json, registry "integrated" + usedIn
  → checks                       typecheck, lint, tests, build, a look in the browser, draw calls per tier
```

Review each candidate's visual fit, actual preview and material response alongside licence, creator, triangles, texture count and resolution, bytes and permission. The score narrows the list. A model with missing evidence needs more review. Public detail records can lack archives, so the client consults the title search and accepts archive data only for a matching UID, creator and licence. A missing match blocks download. Only a self-contained GLB up to 64 MiB can be processed.

Set `$env:CODEARENA_ROOT = (Get-Location).Path` at the checkout root. After explicit batch approval, the operator must run the approval command once per model and category in a local terminal. Supported categories are furniture, interior, environment, vegetation, technology, props, buildings, characters and vehicles. Type `APPROVE` after checking the displayed terms. For ShareAlike the server and CLI must both opt in with `SKETCHFAB_ALLOWED_LICENSES=cc0,by,by-sa` and the operator must enter `APPROVE SHAREALIKE`. Keep the same licence on derivatives. Paid models remain disabled.

An approval binds the UID, category, creator, title, licence details, size and price for 15 minutes. Redemption is single-use, including a failed transfer. MCP cannot mint it. `sketchfab_request_download` checks available sizes without revealing signed URLs. `sketchfab_download_model` verifies eligibility again and uses the official authenticated API. Reuse existing registrations by UID.

Prefer `codearena_optimize_model`, then `codearena_inspect_blender_scene` with `job: {id, jobId}`, `codearena_render_preview` and `codearena_export_glb`. The original combined process tool still works. Call `codearena_integrate_asset` with an agreed district, x and z in metres. Defaults are ground level, zero yaw in radians, unit scale and solid collision. A bounds check protects district anchors. Check the full footprint, avatar spawn and entrance clearance manually. This updates the existing registry, placement list and derived credits. Duplicate anchors are rejected.

## Files

| Part | Path |
|---|---|
| MCP server, OAuth, gate, scoring | `sketchfab-mcp/` ([README](../../sketchfab-mcp/README.md)) |
| Registry (source, licence, attribution, numbers, status) | `src/three/loaders/external-assets.json`, typed and validated in `externalAssets.ts` |
| Originals | `assets-src/external/sketchfab/<uid>/source.glb` (git-ignored, re-downloadable by uid) and `sketchfab.json` (in git) |
| FBX originals | `scripts/blender/fbx_to_glb.py`: turns an FBX source into the GLB the pipeline reads, restating its Phong materials in PBR from a reviewable `materials.json` next to the original; `"atlas"` merges untextured materials into one palette material per group |
| Blender step | `scripts/blender/import_external.py`: removes cameras/lights/empties, applies transforms, joins static meshes, drops unused material slots, turns the model (`--yaw`, so its front faces +Z), scales (`--height`), origin at the bottom centre, optional decimation capped at 35% of the triangles |
| Optimiser | `scripts/assets/optimize-external.mjs`: dedup, prune (single-colour textures become factors), weld, textures to WebP at most 1024 px (2048 allowed), meshopt; `--lite-ratio` also writes `<id>-lite.glb` (meshoptimizer simplify, half-size textures) |
| Orchestrator | `npm run asset:external -- <id> [--height=<m>] [--max-faces=<n>] [--texture-size=1024] [--yaw=<deg>] [--lite-ratio=<r>] [--rig]` |
| Drivable cars | `--rig` runs `scripts/blender/prepare_vehicle.py` with the original's `rig.json`: separate wheel, door and steering-wheel nodes with real pivots, seat and floor probes, recorded as the registry's `rig` (see [VEHICLES.md](VEHICLES.md)) |
| Very detailed cars | `scripts/blender/condense_vehicle.py` with `condense.json`: sorts an author's file into nodes and materials and simplifies it before `--rig` (see [BLENDER_PREPARATION.md](../vehicles/BLENDER_PREPARATION.md)) |
| Tiers | High draws the main file; Low and Medium draw the lite copy when the registry lists one (`lite`) |
| Placement data | `src/features/world/config/external-placements.json` (`ExternalPlacement` in `externalPlacements.ts`) |
| Rendering | `src/three/external/ExternalProps.tsx`: one InstancedMesh per mesh of a model, the file's own materials, shared GLB through `useManagedGLTF`; `ExternalPlacements.tsx` streams each group with its district |
| Collision | `externalColliders()` from the measured size (boxes when square to the axes, circles otherwise), added to `buildCollisionWorld` |
| Credits | `/credits` (`src/pages/CreditsPage.tsx`), linked from the world info panel; lists every integrated model with author, licence and source |

## Rules

- Licences: `cc0` and `by` by default; `by-sa` only when opted in (then the optimised file is CC BY-SA too).
  NonCommercial, NoDerivatives, store licences and paid models never, with one recorded way out: when the project
  owner explicitly accepts one model's licence, its registry entry carries `licenseException` (slug, reason, who,
  when). The licence is still recorded as the author published it and shown on `/credits`; the exception covers
  only that slug on that entry. Current exceptions (CC BY-NC-SA): Captiva 2024, Tracker 2022, Monza 2023
  (see the [audit](../vehicles/VEHICLE_ASSET_AUDIT.md)) and the 2019 Chevrolet Malibu Premier (CC BY-NC-SA, see
  [VEHICLES.md](VEHICLES.md)).
- A model the owner downloaded from Sketchfab by hand is recorded the same way as a pipeline download: fresh model
  data and licence from the API, the original under `assets-src/external/sketchfab/<uid>/` (the archive as
  `source.zip`), and `sketchfab.json` saying who provided it.
- Never download the same uid twice; reuse what the registry has.
- Never remove a registry entry's source or attribution while its file is in use. The credits page reads them.
- Third-party files stay under `public/assets/3d/external/`; `MODEL_ASSETS` and its "library materials only" tests
  stay for CodeArena's own models.
- Originals are never written to; an existing optimised file is never overwritten.

## Earlier pipeline checks (2026-12-19)

- Live search: 360 results for five furniture needs, 347 unique, 47 rejected by the gate or the budget with reasons;
  three CC BY candidates per need shortlisted.
- Unauthenticated download request: refused with the setup instruction (Sketchfab answers 401).
- Blender + optimiser on a locally generated fixture (nested parents, wrong scale, 2048 px textures, unused slot):
  one mesh, 0.9 m tall, origin at the base, textures 1024 px WebP, 829 KB → 224 KB.
- The fixture placed three times on the plaza through `ExternalProps`: drawn with its textures, one request for the
  file; removed afterwards. No real Sketchfab model has been downloaded yet (no authorization).
