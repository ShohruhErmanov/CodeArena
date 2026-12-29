# Phase 1: new player and tutorial

Built 2026-12-26, approved with decision D1 (employment level Junior beside the unchanged CodeArena rank). Phases 2 to 9 are not started.

## What a new account gets

In the transaction of the registration, once: career identity (`JUNIOR`, `UNEMPLOYED`), starter home, a welcome message and the opening balance, which is as before
(5,000 CA Coins). Older accounts get identity, home and message, **without coins**, the first time the career is read.

| Mission | Steps | Coins |
|---|---|---|
| `welcome` | move, look, talk to the guide, open the map | |
| `visit-home` | go home, use the computer, open profile, wallet, belongings | |
| `understand-career` | read the career path, three questions | 250 |
| `explore-companies` | Company Headquarters, Innovation Hub, Cloud Data Center | |
| six more | shown as "Comes later"; the API refuses them (`phase` above the open one) | |

Every mission can be skipped and played again; coins are paid once (idempotency key `tutorial:<user>:<mission>`), never for skipping.

## Backend

Migration `20261226200000_career_identity` (additive: `career_identities`, `tutorial_progress`, `notifications`, `home_ownerships`). Numbers and mission plan:
`backend/src/config/homes.ts`, `tutorial.ts`. Modules: `career-identity`, `tutorial`, `notifications`. Coins only through `WalletService`.

| Endpoint | |
|---|---|
| `GET /api/career-identity` | Level, status, home and its equipment |
| `GET /api/tutorial` | Missions, the current one, questions without answers |
| `POST /api/tutorial/missions/:code/steps` | `{ step, answers? }`; only the step whose turn it is; may answer `paid` or `wrong` |
| `POST /api/tutorial/missions/:code/skip`, `/replay`, `POST /api/tutorial/skip` | |
| `GET /api/notifications?page&pageSize`, `POST /:id/read`, `/read-all` | A message is a type with parameters; the client words it in three languages |

What the server can prove, it proves (order, questions, one payment). That somebody walked six metres or stands at a door it can only be told, so those steps carry no coins.

## Client (`src/features/career/`)

| Name in the brief | Here |
|---|---|
| TutorialManager | `store.ts` (tells steps one after another, in the server's order), `watch.ts`, `watchPlayer.ts` (four looks a second, no frame work) |
| TutorialMission, TutorialStep | `Missions.tsx`; words in `i18n/messages/career.ts` |
| TutorialGuideNPC, TutorialDialogue | `scene/GuideNPC.tsx` (the city's people), `GuideTalk.tsx`; place in `guidePlace.ts` |
| WorldObjectiveMarker | `scene/ObjectiveMarker.tsx`; the way there is the existing navigation (`way.ts`) |
| MissionTracker, TutorialProgress | `MissionTracker.tsx`; hidden while a shift runs |
| TutorialReward | The server pays; `CareerLayer.tsx` announces |

- **Messages:** the bell in the city and in the page header. **Tutorial again:** map, view settings, "Tutorial and missions".
- **Name label:** `scene/NameLabel.tsx`, one canvas picture; on foot in the city only.
- **Not done here:** "professional experience" is always "none yet", because nothing can give any before Phase 4.
- **After the last mission** the notice "Earn money!" of the introduction ([ONBOARDING.md](../phase-3/ONBOARDING.md)) leads to a campus. It waits while a mission is open.

## Starter home

Place `starter-home` in the Garden Quarter, a flat behind an existing house (`interiors/sites.ts`), 7.2 by 6 m. It is a third room of the interior system
(`plans/starterHome.ts`, see [INTERIORS.md](../3d/INTERIORS.md)): same doors, collisions, computers. Its computer opens `HomeDesktop.tsx` instead of a practice. Furniture:
`npm run asset:starter-home` (`scripts/blender/starter_home.py`, source `assets-src/blender/starter-home.blend`), 579 kB, 10,080 triangles, loaded at its door.
The other three homes came with [Phase 7](PHASE_7_HOMES.md).
It holds all ten things of the equipment list; tests compare them, the room with the house, and the server's codes with the client's words.

## Performance (2026-12-26, development computer, old and new build by turns)

| | Before Phase 1 | Phase 1 |
|---|---|---|
| Main chunk, gzip | 236,348 B | 247,776 B |
| World3D chunk, gzip | 273,575 B | 276,775 B |
| First visit | 31.18 MB, 113 requests | 31.20 MB, 119 requests |
| City playable, medians of the rounds | 6.7, 6.6, 10.6, 10.4 s | 6.2, 5.4, 9.4, 6.1 s |

The later rounds were slower for both builds (other programs were running), so the times show only that nothing became slower.

Entering a room stood still for 17.6 and 20.7 s at the Express door of the old build, and 10.6 to 16.8 s at the new home: the picture in the windows was
drawn in a format for which the whole city needed its 54 shader programs again. `WindowViews.tsx` now draws it as the screen is drawn. Worst frame of a first
entry since then: usually 0.75 to 1.6 s (once 4.3 s), of a second one 0.5 to 1.1 s, behind the dark "entering" screen. **The plan's 127 to 202 ms is not
reached:** what is left are the materials seen in both places (four slow programs), which `ProgramGate` takes for ready although the room's lamps change them.
Measure with `npm run perf:play -- --steps=home`.
