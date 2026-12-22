# Arcade · six districts at pedestrian scale

## Survey and design brief

Baseline 2c42055 on feat/assessment-authoring includes Meridian, the practice city, the external asset system and city birds. Before editing, only package-lock.json and sketchfab-mcp/.env.example were dirty. Both stay untouched. No AGENTS.md found. Preserve the city and feature contracts in [the map](ASSET_INTEGRATION_MAP.md). Live MCP status and scene queries failed with connection refused on loopback 9876. Use Blender 4.5.10 LTS in isolated background processes. No third-party downloads.

[Meridian](MERIDIAN_CITY.md) already provides set-back terraces, an orbital fountain, seating, courts, market stalls and a skyline. In the current WebGL views glass reads as alternating pale rectangles, the tower lobby lacks a deep reveal, the campus wings merge with the background, and large courts have little pedestrian-scale detail. The orbit, the tower and the landscaped civic deck should remain the first things a visitor sees.

## Build sequence and constraints

1. Use the existing fixed camera review, 1080 × 650 at DPR 1, Low portrait at 390 × 780. Current High overview 79 calls / 187,752 triangles, plaza 83 / 271,961. Aim to stay within 5 calls and 10% of the same view, leave Low shadows off and retain adaptive quality. Desktop goal 60 Hz on capable hardware, never infer device performance from software WebGL.
2. Author one asset per isolated job. HERO façades follow the existing local footprint and south door. STANDARD streetscape assemblies use the district JSON in world metres. PROPS reuse the city kit and the existing instance batches. Blender north +Y maps to Three −Z. Keep existing collision bases and avoid new ground obstructions.
3. Plaza — pair a champagne-metal solar instrument with the fountain and add shaded tower galleries. Tech — staggered solar blades at Innovation, blue switching banks at Cloud and folded timber screens at the Lab.
4. Learning — a fan of exposed rafters, named technology bays for the existing practice curriculum and a study court. Competition — fluted stadium shell and radial paving. Company — bronze sky loggias, a garden and an executive entrance. Marketplace — vaulted ribs, artisan displays and a stitched approach.
5. Use charcoal, satin metal, warm timber and pale ceramic for the structural layers. Reserve accent colours for orientation and fine reveals. Preserve the library's metre UVs, profile-dependent surfaces, single shadow key, sky reflections and fog. Keep hero detail under existing LOD control.
6. Validate each batch with Blender previews, Meshopt round trips and GLTFLoader. Compare camera pairs, verify paths, controls and asset budgets, run frontend and integration checks separately. Publish only to new paths. Existing sources and GLBs remain available for rollback.


## Source and delivery

[Before and after · Meridian left, Arcade right](arcade/districts.jpg) · [Lighting](arcade/light.jpg) · [Arrival views](arcade/travel.jpg) · [Eight doors](arcade/doors.jpg) · [Mobile layout and fallback](arcade/mobile.png)

The 16 editable sources live in [assets-src/blender/arcade](../../assets-src/blender/arcade). Append .blend to the stem. Append .glb for the [runtime path](../../public/assets/3d/arcade). Select a name for its Cycles assembly render. District renders isolate trim, fixtures and paving. They intentionally omit other loaded assets such as walls and streets. Judge alignment in the WebGL pairs. Dimensions are axis-aligned east–west × north–south × height in metres, rounded to 1 cm. For kits these are the combined limits with every piece at its individual origin.

| Model | Extents (m) | Bytes | Triangles | Materials | Nodes |
|---|---|---:|---:|---:|---:|
| [arc-developer-tower](arcade/arc-developer-tower.png) | 20.00 × 20.00 × 63.00 | 414656 | 15132 | 20 | 1 |
| [arc-setting-central-plaza](arcade/arc-setting-central-plaza.png) | 37.16 × 40.88 × 62.75 | 217132 | 9338 | 15 | 1 |
| [arc-innovation-hub](arcade/arc-innovation-hub.png) | 20.00 × 14.60 × 23.90 | 239948 | 8768 | 22 | 1 |
| [arc-cloud-data-center](arcade/arc-cloud-data-center.png) | 16.52 × 24.56 × 12.00 | 223248 | 9998 | 12 | 1 |
| [arc-open-source-lab](arcade/arc-open-source-lab.png) | 18.78 × 18.38 × 15.82 | 128208 | 4756 | 15 | 1 |
| [arc-setting-tech](arcade/arc-setting-tech.png) | 69.90 × 62.83 × 23.62 | 226924 | 9143 | 21 | 2 |
| [arc-learning-academy](arcade/arc-learning-academy.png) | 22.34 × 16.58 × 14.06 | 203348 | 8616 | 20 | 1 |
| [arc-coding-arena](arcade/arc-coding-arena.png) | 26.26 × 26.12 × 11.98 | 232824 | 9078 | 15 | 1 |
| [arc-setting-competition](arcade/arc-setting-competition.png) | 30.36 × 40.26 × 12.68 | 183512 | 6776 | 16 | 2 |
| [arc-setting-learning](arcade/arc-setting-learning.png) | 59.30 × 19.70 × 8.06 | 170908 | 6451 | 16 | 2 |
| [arc-developer-marketplace](arcade/arc-developer-marketplace.png) | 16.14 × 12.32 × 7.97 | 166508 | 6722 | 17 | 1 |
| [arc-setting-marketplace](arcade/arc-setting-marketplace.png) | 31.60 × 54.96 × 7.21 | 366468 | 16316 | 15 | 2 |
| [arc-company-hq](arcade/arc-company-hq.png) | 16.50 × 16.60 × 30.00 | 258888 | 11496 | 19 | 1 |
| [arc-setting-company](arcade/arc-setting-company.png) | 42.07 × 52.46 × 30.99 | 162880 | 5595 | 15 | 2 |
| [arc-building-kit](arcade/arc-building-kit.png) | 11.00 × 11.00 × 5.74 | 356896 | 12264 | 11 | 29 |
| [arc-street-props](arcade/arc-street-props.png) | 5.12 × 4.81 × 7.04 | 225668 | 5474 | 10 | 13 |

Total 3,778,016 bytes and 145,923 triangles counted once per file. These figures exclude repeated instance draws, LOD substitution and shadow passes. The exports are static. No embedded images, rig changes or new texture requests. Loader materials come from the shared library. The existing avatar and its clips, bird system, far skyline, street network, 2D map and practice buildings are reused.

### Reproduction and design decisions

- Run the batch command in [the pipeline](BLENDER_PIPELINE.md). The entry point is scripts/blender/arcade.py. arcade_heroes.py adds louvres, tower pinstripes, server banks, gable trusses, exhibition panels, shading and the stadium skin. arcade_courts.py handles district inlays, the two solar dials, collaboration furniture, greenery and pennants. arcade_kit.py lays out instancing masters for editing. Blender keeps the contact sheet arrangement. The GLB removes that offset.
- Reuse the configurable placement data in buildings.ts, tech-district.layout.json, district-settings.layout.json and streetProps.ts under src/features/world/config. No new interaction IDs. The four named study bays are signage, not new playable rooms. The original practice city still owns its learning plots. The tower stays at the origin in Central Plaza. The other three computing landmarks stay in Tech.
- Geometry is batched by the original Kit contract and loaded through assetRegistry.ts and useManagedGLTF. The detailed, distant and instanced paths retain their existing reach, shadow limits and release behaviour. Palette changes tune aqua glazing, bronze interior reflections and planting. The three lighting presets keep a single shadow key, existing sky bake and AgX. No new real-time light passes.
- Changes after inspection included correcting the study sail lining, removing redundant reverse leaf triangles in the business hedges, pulling the lab screen inside pedestrian clearance, resetting kit pivots and trimming executive sunshades to the original file limit.
- All 16 sources reopened using Blender 4.5.10 LTS with scripts disabled. [Source inspection](arcade/sources.json) records camera-equipped metric scenes and no missing file textures. Mesh validation ran on the export batches. GLTFLoader and MeshoptDecoder loaded all 16 files with UVs, normals and named materials. A second plaza build produced the same 217,132 bytes in size and identical positions, indices and normals. Decoded UVs differed by up to 1.79e−7. Compare geometry rather than binary hashes across Blender runs.

## Browser measurements

[Raw frame samples](arcade/webgl.json) and [travel checks](arcade/travel.json) were collected on Windows with headless Chrome using SwiftShader. The developer review harness mounted DeveloperCityScene in ThreeDCanvas, fixed the tour camera, disabled motion, waited for stable draw counts and captured the framebuffer. Each sample recorded the renderer counts after drawing. The data covers 24 matched camera pairs, an extra Academy angle and six sunset/night views. All 55 captures reported 18 loaded registry entries and zero asset errors. Three.js emitted its existing Clock deprecation warning.

| Matched view | Calls before → after | Triangles before → after | Textures before → after |
|---|---:|---:|---:|
| High overview | 79 → 79 | 187,752 → 194,284 | 43 → 43 |
| High plaza | 83 → 83 | 271,961 → 284,301 | 43 → 43 |
| Medium plaza | 55 → 55 | 204,250 → 210,846 | 43 → 43 |
| Low plaza | 33 → 33 | 50,981 → 53,409 | 29 → 29 |

All 24 pairs kept their draw counts. Submitted triangles rose 2.6–6.7% within the review budget. For the first High view, time to the settled capture rose from 15.85 to 24.19 seconds and sampled throughput fell from 2.2 to 1.6 frames/s. This includes dev-server startup, compilation and the settling interval. CPU contention varied during other tests. These short software samples cannot establish hardware frame rate or isolate asset loading. GPU byte usage and actual mobile hardware remain unmeasured. Repeat on the target GPU before performance sign-off.

The portrait exercise used the actual travel store, movement input, controller and follow camera. Each arrival waited for the district to load and for more than 1 m of joystick travel. The three Tech runs share a spawn. Each test then positioned the avatar at the specific registered entrance and sent KeyE through the input store. All eight nearby and open IDs matched. It did not walk every connecting street. The separate 390 × 810 app viewport showed the avatar and, with WebGL disabled, the six-district map. Physical touch gestures were not exercised. The original Academy diagonal camera crosses a foreground structure, so the additional campus camera verifies its sign and entrance.

## Verification and open issues

| Check | Outcome |
|---|---|
| Frontend Vitest, 58 files | 556 passed, 7 skipped. Node 26.15.1 with NODE_OPTIONS=--no-experimental-webstorage and two workers. Hook and test limits raised to 60 s for the shared host. |
| TypeScript, frontend build | Both passed. All 16 delivery GLBs matched the built files byte for byte. Vite warned about chunks larger than 1,400 kB, including the existing JSX compiler worker. |
| ESLint | Passed with the local .cache directory excluded. |
| Asset coverage | 17 new payload tests and 24 new controller tests across all three quality profiles. The latter simulate movement, jump, landing, collision and prompt discovery at each landmark. |
| Sketchfab MCP | 33 passed outside the filesystem sandbox. The sandbox initially denied the temporary hard-link fixture. No provider downloads. |
| Backend unit | Serial retry with a 60 s timeout passed 666 of 667. The remaining assertion in backend/test/unit/practice-js-grader.test.ts line 33 expects /node_modules/ in a native Windows path. |
| Backend integration | Two full runs, each 140 passed and 18 failed. Seven JavaScript and eleven React Practice failures include HTTP 503 responses and missing grading results. Root cause unconfirmed. Dedicated codearena_test database only. No backend source or schema edits. |
| Release status | Visual assets integrated locally. Full release approval remains pending Practice test resolution and device profiling. No baseline backend run was taken before the art pass, so these failures cannot be classified as pre-existing from this run. |

No new indoor navigation, parking facilities or additional practice challenges were introduced. Existing circulation, furniture placements, street markings and the frontend lesson neighbourhood remain in place. Browser samples cover the standard arrival routes, close-ups and overview, not every camera angle. Hardware touch controls, sustained 60 FPS, GPU memory and physical device QA remain open.

