# Meridian · CodeArena city production log

## A · Inspection before authoring

The working tree on feat/assessment-authoring at 5586a2b includes external placement work. Preserve it. The isolated Blender instance has an empty active scene. Source files are modular. Browser placement, streaming and player controls live outside Blender. Before editing, copy assets-src/blender, public/assets/3d and src under .cache/review/backup. Use new filenames for exports.

The corrected baseline uses the actual DeveloperCityScene in a fixed-camera WebGL harness. Set the review camera after orbit control and before distance tests, then read renderer.info.render after rendering. High overview measured 92 calls and 230,334 submitted triangles. Low portrait plaza measured 34 and 51,953. The older Phase 0 figures used different views. The source inventory has 27 GLBs including archived models, eight detailed landmark roots, eight far nodes, six settings and the frontend learning kit. The streets have 10,208 triangles, detailed tower 13,836 and distant landmarks together 9,307. The avatar and wardrobe have separate full and lite models.

The street view shows two low pools, a thin canopy and a broad empty threshold. Window illumination stays peach even in the shade. A repeating belt of office blocks ends at a flat green horizon. From above the civic ring reads well, but the eight locations lose their identities at distance. The academy view intersects the foreground study structure. Use a second angle to check that entrance. The transparent market, arena fascia and planted hub have enough character to keep. Broad shadow passes and instanced detail are the main triangle costs to investigate.

## B · Priorities and layout

1. Protect the clear route from spawn (0,23) to the south tower door. Use the two existing pool bounds for a split orbital sculpture, inlaid navigation marks and human-scale lighting. Carry its arc into the tower crown.
2. Keep detailed and distant base models. Batch new facade pieces with the appropriate streamed district. Give the northeast a blue signal pattern, northwest a folded reading canopy, southwest a violet stadium halo, southeast long bronze garden ledges and south a series of striped market sails. Reuse the existing meters, south-facing doors, colliders and bilingual interface conventions.
3. Frame the edge of the existing street network with a second silhouette layer outside navigation. Change the light reflected in glass with the sky. Keep one shadow key and a single environment bake per change.
4. Measure identical views, recover any rendering overhead and check routes, model limits and controls before acceptance.

## C–F · What changed

[Paired WebGL views](meridian/comparison.jpg) · [Eight landmarks](meridian/landmarks.jpg) · [Design iterations](meridian/iteration.jpg) · [Blender preview](meridian/blender-plaza.png)

The editable master is [meridian.blend](../../assets-src/blender/meridian.blend). Blender 4.5.10 LTS ran through the MCP add-on in a separate offline factory profile. Status and scene queries preceded any writes. The active scene started with zero objects. MCP Python ran the repository kits and [the new authoring script](../../scripts/blender/meridian.py). The final scene has 23 top-level collections, 8,692 meshes, 81 live text objects, nine cameras, one sun and 18 packed 512×512 maps. The eight original landmark designs are present for alignment. In the app they still use their own near/far GLBs and material batching. The Blender master covers the architectural and street work. The app additionally places the avatar, block kit, street props and lesson neighborhood.

| District | Landmark and street work |
|---|---|
| Central Plaza | Two tilted rings rise out of the existing fountains. The compass and door brackets point north to Developer Tower. A diagonal frame joins three setbacks and terminates in a lit crown. Two MAP screens on the wayfinding posts open the existing map when tapped from the front within 14 m. |
| Tech | Innovation Hub has planted terrace reveals and a covered truss connection to Cloud Data Center. Radiator fins mark cooling bays. Open Source Lab has branching ribs and roof lanterns. Solar posts support two [charging benches](meridian/shelter.png) with cycle locking rails, a flower bed and flush slot drains. |
| Learning | Folded leaves and planting over Learning Academy, lighter fabric sails over the reading tables. The second canopy moved up to expose the sign and the third pass shortened the hedges. |
| Competition | A three-lobed roof halo, diagonal stays and violet fins above the Coding Arena gates. Keep the existing scoreboard, bleachers and desks. |
| Company | Garden belts, fine brass trims and rising blades finish Company HQ. A shade structure links the outdoor meeting pods. |
| Marketplace | Two striped canopies wrap the vaulted hall. Colored signs tie the stalls to the entrance. |

The perimeter has 68 distant bays with different heights and setbacks. Roads, sidewalks, crosswalks, traffic controls, signage, existing street tree and bench instances stay on their original layout. The new additions are static architecture. The bridge is not a traversable level. Jets and display bars are sculptural. Existing routes still govern what each building opens. No new business or gameplay features were added.

## G–H · Lighting and scale

[Three skies](meridian/skies.jpg) · [Portrait frames](meridian/portrait.jpg)

Use the sun, sunset or moon button beside the camera control. Its accessible label describes the next preset in English, Uzbek or Russian. The light follows the real time in Tashkent (`Asia/Tashkent`, `src/three/lighting/tashkentTime.ts`): day from 06:00, night from 18:00, each with a one-minute fade between the two presets. A sky chosen with the button stays until the next of those two moments or a page reload. The presets in `src/three/lighting/atmosphere.ts` share the dome direction, environment bake, exposure and shadow offset. Daylight uses a warm white key at 3.7 with exposure 1.08. Golden hour uses a low amber key at 4.1 with exposure 1.24. Night uses a cool key at 1.48 with exposure 1.32. Only night draws the star field. The gradient and sun use no downloaded sky images. AgX, one directional key, existing follow light and existing shadow sizes remain. The glazed surfaces now use deeper teal and lower emission for lit windows. The first sky hid distant buildings, so fog now runs from 86 to 410 m. These settings also affect shared preview materials and the default light used in avatar previews.

One metre per unit. Map Three (x,y,z) to Blender (x,−z,y). The 1.8 m player starts at (0,23) in plan. The 0.30 m deck, original posts, fountain footprints, spawn, navigation entries, district IDs and all eight interaction IDs are unchanged. Screen faces are small attachments on existing posts. Controller collision still uses the posts and pool outlines, not individual trim. The bridge soffit is at 6.52 m. Ray tests sample player lanes at heights of 0.52, 1.30 and 2.15 m.

## I–J · Runtime assets and regeneration

All seven static, Meshopt-compressed GLBs are in [public/assets/3d/meridian](../../public/assets/3d/meridian). No image or animation payloads are embedded. The client supplies the existing tiled material library, shared by name. These costs are per export, before instancing and render passes.

| GLB | Bytes | Triangles | Materials |
|---|---:|---:|---:|
| city-streets | 234416 | 12570 | 16 |
| setting-central-plaza | 191828 | 8242 | 15 |
| setting-tech | 218600 | 8783 | 21 |
| setting-learning | 162340 | 6141 | 15 |
| setting-competition | 180132 | 6602 | 16 |
| setting-company | 134764 | 4347 | 15 |
| setting-marketplace | 346540 | 15548 | 15 |

1. Use the isolated foundation MCP bootstrap from `scripts/blender/reference_mcp.py`. Verify the Blender PID, add-on status, empty scene and unset filepath. Never run against a working artist scene. In the isolated instance load `scripts/blender/meridian.py` with its real file path and invoke `build(Path(...))` with a new local staging directory. For shorter MCP requests run its steps separately. The function creates the folder. When stepping manually, create it first.
2. Inspect the saved copy and EEVEE render. The procedural source builds editable parts from the existing layout and landmark functions. Keep hand edits versioned separately. Runtime export evaluates the parts and joins by material. Keep Waterfront separate from City_Ground so position quantization stays local and the kerbs remain aligned.
3. For each staged file run `node scripts/assets/optimize-glb.mjs <raw.glb> <new.glb> --position-bits=16`. Use empty output locations. Tiled metre UVs intentionally extend beyond the unit square. Check the resulting dimensions, materials, bounds, GLTFLoader tests and WebGL captures before switching asset registry paths.
4. `assetRegistry.ts` selects the new version. The old build commands target the base files. Do not use those commands to publish Meridian. To compare the previous artwork use the retained environment/city-streets.glb and districts/setting-*.glb paths and the old atmosphere and library values. The source and model backup comparison verified 184 pre-existing files byte for byte.

## K–L · Performance and acceptance

[Camera vectors, paired counters and asset hashes](meridian/measurements.json)

The comparison harness rendered the app's ThreeDCanvas and DeveloperCityScene in tour mode. For each tier, visit the named views in order from overview on High and street on Medium and Low. Apply each camera after orbit control and before LOD, then capture after stable renderer counters. High and Medium used 1080×650 and Low used 390×780, all at DPR 1. Counters are WebGL submissions including shadow passes. All 23 matched daytime views had fewer calls and fewer submitted triangles. They reported 18 assets loaded and zero asset errors on both runs.

| View | Calls before → after | Triangles before → after |
|---|---:|---:|
| High overview | 92 → 79 | 230334 → 187752 |
| High street | 98 → 91 | 378103 → 280364 |
| High plaza | 88 → 83 | 355625 → 271961 |
| High tower | 92 → 82 | 322650 → 261552 |
| High Tech | 77 → 70 | 234505 → 201310 |
| Medium Tech | 58 → 51 | 183766 → 160135 |
| Low street | 34 → 32 | 54379 → 47826 |
| Low plaza | 34 → 33 | 51953 → 50981 |

The first pass cost 64,779 triangles at Low street. Single-segment furniture bevels, trimmed ring tessellation, simpler perimeter geometry, earlier block and tree LOD, shorter shadow reach and Low-only frustum checks for the combined far landmarks recovered the extra cost. The trade-off is earlier detail transitions. Paving stays visible. Asset loading, settings fallback, batching, disposal, 2D navigation and avatar animation remain in the existing systems.

- Browser checks covered WebGL 2, all five district travel buttons from the plaza, day → golden → night → day, walking west and north, jumping and landing, sprinting into the tower collision stop, E entry at Developer Tower, returning, 2D and 3D switching, and the fresh portrait toolbar. A centered click on an authored MAP screen switched the world store to 2D in the capture harness. An early duplicate React key was fixed. The browser still reports a Three.Clock deprecation warning.
- The original academy comparison camera intersects a foreground structure. The campus angle in the landmark sheet checks the sign and entry separately. The desktop and mobile shots are browser captures. The Blender review uses the daylight studio, not the runtime sky shader.
- Frontend Vitest ran 50 files with 417 passed and seven conditionally skipped. The lab-only test is skipped for the seven other buildings. Typecheck, lint over source and production build passed. Vite reported a large chunk warning. No backend or database task ran.
- No hardware FPS, GPU time, physical touchscreen, exhaustive route or camera clipping sweep was measured. Test on physical mobile hardware and review LOD transitions in play before broad deployment. The new geometry augments the existing street kit. The rails double as armrests. They are visual details with no bicycle simulation. No new interior routes were added. The contact sheets show the build just before the last shelter detail pass. The shelter close-up and paired metrics include those changes.
