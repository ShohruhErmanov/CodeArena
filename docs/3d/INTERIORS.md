# Walkable interiors: the two Backend offices

Added 2026-12-22. The Node.js Building and the Express.js Building of the Backend District can be entered. Code:
`src/features/interiors/`. The rooms of the nine registry buildings, the Node.js Building's reception among them, are another
system: `src/features/company-interiors/`, `COMPANY_INTERIOR_IMPLEMENTATION.md`.

Since 2026-12-24 the Node.js Building has both. Its door leads into the rooms of its Blender model; the team office described
here is entered from there: reception, "About this building", "Enter the office". The way out of the office ends on the street
in front of the door. If the model's rooms cannot be loaded, **E** at the door enters this office directly.

Since 2026-12-26 a third room uses this system: the starter home (`plans/starterHome.ts`, place from `sites.ts`, no team), whose computer opens the
player's own programs instead of a practice (`docs/career-simulator/PHASE_1_NEW_PLAYER.md`). A new player begins in it, at the plan's `wake`. Since 2026-12-29 there are four homes, see "Homes" below.

## For the player

- At the Express.js Building's door: **E** (or the hand button) enters the office. A click on the Express.js Building still opens its panel,
  which links to the practice and has an "Enter the office" button.
- Inside: **E** at any computer sits down at it and starts the building's practice, without another question; **E** at the
  entrance leads out to the building's door.
- The tour camera and fast travel leave an office at once.

## How it works

| File | What it does |
|---|---|
| `plans/nodeOffice.ts`, `plans/expressStudio.ts` | The rooms as data: size, openings, surfaces, furniture, screens, lamps, spots |
| `room.ts` | Walls from the plan and the room's own `CollisionWorld` (`indoor` limits the camera's reach and height) |
| `interiorStore.ts` | idle → closing (dark) → loading → opening → idle; a room that fails or takes 45 s puts the player back outside |
| `interact.ts`, `spots.ts` | What E does at a door, the exit and a computer |
| `scene/InteriorDoor.tsx` | Moves the player while the screen is dark; preloads the furniture at the door |
| `scene/Interior.tsx` | Shell, instanced furniture, screens, lamps; mounted only while the player is inside |
| `scene/WindowViews.tsx` | One picture of the real city per window wall, retaken when the time of day changes; drawn like the screen, so the city needs no second set of shaders |
| `screens/` | The pictures on monitors and boards, drawn on one canvas per room |

A room stands at its building's place in the world and the city group is hidden meanwhile, so the district, the map and
the way out stay right. Everything a room creates is disposed when the player leaves.

## Using a computer (`computers/`)

Every monitor and laptop of a plan is a computer one can sit down at: **E** goes there, and once
the screen fills the window the practice of the building (`practiceTrack` of its location) opens at its normal address.
**Esc** on the way there cancels it. The browser's Back button returns to the office. The city only navigates: it grants and
records nothing.

| File | What it does |
|---|---|
| `computers.ts` | Derives each computer (glass, axes, seat, reach) from the plan; `findComputer` picks one by distance, view and sight |
| `computerStore.ts` | idle → entering → using → leaving → idle; player input is off outside idle; `leave` works half way too |
| `flight.ts` | Pure maths: the pose that makes the glass cover the window, the path, the easing |
| `ComputerCamera.tsx` | Replaces the follow camera meanwhile and moves the view each frame |
| `ComputerScreen.tsx`, `picture.ts` | The same sharp picture as a page layer over the whole window; preloads the practice page and opens it on arrival |

New desks need nothing extra: `station()` marks its monitors with `computer: true`, laptops are found by their piece name.

## The people who work there (`people/`)

Added 2026-12-23. Both offices have a team made of the city's pedestrians (`city-people.glb`, `src/features/world/people/`):
the same models, clips, movement code and `PeopleBatch`, so a team is one draw call, plus one for its shadows and one for
the soft spots under the feet. They are scenery: nothing can be asked of them and they have no colliders.

| File | What it does |
|---|---|
| `crew.ts` | Who is where, in room coordinates: seated at a desk or table, standing in a group, walking between stops |
| `staff.ts` | Moves them: typing in bursts, taking turns to talk, walking, making way for the player and each other |
| `roomMap.ts` | Where one can walk in the room (from its collision world) and the shortest way between two points |
| `OfficePeople.tsx` | Draws them while the player is in the room; without the file the office is empty |

- The models have Walk, Idle, Wave and Talk only. Sit, Type and Discuss are made from Idle when the room opens
  (`world/people/seated.ts`): the hips go down to the seat, legs and arms are placed with the vehicles' limb IK.
- A desk with somebody at it is a `station` with `taken: true`: its chair is drawn up and turned to the keyboard.
- Every computer stays usable. Whoever sits at the one in use dissolves until the player stands up again, and so does
  anybody the camera comes close to.
- The Low tier leaves out those marked `extra`; with reduced motion they hold still. The city's own crowd rests while the
  player is inside.
- `people/staff.test.ts` checks chairs, reach, free doors and seats, and minutes of walking without a touch.

## Homes (added 2026-12-29)

Four rooms in the Garden Quarter; what they are for: `docs/career-simulator/PHASE_7_HOMES.md`.

| File | What it does |
|---|---|
| `plans/home.ts` | Parts the homes share: the desk, the television, the table, curtains, inner walls |
| `plans/starterHome.ts`, `plans/homes.ts` | The four rooms, each with a place for every kind of furniture (`slots`) |
| `plans/furnished.ts` | The plan with the bought things in their places; what they replace goes away |
| `homes.ts`, `ownedHomes.ts` | Which plan is shown now. Bought things stand only in the home the player lives in |
| `sites.ts` | The houses of the open world whose doors lead in |

- Use `planOf` or `usePlan` for a home, not `INTERIORS`: the furnished plan has other walls to bump into and another picture on the screens.
- Furniture comes from two files, `starter-home.glb` and `home-furniture.glb`; the screen stays dark until both stand in the room.
- A home that is not owned can be entered to look around. Its computers are off.
- A new thing: model in `scripts/blender/home_furniture.py`, size in `pieceSizes.ts`, entry in `furnished.ts` and `backend/src/config/homes.ts`, words in `src/i18n/messages/housing.ts`.
  `interiors.test.ts` then checks it in every home.

## Adding or changing furniture

1. Put the model in `assets-src/third-party/offices/` and record it in `assets-src/third-party/README.md`.
2. Add the piece to `scripts/assets/build-offices.mjs`, run `npm run asset:offices`, then `npm run asset:optimize` for the file.
3. Place it in the plan. Anything that stands on the floor needs its size in `pieceSizes.ts`.
4. `npx vitest run src/features/interiors tests/assets/offices.test.ts`: checks sizes, overlaps, that every spot and seat can
   be reached, and that the camera never leaves the room.
