# World Architecture (Phase 2)

Extends `3D_ARCHITECTURE.md` (Phase 1), whose layers and rules still apply.

## Modules

```
src/features/
  avatar/       types, customization (outfits, skin tones), stores (persisted appearance),
                animations (state machine, AvatarAnimator), components (DeveloperAvatar, PlaceholderAvatar)
  character/    controllers (stepCharacter), physics (collision), camera (followCamera, cameraStore),
                input (inputStore, keyboard, joystick, TouchControls), components (CharacterSystem,
                PlayerCharacter, ThirdPersonCamera, ExploreOverlay), runtime + runtimeStore
  locations/    registry (interactive locations), interactions (proximity, interactionStore),
                components (InteractionPrompt, LocationPanel)
  world/        config (districts, buildings, worldLayout, tech-district.layout.json, quality, locations),
                store (worldStore, districtStore), districts (TechDistrict, LandmarkBuildings, DistrictLabels),
                systems (CameraRig, DistrictStreaming, streaming), scenes, components (Phase 1 world)
src/three/lighting/  ShadowFollow, FollowLight, lightingConfig (new); SceneLighting (keyLightRef added)
src/lib/        storage (preference persistence), pointer (safe pointer capture)
```

## Single sources of truth

| Data | Defined in | Consumed by |
|---|---|---|
| District ids, bounds, entry points, stream radius | `world/config/districts.ts` | Streaming, district tracking, labels, 2D map, fast travel, info panel |
| Building footprints and heights | `world/config/buildings.ts` (Tech buildings read from `tech-district.layout.json`) | Colliders, camera ray, 2D map, interaction points, block exclusion, landmark meshes |
| Tech District geometry | `tech-district.layout.json` | Blender script **and** the app; a test checks GLB footprints against the registry |
| Placeholder blocks | `cityBlocksFor(count)` (`worldLayout.ts`) | 3D blocks, colliders, 2D map |
| Interactive locations | `locations/registry/locations.ts` | Proximity, prompt, panel |

## State

| Store | Kind | Contents | Update rate |
|---|---|---|---|
| `worldStore` (Phase 1) | Zustand | View mode, quality, renderer status, asset status, stats | Events, 1 Hz stats |
| `cameraStore` | Zustand, persisted (distance, sensitivity) | Explore/Tour mode, follow distance | User actions |
| `avatarStore` | Zustand, persisted | Appearance | User actions |
| `inputStore` | Vanilla Zustand, no React subscribers | Held keys, joystick, edges, enabled | Input events |
| `districtStore` | Zustand | Current district, streamed districts, travel request | Boundary crossings, 4 Hz streaming |
| `interactionStore` | Zustand | Nearby location, open panel | Enter/leave, open/close |
| `CharacterRuntime` | Plain mutable object (module singleton) | Position, velocity, yaw, timers, camera angles, current clip | Every frame (never React state) |

The runtime survives Canvas remounts (quality changes), so the player never respawns because of a settings change.

## Frame loop

| Mode | Frameloop | Who drives the camera |
|---|---|---|
| Explore (default) | `always`, set by `CharacterSystem` and restored on unmount | `ThirdPersonCamera` |
| Tour | `demand` (Phase 1) | `CameraRig` (camera-controls) |

## Lighting changes

- Hemisphere and ambient fill were raised for street-level readability; the environment intensity is now 1.0.
- `ShadowFollow` (explore, shadows on): a ±38 m shadow frustum centred on the player, snapped to shadow-map texels to stop edge shimmer. It restores the Phase 1 ±70 m frustum when you leave explore mode.
- `FollowLight` (explore): a 9 m-range fill light above the player, without shadows.
