# Blender production pipeline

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
