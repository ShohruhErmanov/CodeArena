# Character Controller

## Controls

| Action | Keyboard / mouse | Touch |
|---|---|---|
| Move | W A S D or arrow keys (camera-relative) | Joystick (bottom left), 12% dead zone |
| Sprint | Hold Shift | Lightning button (toggle) |
| Jump | Space | Arrow button |
| Enter building | E (or click "Enter" on the prompt) | Hand button (appears near a building) |
| Close panel | Esc, close button, or click outside | Close button or tap outside |
| Look around | Drag with any mouse button | Drag on the 3D view |
| Zoom | Mouse wheel, `+` / `-` (hold to go on), 1.2–12 m, persisted | `+` / `−` buttons, pinch |
| Camera view | C: close (2 m), standard (4 m), far (8 m) | – |
| Fast travel | "Travel" list in the info panel | Same |

Keys typed into inputs, textareas, selects or contenteditable elements are ignored, as are Ctrl/Cmd/Alt shortcuts. Every held key and the joystick are released on window blur and when the tab is hidden. Movement is disabled while a location panel is open.

## Architecture

```
keyboard / joystick / buttons ──▶ inputStore (vanilla Zustand, no React subscribers)
                                        │ consumeMovement() once per frame (edges consumed)
useFrame (CharacterSystem) ─ fixed 60 Hz steps ─▶ stepCharacter(state, input, cameraYaw, dt, world)
        │                                                   │ mutates CharacterState (runtime)
        ├─ interpolate between last two steps ─▶ player node position/rotation
        ├─ districtAt() ─▶ districtStore.setCurrent (only on change)
        ├─ findNearestInteractable() ─▶ interactionStore.setNearby (only on change)
        └─ interact edge + nearby ─▶ interactionStore.open(id)
```

- `stepCharacter` is pure apart from mutating the state you pass: no React, no three.js.
- Fixed steps make movement identical at 30, 60 or 144 Hz. Rendering interpolates between the last two steps, so motion stays smooth on high-refresh screens.
- A jump pressed on a frame with no simulation step is latched for the next step.

## Movement model (`DEFAULT_CONTROLLER_CONFIG`)

The current values are in `characterController.ts`: since 2026-12-21 walk 1.6 and run 4.2 m/s, since 2026-12-26 speeding up
6.5 and stopping 8 m/s². The first four rows below are the values of Phase 2.

| Parameter | Value | Purpose |
|---|---|---|
| walk / run speed | 3.0 / 6.4 m/s | |
| acceleration / deceleration | 24 / 30 m/s² | Smooth start and stop (walk speed in about 0.13 s) |
| air control | 35% | Steering while airborne |
| gravity / jump speed | 26 m/s² / 8.4 m/s | About 1.36 m jump height |
| coyote time / jump buffer / cooldown | 0.12 / 0.14 / 0.25 s | Forgiving, but no spam or double jump |
| radius | 0.35 m | Collision footprint |
| step height | 0.4 m | Steps onto the 0.3 m plaza deck and down without falling |
| landing threshold | 0.35 s airborne | Shorter hops don't play Land |

Velocity approaches its target along the difference vector, so diagonal input accelerates as fast as straight input. The model turns toward its velocity with exponential smoothing, and only while there is input.

## Collision (`physics/collision.ts`)

- Static colliders: buildings as boxes, or cylinders for round ones like the Coding Arena, plus every placeholder block. All come from `buildCollisionWorld(blockCount)`, from the same data the scene renders.
- The character is a circle in XZ, pushed out of each collider taller than `feet + stepHeight` (4 resolution passes, so corners resolve cleanly). Velocity into a wall is removed, so the character slides along it.
- Ground height comes from walkable discs (the plaza deck at 0.3 m); the default is 0.
- World bounds: ±150 m.

## Camera (`camera/followCamera.ts`, `components/ThirdPersonCamera.tsx`)

- Pivot 1.55 m above the feet. Pitch is clamped to −0.15…1.15 rad; distance to 1.2…12 m (`DEFAULT_FOLLOW_CAMERA`), starting at 4 m.
- Everything else about the zoom is in `camera/zoom.ts` (`ZOOM`: start, views, step, repeat, easing). Input only changes the wanted `followDistance` in `cameraStore`; `ThirdPersonCamera` eases to it per frame. Rooms have lower limits (`cameraReach`, `INDOOR`).
- Cars are separate: `VehicleCamera` keeps its own distance and limits, and what is pressed there never reaches the walking camera. After getting out the walking distance is the one chosen before.
- A ray from the pivot to the desired position, tested against the colliders' volumes, pulls the camera in front of buildings. It's then clamped above the ground plus 0.35 m. Outdoors 0.2 m of that gap (`padding`) also counts sideways, so a view along a wall does not cut into it. Below 2.2 m the near plane goes from 0.5 to 0.25 m.
- Follow rate is 10/s from 4 m on and rises to 28/s close up (the lag behind a runner must shrink with the distance), 28/s when obstructed (so it never shows a wall's inside), and 30/s under reduced motion. The look target eases more slowly vertically, so jumps don't jolt the view.
- When the camera takes over from tour mode, it starts from the current camera pose, so the switch eases instead of cutting.

## Drawn motion (`visual/`, `components/ContactShadow.tsx`)

These change only what is drawn. The simulation, collision and speeds never read them.

| Effect | Where | Behaviour |
|---|---|---|
| Step easing | `stepSmoothing.ts`, applied in `CharacterSystem` | The simulation snaps 0.3 m at the plaza edge; the drawn height eases over about 0.2 s |
| Paving height | `drawnHeight` in `world/config/worldLayout.ts` | Avenues (0.12 m) and Tech walkways (0.05 m) are not in the collision ground, so the avatar is drawn on top of them. New thin paving must be added to `surfaceLiftAt` |
| Foot lock | `avatar/animations/footLock.ts`, applied in `DeveloperAvatar` | The standing foot stays in place while the body turns, starts and stops; at rest a misplaced foot steps under the body ([HUMAN_GAIT.md](HUMAN_GAIT.md)) |
| Body lean | `bodyLean.ts`, applied in `DeveloperAvatar` | Up to 4° forward or back on starts and stops, up to 6.3° into turns, and the head looks up to 26° into the bend. Off in the air and under reduced motion |
| Contact shadow | `contactShadow.ts`, `ContactShadow` | Soft disc on the ground, one draw call, no texture. The only avatar shadow on Low. Shrinks in strength with height |
| Camera dissolve | `cameraFade.ts`, applied in `DeveloperAvatar` | When a wall pushes the camera closer than 0.9 m to the head, the avatar dissolves and is gone at 0.65 m. Its shader is compiled 1.5 s after the avatar starts |

In tour mode the avatar cuts to the standing pose.

## Known limitations

- Switching to the tour in the middle of a jump leaves the avatar in the air until walking resumes.

- Building tops aren't walkable. The only raised walkable surface is the plaza disc.
- No slopes and no dynamic bodies, by design (see the Rapier decision in `PHASE_2_IMPLEMENTATION.md`).
- Camera collision ignores the placeholder district labels and thin props (lamps), which the camera may pass through.
- Adaptive quality isn't frame-time based yet. In explore mode the Canvas renders continuously, so frame times are valid measurements there. A future sampler must run only while exploring, never in on-demand tour mode.
