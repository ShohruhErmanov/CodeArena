# Preparing the cars in Blender (2026-12-24, updated 2026-12-25)

Everything ran in headless Blender 4.5. The user's open Blender was not touched.

```
source.zip (unchanged) → original FBX/OBJ/GLB
  → scripts/blender/condense_vehicle.py + condense.json   split into loose parts, sort into nodes, restate materials,
                                                          mirror or cut what the spec names, simplify → source.glb, rig.json
  → npm run asset:external -- <id> --rig --lite-ratio=…   prepare_vehicle.py: pivots, seat and floor probes, size, origin
                                                          optimize-external.mjs: WebP, meshopt, the lite copy
  → public/assets/3d/external/vehicles/<id>.glb and <id>-lite.glb
```

`condense.json` beside each original is the reviewable record of every decision (roles, cuts, mirrored parts, removed parts).
The scripts never overwrite: delete an output before making it again.

**Editable sources:** `assets-src/blender/vehicles/<car>.blend`. **Renders** (four per car, a door open among them):
[Tahoe](previews/tahoe.jpg), [Traverse](previews/traverse.jpg), [Equinox](previews/equinox.jpg), [Onix](previews/onix.jpg),
[Cobalt](previews/cobalt.jpg), [Damas](previews/damas.jpg),
[Captiva](previews/captiva.jpg), [Tracker](previews/tracker.jpg), [Monza](previews/monza.jpg).

## Nodes and pivots

| Node | Pivot |
|---|---|
| `Body` | bottom centre of the car: exterior, cabin, glass, lamps |
| `Door_Driver` | the hinge |
| `Steering_Wheel` | the hub, with its axis fitted to the rim (`"fit": "rim"` in `rig.json` ignores paddles and a deep hub) |
| `Wheel_FL/FR/RL/RR` | the wheel's centre |

Lamps are materials (`lamp_head`, `lamp_tail`, `lamp_reverse`, `lamp_turn_l`, `lamp_turn_r`), not nodes. Collision shapes
and interaction points are data in `src/features/vehicles/config/vehicles.ts`, computed from the registry's measured `rig`:
no extra geometry is shipped. The app draws glass from the `glass_palette` material.

## Result

| Car | Full: triangles, size | Lite: triangles, size | Primitives |
|---|---|---|---|
| Tahoe | 103,905, 1.47 MB | 36,494, 753 KB | 27 |
| Traverse | 110,213, 1.43 MB | 42,112, 786 KB | 14 |
| Equinox | 103,301, 1.06 MB | 40,974, 569 KB | 14 |
| Onix | 107,853, 1.05 MB | 38,637, 538 KB | 13 |
| Cobalt | 103,986, 928 KB | 435 KB | 12 |
| Damas | 82,066, 663 KB | 30,036, 319 KB | 14 |
| Captiva | 104,200, 1.19 MB | 36,380, 610 KB | 14 |
| Tracker | 103,958, 1.22 MB | 36,628, 612 KB | 14 |
| Monza | 104,143, 1.19 MB | 36,088, 595 KB | 14 |

The windows of the Captiva and the Equinox are two sheets of glass; each is half as dark as other cars' single one, or the
cockpit view is too dim.

Some models are coloured from small colour charts: `charts` in `condense.json` reads each part's colour from them.

Only the driver's door opens; the others are part of the body.
