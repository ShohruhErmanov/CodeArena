# Blender production pipeline

## Arcade landmarks, settings and city kits

Use `node scripts/assets/build-arcade.mjs developer-tower setting-central-plaza` for a fresh
isolated batch. The same command accepts any stem from the [Arcade inventory](ARCADE.md)
without its `arc-` prefix. Each process creates an editable source, camera, packed surface
references, Cycles PNG and raw GLB. Inspect the files under the printed review folder in
`.cache/assets/`. The runtime candidate is in its `packed/` subfolder. The command never publishes.
Keep the existing registry active until a reviewed replacement passes the asset tests.

## External models through the Desktop MCP server

See [registration and checks](CHATGPT_DESKTOP_MCP.md) and [selection policy](SKETCHFAB_PIPELINE.md). These external jobs have separate staging from first-party model generation.

- `codearena_blender_status` checks the 4.5 binary and optionally the configured mcp-for-blender bridge. The bridge uses STDIO to its installed executable and loopback port 9876 to the add-on. A compatible status and actual scene settings report are required. `codearena_inspect_blender_scene` without a job returns counts, engine, frame range, resolution and units. A disconnected add-on does not prevent background processing.
- Live access is read-only. The fixed Blender importer runs in a fresh background process with factory startup, automatic Python execution disabled, offline mode and four threads. Never point the importer at an open scene. Configure `BLENDER_PATH` with an absolute 4.5 executable if auto-detection fails.
- For a downloaded registry ID, use `codearena_optimize_model` with optional `heightMeters`, `maxTriangles` and `textureSize` (512, 1024 default or 2048). Inputs must be self-contained triangle GLBs. Limits include 64 MiB, two million triangles, 20,000 nodes and 64 images. These checks reduce load, but native decoders are not isolated by a system sandbox. Review provenance and avoid untrusted or unusually complex assets.
- Stages in `.cache/codearena-mcp/jobs/<jobId>/` contain a packed `model.blend`, `normalized.glb`, `preview.png`, Meshopt `runtime.glb` and `job.json`. Texture conversion uses WebP. Source hashes and settings deduplicate completed jobs. Keep the job directory until reviewed. Copy approved editable sources to approved storage if retention is needed.
- Blender has 180 seconds and compression 90 seconds within a 300-second writer deadline. A client can send cancellation and should accept progress notifications. Check existing files before retrying after any interruption. Do not remove a live writer lease.
- Inspect the stage, compare original and optimized budgets and look at the image before export. Decimation respects the existing lower ratio limit and may exceed the requested target. Check materials and scale in WebGL. The initial scene supports static instanced props. Avoid rigged or animated candidates for this renderer.
- Export checks the original and output signatures, compares triangle counts and refuses replacement. The public file is created exclusively. After integration verify the placement, streaming, collisions and /credits. The combined CLI uses the same pipeline, from `npm run asset:external -- <id>`.

## First-party workflow

The [MCP connection and scratch export](BLENDER_MCP_SETUP.md) are verified. [ASSET_PIPELINE.md](ASSET_PIPELINE.md) documents how the three current assets were generated. The existing npm asset commands write directly to the canonical GLB and Blender source paths. Keep those commands away from edited scenes and review candidates.

## Working commands (2026-12-15)

1. Author through MCP with `ca_lib` (`Kit`, `batch()`, `export_glb()`, `save_blend()`). One node per building, one primitive per library material.
2. Export to a staging folder, then `npm run asset:optimize -- <staged.glb> <new file.glb>`. It never overwrites a file.
3. In the app, apply the shared materials with `MaterialLibrary.applyTo(clone)`.

Both the optimiser and `ca_lib` refuse to write the three original models and sources. Replacements get new file names.

## 1. Establish provenance and isolate files

1. Record the starting Git revision and changes, registry key, source and output paths, SHA-256 digests, layout inputs and intended improvement. Record rights to every input. Use original work and keep external services disabled.
2. Identify the dedicated Blender instance through MCP. Check the open file and unsaved flag. Stop if another scene may be affected. Work from a versioned copy in the [review folder](ASSET_NAMING_CONVENTIONS.md). Start an empty dedicated file for a new kit.
3. Use Blender MCP for modelling, edits, previews, saving and export. For a missing tool capability, document the operation, reason, reviewed script and output paths. Run only that operation through Blender's supported Python mechanism within the connected workflow. A missing connection blocks production.

## 2. Build the editable master

* Use metric scale 1. World (x, y, z) corresponds to Blender (x, −z, y). Export once with Y up. World +Z faces Blender −Y. Keep a named ground reference outside the export selection.
* Use the [integration map](ASSET_INTEGRATION_MAP.md) for footprints and prompts. Keep the tower local to its base, the avatar's origin between its feet and Tech buildings in shared district world coordinates. Test transforms against the registry before detailing.
* Keep separate authoring, render, reference and export collections. Preserve editable modifiers and a rig rest pose. Evaluate static modifiers on export copies, remove accidental duplicates, inspect winding, merge unintended seams and test shading across bevels. Inspect enclosed solids for unintended open edges. Document deliberately open cards.
* Unwrap and inspect checker density, seams and mip gutters. Retain UVs in the export. Bake only details needed at operating distance. Use shared Principled materials, sRGB colour inputs and linear data maps. Keep recolourable avatar slots compatible with the appearance code.
* For the avatar, normalise influences, inspect the mesh at joint extremes, verify in-place actions and root transforms and check foot contact at the controller speeds. Keep deformation modifiers live. Test binding after Three.js sanitises bone names.

## 3. Stage an export

Save and reopen the candidate master. Confirm linked files resolve and record dimensions, material slots and clip ranges. Export only the required nodes, meshes, skin, actions, normals, UVs and required tangents. Exclude cameras, lights, collision guides, unused actions and hidden construction geometry. Embed image dependencies. Use a plain binary glTF reference first.

Compare candidate LODs from the same cameras. Preserve anchors, silhouette and gameplay geometry. Keep separate nodes for buildings that tests or interactions address. Group static parts by material within those boundaries. Repeated street pieces share geometry and materials. Follow the [optimisation guidance](ASSET_OPTIMIZATION_GUIDELINES.md) before considering compression.

## 4. Validate before promotion

| Gate | Evidence |
|---|---|
| Blender | Reopen the source, check missing files, mesh errors, UVs, orientation, transforms, material slots and deformation. Render a scale view and the prescribed [review views](WORLD_STYLE_GUIDE.md). |
| GLB | Inspect header, accessors, references and extensions. Parse through Three.js. Compare transformed bounds, triangles, nodes, material names, texture sizes, skin, clips and animation playback. Verify textured candidates with a browser decoder. |
| Integration | Load the candidate in an isolated preview. Exercise lazy loading, errors, retry, release, camera, controls, prompts, district travel, tour and SVG fallback. Check requests and console. Keep all route and state contracts. |
| Performance | Record tier, viewport, DPR, renderer, requests, bytes, draws, triangles, memory and frame-time distribution before and after. Check unloading after repeated visits. |
| Release | Record tests, differences, limitations, preview locations and digests in [acceptance](3D_ACCEPTANCE_REPORT.md). Promote one validated asset at a time only with the prior source and GLB recoverable. Repeat tests at the canonical URL. |

If any gate fails, retain the shipped path and log the failure against the candidate. A successful generator report or a small file alone cannot establish visual quality.
