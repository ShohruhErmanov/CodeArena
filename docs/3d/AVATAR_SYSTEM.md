# Avatar System

## Player character (since 2026-12-21)

The player wears **"3D person"** by leandroluca404 (Sketchfab `798ed33384a640779139afad49e02294`, CC BY 4.0, a Ready
Player Me avatar; registry entry `3d-person-798ed3` in `src/three/loaders/external-assets.json`, credited on `/credits`
and in the world info panel). It came in through the Sketchfab pipeline; the original is kept in
`assets-src/external/sketchfab/798ed33384a640779139afad49e02294/`.

- **Build:** `scripts/blender/person_avatar.py` (headless Blender 4.5) removes a stray unparented sphere, parents every
  mesh under one empty `Person` (the single module `useDressedAvatar` wears) and authors the five clips the animator
  needs, since the download has none. `--lite` halves the meshes without shape keys (eyes, teeth and the morphing head
  stay full). Then `node scripts/assets/optimize-external.mjs <staged> public/assets/3d/external/characters/<file>.glb
  --texture-size=1024|512` (meshopt, WebP textures).
- **Rig:** 67-joint Mixamo-style skeleton (Hips, Spine, Spine1, Spine2, Neck, Head, Left/RightUpLeg, Leg, Foot,
  Left/RightArm, ForeArm, Hand, fingers). Measured: hips 1.019 m, head centre about 1.70 m, head top 1.857 m, leg 0.898 m.
- **Clips** (keyed with leg IK and baked): Walk authored at 1.3 m/s, 1.0 s cycle (120 steps a minute, heel strike to toe
  off, pelvis rotation and drop, arm counter-swing); Run at 3.5 m/s, 0.68 s cycle with a flight phase, forward lean and
  bent arms; Idle 8 s (breathing, weight shift); Jump 0.667 s; Land 0.4 s. The stance foot moves back at exactly the
  authored speed (checked frame by frame), and `clipTimeScale` scales playback with speed, so feet do not slide.
- **Arms and trunk** (fixed 2026-12-21 after review): the rest pose is an A-pose (upper arm 30° out, forearm further
  out and forward), so turning joints about fixed axes left the hands far from the body. `pose_arms` places each arm
  bone by direction and thumb side instead: upper arm 8° (walk) or 10° (run) from vertical, elbow bending forward,
  palm toward the thigh, fingers relaxed (a loose fist when running, elbow about 90°, hand from hip to chest height).
  The pelvis turns 4° (run 6°) and dips 2.5° (run 2°) but the spine takes both back, so the chest stays level.
  Measured on the baked clips: hand 0.23–0.24 m from the centre line when walking, chest roll within ±0.2°, chest
  sideways movement within ±3 mm, feet still planted at 1.30 and 3.57 m/s.
- **Movement** (`DEFAULT_CONTROLLER_CONFIG`): walk 1.6 m/s, run 4.2 m/s, acceleration 9 m/s², braking 12 m/s²,
  gravity 9.81 m/s², jump 3.3 m/s (0.55 m high, 0.67 s in the air = the Jump clip), air control 0.2, turn rate 10.
  Measured in the browser: 1.60 and 4.22 m/s, 0.53 m jump, 0.65 s airborne.
- **Customisation:** the model is textured, so `PLAYER_LOOK.customizable` is false: no wardrobe, no recolouring, and
  the customiser shows only the preview. The v3 files, wardrobe and their tests are kept; switching back means pointing
  `AVATAR_URLS` at `developerAvatar`/`developerAvatarLite` and setting `customizable` (and the heights in
  `PLAYER_LOOK`, `HEAD_HEIGHT`, `HIPS_ABOVE_ROOT`).
- **Cars:** `driverPose.ts` finds bones by either rig's names and turns the torso about the body's axes, so the
  driving posture and IK work on both rigs. The head stays under the Malibu's roof (hips + 0.838 m reclined < 1.40 m).
- **Caveat:** the GLB says "Ready Player Me"; the uploader licensed it CC BY 4.0 on Sketchfab. Ready Player Me's own
  avatar terms may also apply, so check them before commercial use.

## Asset (version 3, modular, 2026-12-15; not worn since 2026-12-21, kept)

Version 3 is the version 2 character cut into modules. Skeleton, clips, proportions and the default look are the same.

| File (`public/assets/3d/characters/`) | Content | Loaded |
|---|---|---|
| `developer-avatar-v3.glb` | `Body`, `Hair_crop`, `Top_hoodie`, `Watch_smart`, `Backpack_classic`, five clips | always |
| `avatar-wardrobe.glb` | `Hair_buzz`, `Hair_curls`, `Hair_bob`, `Hair_bun`, `Top_tee`, `Top_jacket`, `Glasses_round`, `Glasses_square` | only when one of them is chosen |

| `developer-avatar-lite.glb`, `avatar-wardrobe-lite.glb` | the same modules, joints and clips with 10,288 and 10,024 triangles | instead of the two above on the Low tier |

- Light version: `npm run asset:avatar-lite` builds it with the same script; the table `LITE` there sets the share of triangles each shape keeps. The buzz cut keeps all of them, because the scalp shows through a coarser shell. Optimise with `--drop-uv`.
- Source: `scripts/blender/developer_avatar_v3.py` → `assets-src/blender/developer-avatar-v3.blend`. It reuses the shapes, weights and clips of the version 2 scripts.
- Regenerate: `npm run asset:avatar-v3` (about 5 min) writes both files to `.cache/assets/`; then `npm run asset:optimize -- <staged> <new file>` for each.
- Occlusion is baked per module, only from shapes that are always there, so no shadow stays behind when the backpack or hood is gone.
- The neck reaches further down than in version 2, because a T-shirt does not hide it.
- `developer-avatar-v2.glb` is kept, but it has no modules, so the current code cannot dress it.

### Adding an item

1. Model it in `developer_avatar_v3.py`: a distance function, a line in `build_extras`, its neighbours for occlusion, its weights, and its module in `WARDROBE`.
2. Add the choice and the module name to `src/features/avatar/customization/wardrobe.ts`. The panel shows it from there.
3. Rebuild, optimise, `npm test`. A test fails if the files and the list differ.

## Version 2 (2026-12-15, kept)

| Property | Value |
|---|---|
| File | `public/assets/3d/characters/developer-avatar-v2.glb` (475,504 B, meshopt) |
| Source | `scripts/blender/developer_avatar_v2.py` (model), `developer_avatar_rig.py` (rig, clips, export), `lib/ca_sdf.py` (sculpting) → `assets-src/blender/developer-avatar-v2.blend` |
| Regenerate | `npm run asset:avatar-v2` writes `.cache/assets/developer-avatar-v2.glb` (about 2 min), then `npm run asset:optimize -- <staged> <new file>`. Nothing existing is overwritten |
| Review renders | `assets-src/blender/reference/developer-avatar-v2.png`, plus `-face`, `-extremes`, `-clips` and `-in-app` |
| Licence | Original work generated by these scripts. No third-party model or texture |
| Scale / origin | 1.804 m tall, origin between the feet at ground level, faces +Z in three.js |
| Geometry | One skinned mesh, 8 primitives, 23,880 triangles, no textures. One automatic UV layout per material slot, ready for later maps. Vertex colours hold occlusion, lips, eyes, rib knit and shoe panels, and multiply the slot colour |
| Materials | `CA_Avatar_Skin`, `_Hair`, `_Hoodie`, `_Pants`, `_Shoes`, `_Gear`, `_Accent` (emissive), plus the new `_Eyes` (not recoloured) |
| Rig | The 13 original bones with the same names and parents, plus the leaves `foot.L/R` and `hand.L/R` (17) |
| Skinning | Smooth, up to four joints per vertex, computed from the model's own shape. The arms are sculpted 40° from vertical so the armpits stay open |

Parts in the `.blend` are separate objects (head, hair, brows, eyes, hoodie, hands, watch, backpack, trousers, shoes). They are joined only for export.

The first avatar (`developer-avatar.glb`, `npm run asset:avatar`) is kept unchanged. To go back, change one path in `src/three/loaders/assetRegistry.ts` and the expectations in `tests/assets/phase2-assets.test.ts`.

## Clips

All five are skeletal, in place and sampled at 60 fps. Legs are solved so that a planted foot moves back at the ground speed.

| Clip | Length | Was | Loop | Content |
|---|---|---|---|---|
| Idle | 4.0 s | 2.0 s | yes | Breathing, weight shift, slow look around; feet do not move |
| Walk | 0.60 s | 1.0 s | yes | Heel strike, roll, toe-off; authored at 2.8 m/s |
| Run | 0.533 s | 0.6 s | yes | Flight phase, bent arms, forward lean; authored at 6.0 m/s |
| Jump | 0.5 s | 0.5 s | once (clamped) | Push-off, tuck, legs reach for the ground |
| Land | 0.4 s | 0.4 s | once (clamped) | Impact, then settles exactly into the first Idle frame |

Walk became shorter because a 1.0 s cycle at 2.8 m/s needs a 2.8 m stride, so the old feet slid. `CLIP_REFERENCE_SPEED` is unchanged.

Measured in Blender for sole points on the ground: Run drifts at most 0.007 m/s from ground speed; Walk 0.02 m/s on average and 0.41 m/s in the worst frame, during the foot roll. The controller plays 3.0 and 6.4 m/s through the time scale. `rig.foot_slide(clip, speed)` repeats the check.

## Runtime

```
DeveloperAvatar
 ├─ useManagedGLTF(AVATAR_URLS[…])   full or light file by quality tier; cached, ref-counted, Suspense
 ├─ useDressedAvatar                 chosen modules + colours; loads the wardrobe file when needed
 ├─ AvatarBody                       own skeleton and materials; merges the chosen modules into one mesh per material
 └─ AvatarAnimator(model, clips)     mixer + state machine; update(dt, sample) every frame
```

- **State machine (`animationStateMachine.ts`):** a pure function of grounded, speed, air time and landing timer, with hysteresis on each speed threshold (walk 0.35/0.18 m/s, run 4.6/3.9 m/s). It holds a state for at least 0.12 s, so the clip never flickers. A jump shows the air pose at once. A fall shows it only after 0.12 s airborne, so steps don't trigger it, and a moving landing may hand over to Walk after 0.1 s.
- **Cross-fades:** 0.06–0.25 s per target clip. `AvatarAnimator` sets the weights itself; they always add up to one, so an interrupted fade continues from the pose on screen. Walk and Run are locked to the same stride phase (0 = left heel down), so a new gait clip must keep that convention. Jump is stretched to the 0.65 s flight. Walk and Run playback scales with ground speed (0.7–1.35× and 0.8–1.25×).
- **Cleanup:** the mixer is stopped and its root uncached on unmount; material copies are disposed. Geometry stays with the shared cache until `useManagedGLTF` releases it.
- **Failure:** while loading, a translucent capsule of the same size is shown. If the GLB fails, a solid capsule appears, the panel shows "Avatar: Placeholder shown", and movement and the camera keep working. The placeholder has no skeleton, so no clip plays on it. If only the wardrobe file fails, the default pieces are worn and the panel says so.

## Customisation

Chosen in the Developer Tower panel (`AvatarCustomizer.tsx`), which has a preview that can be turned. Changes apply instantly, in the world too.

| Choice | Options | Stored |
|---|---|---|
| Outfit colours | Midnight, Terminal, Violet, Graphite (top, trousers, accent) | device, and server profile when signed in |
| Skin tone | five | device, and server profile when signed in |
| Hair | Textured crop, Buzz cut, Curls, Bob, Bun | device |
| Hair colour (and brows) | Espresso, Black, Brown, Copper, Blond, Silver | device |
| Top | Hoodie, T-shirt, Jacket | device |
| Glasses | None, Round, Square | device |
| Backpack, watch | on, off | device |

The server's avatar has only `outfit` and `skinTone`, and its DTO rejects anything else. So `avatarStore` keeps these two in `appearance`, the object the server sync sends, and the rest in `details`. Both are persisted locally under `codearena.avatar`. Storing details in the profile would need a backend change.

Persisted values are sanitised, so unknown ids from older versions fall back to the defaults.

## Limitations and next steps

- The light version is chosen by tier, not by distance: there is one avatar and the camera is always near it.
- Topology is an optimised triangle mesh, not hand-made quad loops. It deforms cleanly in the tested poses, but a facial rig would need a new head mesh.
- Arms raised far above shoulder height thin out at the shoulder. No clip goes there.
- No facial rig (no blinking or speech) and one body type. Trousers and shoes have one model each. Glasses have no lenses.
- Fingers move as one with the hand. Cloth and hair have no secondary motion.
- To add a clip, write a pose function in `developer_avatar_rig.py`, add it to `CLIPS`, `AVATAR_CLIPS` and `CLIP_SETTINGS`, and the GLB test enforces it.
