# Company interiors · architecture

Written 2026-12-22 after inspecting the repository. Results are in [the test report](COMPANY_INTERIOR_TEST_REPORT.md).

## What the audit found

| Area | Finding | Consequence |
|---|---|---|
| Company buildings | Exactly one exists: `company-hq` in `src/features/world/config/buildings.ts` (16 × 16 m, 30 m, Company District, door on the south side). The other seven landmarks are not companies; filler blocks are anonymous. | "Every existing IT company building" is this one. The system is data-driven so that another needs a layout and a registry entry. |
| Company backend | No company table, model, endpoint, vacancy or application. Only the `COMPANY_OWNER` role exists. | No jobs, staff records or company figures are shown. Panels use the building's registry text and existing APIs (session, profile, projects, health). |
| Building model | One closed GLB with a painted lobby 2.4 m deep in front of a solid core. | A new shell is built from the same scripts: hollow for the podium and the first tower storey, plus a `closed` node that stands in until the interior is loaded. |
| Collision | Flat world: boxes and cylinders from the ground up, raised discs. | Optional `minY` on colliders, optional rectangular or sloped `surfaces`. Worlds without them behave as before. |
| Controller, camera | Fixed 60 Hz, `computeFollowCamera` accepts a config. | Reused unchanged; the interior passes its own world and a shorter camera config. |
| Interaction | `findNearestInteractable` → `interactionStore` → prompt → panel, input paused while a panel is open. | Reused. Interior objects are further interactables in the same store, not a second system. |
| Scripted body motion | Vehicles own the body during entry through `runtime.vehiclePose` and a loop at priority -1. | Doors use the same hand IK and the same hand-over. |
| Renderer | WebGL 2 (`WebGLRenderer`). No WebGPU path. | Nothing here claims or needs WebGPU. |
| 2D map | Uses `LocationPanel` through the location registry. | Unchanged: the HQ keeps its panel there and whenever the interior cannot be loaded. |
| Pedestrians | GPU-posed `BatchedMesh` with CC0 / CC BY characters. | Office staff use the same batch with a seated pose added. Credits stay. |

## Decision: a real interior in place

The rooms stand inside the building at true scale. There is no second scene and no teleport: the player walks through a
hinged door, the windows show the real city, and the lift cab carries the player through the floors. The costs are a
13.6 m wide floor plate and the need to open the shell.

## One plan, two readers

`src/features/company-interiors/data/company-hq.layout.json` holds floors, walls, doors, stairs, lift, furniture, staff and
interaction points with stable ids. Blender reads it to build and light the rooms; the app reads it for collision, doors,
furniture instances and interactions. A wall cannot be drawn in one place and block in another.

```
layout.json ──► company_interior.py ──► company-hq-interior.glb + lightmap
           └──► interiorPlan.ts ──► collision world, doors, lift, interactables, staff
office_kit.py ──► office-kit.glb (shared furniture, one copy per piece)
company_hq_shell.py ──► arc-company-hq-open.glb (shell + `closed` stand-in)
```

## Runtime

| File | Responsibility |
|---|---|
| `data/companies.ts` | Registry: company interior ↔ building id, assets, archetype, distances |
| `data/archetypes.ts` | Palettes and light for startup, enterprise, security and AI research interiors |
| `systems/interiorPlan.ts` | Parses a layout; walls, doors and furniture → colliders and surfaces |
| `systems/interiorMachine.ts` | Outside → approach → entering → inside → leaving; pure and tested |
| `systems/doors.ts`, `systems/lift.ts` | Hinged doors and the lift as state machines |
| `systems/interiorLoop.ts` | One frame: scripted walk, hand on the door, doors, lift, staff |
| `systems/interiorView.ts` | Draws shell, furniture and moving parts; the only place that touches three.js objects |
| `store.ts` | Low-frequency facts for React (phase, floor, load state) |
| `components/` | Scene component, overlay, panels, lift buttons |

Rules kept from the rest of the project: per-frame values never enter React state; progression and permissions stay on
the server; assets load on approach and are released on leaving.

## Permissions

A door may carry an access rule. It only decides whether a virtual door opens and uses the session the server returned.
It protects no data: everything behind a door is fetched from endpoints that check the session themselves.
