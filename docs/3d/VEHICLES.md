# Vehicles: two Sketchfab cars in the Company district (2026-12-20)

Two cars the project owner downloaded from Sketchfab were added to the city through the external-asset pipeline
([SKETCHFAB_PIPELINE.md](SKETCHFAB_PIPELINE.md)). Both are parked on the north kerb of the `company-south` street,
facing west as right-hand traffic parks there. The project's own folder rule wins over the brief's
`public/assets/models/vehicles/`: third-party files live under `public/assets/3d/external/vehicles/`.

## 1. Asset audit

| | Gentra | Malibu |
|---|---|---|
| Archive (Downloads, unchanged) | `midnight-black-chevrolet-gentra-in-a-showroom.zip`, 16,367,472 B | `2019-chevrolet-malibu-premier.zip`, 39,346,214 B |
| Contents | `source/model.glb` (10,757,728 B) + the same 3 textures as JPEG | `source/FINAL_MODEL.zip` → `FINAL_MODEL.fbx` (36,720,304 B, 2024-11-15) + 15 DDS; plus 11 PNG copies |
| Sketchfab model | [c2ada660…](https://sketchfab.com/3d-models/midnight-black-chevrolet-gentra-in-a-showroom-c2ada660984b4bcd998b28121496989a) | [507a7761…](https://sketchfab.com/3d-models/2019-chevrolet-malibu-premier-507a7761496748bb933cf7863f49a991) |
| Author | Aizen_Uchixa (made with Meshy, an AI tool, per the author's description) | Ddiaz Design |
| Licence | CC BY 4.0 | CC BY-NC-SA 4.0 (see 8) |
| Meshes / materials | 1 / 1 | 136 meshes (149 objects with empties) / 25 materials |
| Triangles | 289,906 | 328,587 |
| Textures | 3 × 2048²: base colour, metallic-roughness, normal (the normal map is flat 128/127/255) | 15 DDS, 128² to 3072² (interior 3072²) |
| Size, pivot, front | 1.90 × 0.84 × 0.63 units, centred, front toward −X | 0.13 × 0.06 × 0.04 units, origin near the floor, front toward −Y |
| Animations, missing files | none, none | none, none |
| Showroom geometry | none in the file (car only) | none |

## 2. Processing

- **Gentra:** `process-external` with `--height=1.49` (4.515 m long like the real car), `--yaw=90`, decimation to
  35% (the pipeline's floor). Renders at 100%, 35%, 20% and 12% showed 35% indistinguishable from the original; 20%
  facets the hood and windscreen. The flat normal map was dropped by `prune` (it carried no relief).
- **Malibu:** `scripts/blender/fbx_to_glb.py` converted the FBX with
  `assets-src/external/sketchfab/507a7761…/materials.json`. The FBX import had given every material metallic 0.5,
  roughness 0.553, windows alpha 0 (invisible), alpha wired to textures without alpha and empty normal-map nodes.
  The map restates them (paint metallic 0.7 / roughness 0.28, chrome 1 / 0.12, rims 1 / 0.28, glass alpha 0.4,
  plastics, leather, fabric and tyres dielectric). Eighteen untextured materials were merged into one palette
  material and the two glass materials into another (25 → 7 materials). Then `process-external` with
  `--height=1.477` (4.912 m long) and decimation to 35%.
- **Lite copies** for Low and Medium: meshoptimizer simplification to 34% with half-size textures.
- **Live Blender** stayed untouched (CLAUDE.md: read-only); every step ran in background Blender 4.5.

## 3–4. Files, sizes, triangles

| | Original | Runtime (High) | Lite (Low, Medium) |
|---|---|---|---|
| Gentra | 10.76 MB GLB, 289,906 tris | 1,910,436 B, 101,499 tris, 1 material, 2 × WebP 2048² | 769,424 B, 34,467 tris, WebP 1024² |
| Malibu | 36.7 MB FBX + DDS, 328,587 tris | 2,198,360 B, 115,005 tris, 7 materials, 10 WebP ≤ 1024² | 856,436 B, 39,150 tris |

Measured sizes: Gentra 2.00 × 4.515 × 1.49 m, Malibu 2.225 × 4.912 × 1.477 m (width includes the mirrors).

## 5. Materials

The Gentra keeps its single baked material. The Malibu's paint colour, chrome, glass, lights and interior come from
the author's values and textures; only the PBR terms above changed. The palette atlas holds the same colours,
metallic and roughness as the separate materials (checked by rendering both side by side). Dropped: faint bump maps
on leather, fabric, carpet and lamp materials.

## 6. Placement

| Asset | District | x | z | y | yaw | Collider |
|---|---|---|---|---|---|---|
| `midnight-black-chevrolet-gentra-in-a-sho-c2ada6` | company | 50 | 69.6 | 0.02 (road surface) | −π/2 | box 47.74–52.26 × 68.60–70.60, 1.51 m |
| `2019-chevrolet-malibu-premier-507a77` | company | 56.5 | 69.7 | 0.02 | −π/2 | box 54.04–58.96 × 68.59–70.81, 1.50 m |

The kerb is at z = 68.6. Both are clear of the spawn (0, 23), the plaza, the Company HQ forecourt and the
southern boulevard. The boulevard was rejected because it is pedestrian, under the market arch and the string lights.

## 7. Performance

Measured in the running app with the cars in view on the `company-south` street. Each figure is `renderer.info`
with the cars shown minus the same frame with them hidden.

| Tier | Draw calls | Triangles | Notes |
|---|---|---|---|
| Low | +9 | +74,640 | lite files, no shadows (scene 29 → 38 calls, 45,847 → 120,487 tris) |
| Medium | +9 | +74,640 | lite files (53 → 62 calls) |
| High | +17 | +436,022 | full files, drawn and cast into the shadow map (60 → 77 calls) |

Frame rate could not be judged: the browser pane was hidden and capped near 30–36 fps, where hiding the cars changed
nothing (31 vs 31, 36 vs 35). Before the Malibu's materials were merged, High showed 113 draw calls; the lite copies
cut Low/Medium from +101,499 triangles (Gentra alone) to +74,640 for both cars.

## 8. Licences and attribution

- Gentra: CC BY 4.0. Credit on `/credits` and in the registry's `attribution`.
- Malibu: the original by Ddiaz Design is **CC BY-NC-SA 4.0** (published 2024-11-15; the FBX in the archive carries
  the same date). Another account (`tangwang920`, model ffa9c3dc…, 2026-10-20) re-uploaded the identical model
  (same 330,697 faces and 181,151 vertices) labelled CC BY; that label is not relied on. The project owner explicitly
  asked to include it after being told this. The registry entry carries `licenseException` with the reason, and
  `/credits` shows the real licence. Obligations: credit the author, **no commercial use**, and share the modified
  model under CC BY-NC-SA. If CodeArena is used commercially, this model must be removed or licensed from the author.
  A CC BY alternative by the same author exists ("2016 Chevrolet Malibu 2.0 T Premier", fc07e847…, 38,222 faces).
- Both models show Chevrolet badges; the licences cover the models, not the trademark.

## 9. Tests

`npm run typecheck`, `npm run lint`, `npm test` (558 passed, 7 skipped, with `NODE_OPTIONS=--no-experimental-webstorage`
on Node 26), `npm run build`, `npm run mcp:test` (35 passed): all pass. New tests cover the licence exception (only for
its exact slug, with a reason and date), lite copies (path rule, URL choice) and the new processing options. In the
browser: both cars load with their textures, sit on the road at the right scale next to the avatar, colliders match,
the 2D map and `/credits` work, and the console has no errors.

## 10. Limitations

- No inspect-with-E interaction: the interaction system targets enterable buildings; a vehicle info panel would add a
  new kind of UI, which the brief allowed only if it fitted cleanly.
- Close up, the decimated Malibu shows slight shading seams on the front fenders; the lite copies show smudging that
  is not visible from a normal camera distance.
- High tier pays for full-detail shadow casting (about 216k shadow triangles).
- Not checked: a real phone, a 60 Hz frame-rate measurement.
