# Company interiors: implementation

State on 2026-12-22; staff and companies updated on 2026-12-27. Design decisions: [COMPANY_INTERIOR_ARCHITECTURE.md](COMPANY_INTERIOR_ARCHITECTURE.md). Models:
[COMPANY_INTERIOR_ASSETS.md](COMPANY_INTERIOR_ASSETS.md). Evidence: [COMPANY_INTERIOR_TEST_REPORT.md](COMPANY_INTERIOR_TEST_REPORT.md).

## What exists

The world has one company building, `company-hq`. It can be entered: three floors (lobby, workspace, executive floor), ten
rooms, stairs, a travelling lift, four room doors, fourteen usable objects and nine virtual staff. The building keeps its name from
the world registry; the fictional company in it comes from the API (see [PHASE_2_COMPANIES.md](../career-simulator/PHASE_2_COMPANIES.md)).

## Code (`src/features/company-interiors/`)

| File | Job |
|---|---|
| `data/companies.ts`, `data/*.layout.json` | Registry and one layout per building, read by Blender and by the app |
| `data/archetypes.ts` | Startup, enterprise, security, research: material swaps and light. Only `enterprise` is used |
| `systems/interiorPlan.ts` | Layout to colliders, walkable surfaces, doors |
| `systems/passage.ts`, `doors.ts`, `lift.ts` | Entrance walk, swinging leaves, lift |
| `systems/interiorState.ts` | Live session; what the character, camera and prompt ask |
| `systems/interiorLoop.ts` | One frame: streaming, passage, doors, lift, coffee |
| `systems/interiorView.ts`, `interiorMaterials.ts` | Drawing: baked rooms, one batch per surface group for furniture |
| `systems/staff.ts` | Virtual staff on the pedestrians' `PeopleBatch`; `world/people/sitting.ts` makes the seated pose |
| `systems/wanderers.ts`, `officeDay.ts` | Who may leave their place; errands and meetings on the floors in sight |
| `systems/presence.ts` | Agreement with `Landmarks.tsx`: closed stand-in until the rooms are ready |
| `components/` | Scene part, prompts, panels, retry |

Per-frame values stay in the session, not in React or Zustand; `store.ts` holds the few facts the interface shows.

## Behaviour

- **Streaming:** loaded within 42 m of the building, released beyond 58 m.
- **Entering and leaving:** E or the hand button. The body walks to the leaf, a hand pushes it, the leaf turns about its hinge,
  and the body follows only once it is open. The door shuts when neither visitor nor camera is in its way.
- **Failure:** the building keeps its closed look, and its information panel says so and offers another try. If the rooms are
  lost while somebody is inside, they are put on the pavement.
- **Doors inside** open away from the visitor. The server room asks for a signed-in session. That is cosmetic: the client
  protects nothing there, the server decides what its API returns.
- **Objects:** reception, directory, coffee machine, server racks (`GET /health`), computer and bookshelf (practice areas, skills),
  team board (planned features), project displays (`GET /projects/summary`), CEO desk (`GET /developer/career`), staff.
- **Staff** have a role and say they are virtual. Where a company has its rooms, those listed among its people also have a first name, a title and
  words of their own; the recruiter lists the open vacancies. Without an answer from the API they fall back to the role.

- **Their day** (2026-12-29): staff without an interaction place of their own walk to the coffee, shelves and colleagues and meet around their lead. Nothing has to be added to a layout for it; a new building is
  walked through by `officeDay.test.ts`, which also names people whose place has no way out.

## Adding another building

1. Write `<id>.layout.json`, then run `scripts/blender/company_interior.py` for it and publish the results.
2. Give the building an open shell with a `<id>-closed` node (see `company_hq_shell.py`).
3. Add the assets to `assetRegistry.ts` and an entry to `COMPANY_INTERIORS`, with the `scale` the bake reports.
4. Name new floors and rooms in `src/i18n/messages/interiors.ts`.

The tests in `interiors.test.ts` and `tests/assets/interiors.test.ts` check registry and models for every entry; the walking tests
use the first one.
