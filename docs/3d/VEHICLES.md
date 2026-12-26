# Vehicles: two Sketchfab cars in the Company district (2026-12-20)

> Since 2026-12-24 there are more cars (twelve on 2026-12-25), with lights, sound, new entry and exit and new controls. The current description is
> in [docs/vehicles/](../vehicles/VEHICLE_ARCHITECTURE.md). This page keeps the history of the first two cars.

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

**Far cars on Low (2026-12-23).** A parked car farther than `carDetailReach` (12 m, Low only) from the camera is drawn as
`FarCar` (`farCar.ts`): the lite model as it stands, one mesh per material, simplified with meshoptimizer (5 cm error,
texture place weighted 30, surface direction 0.5; `src/three/geometry/farVersion.ts`). Malibu 42,534 → 10,923 triangles
in 7 meshes, Gentra 35,720 → 7,148 in 2. Somebody in the car (or getting in) always gets the detailed, rigged model back.
At a lower texture weight the Gentra's baked paint showed white flecks; at 30 it does not, apart from a few specks at the
rear seen from 13 m. Measured on Low, the same frame with detailed and with far cars: the `company-south` street 13 m from
the cars 93 / 175,677 → 74 / 114,586; every room of Company Headquarters, which looks onto them, most 79 / 167,701 →
61 / 104,058, mean 101,234 → 85,020 triangles. Tests: `farCar.test.ts` and `tests/assets/vehicles.test.ts`.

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

# Driving (2026-12-21)

Both cars can be entered, driven and left. Everything below runs in explore mode; the 2D map and tour mode are unchanged.

## Asset preparation (Blender)

`scripts/blender/prepare_vehicle.py` (through `process-external --rig`) reads `assets-src/external/sketchfab/<uid>/rig.json`
and exports one GLB with separate nodes: `Body`, `Wheel_FL/FR/RL/RR`, `Door_Driver` and, for the Malibu, `Steering_Wheel`.
Wheels pivot at their centres, the door at its hinge, the steering wheel at its hub with its spin axis fitted to the rim.
Two ray probes measure the seat cushion and the cabin floor. The pivots, axes and probe heights go into the registry's
`rig` (three.js metres, front +Z, origin at the bottom centre). meshopt folds dequantisation into node transforms, so the
app mounts each part under a group at the registry pivot instead of rotating the node in place.

| | Malibu | Gentra |
|---|---|---|
| Source of the parts | the author's FBX objects, by name (wheels: rim, tyre, cap, emblem; door: skin, card, glass, handle, mirror…; steering wheel: loose parts of the dashboard meshes inside a 0.2 m sphere at the hub) | one AI-made shell cut by region: wheels by cylinders at the measured contacts, the door by an outline that follows the window line and pillars |
| Wheel radius, wheelbase | 0.346 m, 2.85 m | 0.318 m, 2.64 m |
| Door hinge (car frame) | (0.90, 0.70, 0.93), opens −62° | (0.86, 0.70, 0.88), opens −62° |
| Steering wheel | pivot (0.384, 0.877, 0.607), axis (0, 0.33, −0.94), Ø 0.38 m | none in the model: a virtual one at (0.37, 0.88, 0.50) for the hands |
| Seat / floor probes | 0.533 m / 0.318 m (measured) | none (no cabin): 0.52 m / 0.30 m assumed |
| Runtime | 2.30 MB, 125,006 tris, 20 primitives; lite 0.91 MB, 42,534 tris | 1.92 MB, 98,928 tris, 7 primitives; lite 0.81 MB, 35,720 tris |
| Added geometry | none | dark wheel-arch liners (the shell has no wheel wells) |

## Code (`src/features/vehicles/`)

| Part | File |
|---|---|
| Per-car spec (anchors from the rig, seat offsets, tuning) | `config/vehicles.ts` |
| Physics: bicycle steering limited by tyre grip, engine/brake/reverse/handbrake, drag, body pitch and roll, footprint collision with the character's `resolveCircle` | `physics/vehiclePhysics.ts` |
| State machine (on foot → entering → seated → exiting), door states, camera cycle, entry/exit keyframes | `state/vehicleMachine.ts` |
| Runtimes kept across canvas remounts, moving footprint colliders, car matrices | `runtime.ts` |
| Frame loop at a fixed 60 Hz (prompt, approach, choreography, driving, HUD publishing) | `systems/vehicleLoop.ts`, mounted by `components/VehicleSystem.tsx` |
| Driver posture: torso, neck and head turns plus two-bone IK for both legs and arms, applied after the avatar's clip | `avatar/driverPose.ts`, called from `DeveloperAvatar` |
| Models (lite on Low/Medium), camera modes, DOM prompt/HUD/notices/touch controls | `components/Vehicles.tsx`, `VehicleCamera.tsx`, `VehicleOverlay.tsx` |
| Texts (en/uz/ru) | `src/i18n/messages/vehicles.ts` |

Existing systems reused: the input store (new keys C and R; touch buttons press the same key codes), the collision
world (cars add four moving cylinders each; static placements skip drivable cars), `computeFollowCamera` for the chase
camera, the camera fade (the avatar fades when the cockpit camera is at its head), district streaming.

### States

```
on foot ──E at the driver's door──▶ entering (walk to the door spot → 3.5 s choreography) ──▶ seated
   ▲                                                                                           │ E, ≤ 0.6 m/s, door spot clear
   └──────────────────────────────── exiting (2.6 s choreography) ◀───────────────────────────┘
door: closed → opening → open → closing → closed        camera: chase → cockpit (Malibu) → cinematic → chase
```

Refusals show a notice: moving ("Stop the vehicle before exiting."), blocked (no room beside the door), busy, airborne.
Presses made while getting in or out are dropped, so mashing E cannot throw the driver straight out again.

### Entry and exit

The door moves only with a hand on it (its angle is a channel of the choreography and the hand's IK target rides on
the moving door). Getting in: the avatar walks to a spot behind the door's rear edge, steps up to the closed door,
pulls the outer handle with the left hand, lets go and steps back before the door swings past, turns into the
opening, puts the inboard (right) leg in, sits down ducking under the roof line, brings the left leg in, leans out,
takes the door's inner pull grip as the door comes back, pulls it shut and takes the wheel. Getting out: the left
hand pushes the door open from the grip, legs out, stand up through the opening, walk round the end of the open door
to its outer side, put the right hand on the window frame and walk the door shut along its arc, letting go for the
last stretch. Measured in the browser, the hand stays within 1–5 cm of the handle or frame it holds (mean 1–3 mm). The avatar has no sitting or car clips, so the posture is procedural on top of Idle: legs and
arms by IK toward pedals, wheel rim (hands follow the wheel up to ±63°) and handle; spine, chest, neck and head by turns.

### Controls

| Input | Action |
|---|---|
| W / S | accelerate / brake, then reverse after 0.25 s at a standstill |
| A / D | steer |
| Space | handbrake (hold) |
| C | camera: chase, cockpit (Malibu only), cinematic |
| R | back to the last spot where the car touched nothing for a second |
| E | get in / get out |
| Touch | steer buttons, accelerate, brake/reverse, handbrake, and camera / reset / get-out buttons |

Tuning: Gentra 4.2 m/s² pull, grip 7 m/s²; Malibu 4.8 m/s², grip 6.8 m/s²; both settle near 80 km/h with drag.
Full-lock turning circle about 5 m (radius). Body roll and pitch stay within 3–4°. Turning goes through the car's yaw
inertia (response 6.5/s Gentra, 5.5/s Malibu) with an understeer gradient (0.0016 / 0.0019 s²/m²), and the hands turn
the wheel more slowly at speed, so turns build up and unwind instead of snapping.

Drawing: the physics steps at a fixed 60 Hz; the car, the driver's body and the cameras use the pose interpolated
between the last two steps. Without it a car at speed moved in uneven jumps (measured: per-frame speed varied by
110% at 130 fps; interpolated, 22%). The cockpit camera rides rigidly on the body once a mode switch has eased in
(a damped eye fell behind the seat at speed), with a smooth road shake instead of per-frame noise.

Seat: hips on the measured cushion, 17° recline, moved toward the wheel; the head top sits at about 1.39 m against
the Malibu's measured inner roof of 1.425 m (it used to stick out through the glass roof), and both hands still hold
the rim (mean 2 cm from the 9 and 3 o'clock points).

## Cars of the dealerships (2026-12-24)

The BMW and Mercedes-Benz cars sold by the dealerships (`DEALERSHIPS.md`) drive with the same physics, states and cameras. `config/ownedCars.ts` works out
each specification from `ownedCarRigs.json`, which `npm run asset:owned-cars` writes together with the models. The Chevrolets
for sale use the specification of the same model in the city. All bought cars are in the world at once, each under the id `owned:<code>`
(`setOwnedCar`), and stay where they were left (`garage/ownedCar.ts`, `DEALERSHIPS.md`); `authorize` asks the server before anybody gets in. Doors and cabin of the BMW and Mercedes-Benz cars are part of the
body (`sealed`): the driver reaches for the handle and is not drawn while in the car, and there is no cockpit camera.

## On the screen (2026-12-25)

The mini-map is the main thing at the bottom, so a car adds as little as it can (`VehicleOverlay.tsx`):

- on foot: only `<name> [E] Get in` at the driver's door; seated: the speed, bottom right (on phones above the pedals);
  `R` and the handbrake sign only while they apply. Getting out has no button on a computer: E, as before;
- the keys E, C, R and Space are shown for six seconds after getting in, then never cover the road;
- a click on the mini-map opens the full map, also at the wheel; the garage is reached from there or from a dealership's staff;
- phones keep every control: steering left, pedals right, camera / reset / get out above the pedals.

Where prompts and corner buttons may stand is decided in `src/features/world/map/corner.ts`, for all of them.

## Verification

- Unit tests: physics (smooth acceleration, progressive braking, delayed reverse, coasting to rest, grip-limited steering,
  wall impact and backing away, own collider ignored, frame-rate independence), state machine and door, choreography
  continuity, IK, input mapping, the frame loop end to end (prompt, entry with door, E mashing, refused exit while
  moving, exit beside the door, C and R), and the GLB node structure (`tests/assets/vehicles.test.ts`).
- In the browser: prompt at the Malibu's driver door; entry with the door opening and the legs going in; chase, cockpit
  (steering wheel, cluster, screen visible) and cinematic cameras; HUD in Uzbek; the "stop first" notice; exit with the
  door; walking afterwards; Gentra entry. Screens in this conversation.

Draw calls and triangles with both parked cars in view (cars shown minus hidden, same frame):

| Tier | Draw calls | Triangles |
|---|---|---|
| Low | 39 → 66 (+27) | +75,896 |
| Medium | 67 → 95 (+28) | +78,262 |
| High | 82 → 137 (+55, with shadows) | +447,880 |

## Limitations

- No sitting or car-entry clips exist on the avatar: the motion is procedural IK and keyframes, convincing at play
  distance but not motion-captured. The feet do not press pedals and there is no hand-over-hand steering.
- In the cockpit the avatar fades out (the existing camera fade), so the driver's own hands are not seen there.
- The avatar's arms are short for its size: to reach the open door from the seat it leans out noticeably.
- The Gentra has no cabin: no cockpit camera, a virtual steering wheel, and its cut door edge is ragged.
- Splitting the cars into parts raised draw calls (above); merging the Malibu's wheel materials would cut about 8.
- Cars may drive on lawns and pavements; they stop at buildings, props, other cars and the raised plaza.
- Frame rate in the browser pane could not be measured (the pane ran at about 2 fps here); no real phone or 60 Hz test.
