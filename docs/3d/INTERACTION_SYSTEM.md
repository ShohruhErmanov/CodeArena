# Interaction System

## Registry (`src/features/locations/registry/locations.ts`)

Interactive buildings are data, not code. Each `InteractiveLocation` has `id`, `name`, `summary` (prompt line), `description`, `districtId`, `buildingId`, `point` (x, z in front of the entrance, derived from the building footprint), `radius`, `panel` kind, `features` and, for previews, `plannedPhase`.

| Location | District | Panel | Opens |
|---|---|---|---|
| Developer Tower | Central Plaza | `developer-tower` | Working avatar customisation with a live preview (hair, hair colour, skin tone, glasses, top, outfit colours, backpack, watch; persisted) and the career ladder (Intern → Principal Engineer, marked as coming with accounts) |
| Innovation Hub | Tech | `district-info` | What the building offers |
| Cloud Data Center | Tech | `district-info` | What the building offers |
| Open Source Lab | Tech | `district-info` | What the building offers |
| Learning Academy | Learning | `preview` | Planned features + "opens in Phase 3" |
| Coding Arena | Competition | `preview` | Phase 4 |
| Company Headquarters | Company | `preview` | Phase 5 |
| Developer Marketplace | Marketplace | `preview` | Phase 6 |

Add a location by appending a record. Proximity, the prompt, the E key, the touch button and the panel work without new code. A new panel kind needs one branch in `LocationPanel`.

## Flow

```
CharacterSystem (every frame)
  findNearestInteractable(LOCATIONS, x, z, currentNearbyId)   nearest within radius; +0.75 m for the current one
  → interactionStore.setNearby(id | null)                     only on change
InteractionPrompt (DOM)       name, summary, "E Enter" button (desktop) or "Tap the hand button" (touch)
E key / Enter click / hand button
  → interactionStore.open(id) → setInputEnabled(false): releases keys, ignores movement
LocationPanel (DOM)           role="dialog", aria-modal, focus moves in and returns on close
Esc / close / backdrop click → interactionStore.close() → input enabled again
```

## Guarantees (tested)

- Every interaction point lies outside all colliders, so it's reachable on foot (`districts.test.ts`).
- One location per building, with unique ids; preview locations always carry a planned phase.
- Hysteresis stops the prompt flickering at the radius edge.
- While a panel is open, movement input yields zero motion (`inputStore.test.ts`; also verified in the browser).

## Limitations

- The dialog moves focus in and restores it on close, but doesn't yet trap Tab inside.
- Only one prompt is shown at a time (the nearest location). Locations are 30 m or more apart, so there's no overlap today.
- In tour mode, buildings aren't enterable; the tower click still flies the camera, as in Phase 1.
