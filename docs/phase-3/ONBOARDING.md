# Introduction for new players

A new player sees the notice "Earn money!" in the top left corner of the city; pressing it opens a guide. There they are told how to learn and earn, and led by the GPS to the Frontend or the Backend campus.
It teaches and guides; it grants nothing. Coins come from the practice challenges, as before (`ECONOMY.md`).

## Who is new

The transaction that registers an account also makes its row in `player_onboarding` (`auth.service.ts`). An account without a
row is older than the introduction: `GET /onboarding` answers `null` and nothing is shown to it. Visitors have no row either.
The introduction can be switched on for an older account by adding its row (`status` `NOT_STARTED`).

**After the tutorial** (2026-12-27). The career simulator's missions (`docs/career-simulator/PHASE_1_NEW_PLAYER.md`) come first: the notice waits until they are played
or skipped (`tutorialRuns` in `src/features/career/store.ts`), so that one guide speaks at a time. If the tutorial's server does not answer, it does not wait.
Since 2026-12-30 the missions themselves lead to the Frontend campus and a first challenge; whoever has done that (`hasLearnt`) does not see the notice at all. It remains for those who skipped the missions.

## Progress

| Status | Meaning | On the next visit |
|---|---|---|
| `NOT_STARTED` | Has not seen the notice | Notice, once the city is seen and no window is open |
| `INTRO_SHOWN`, `DETAILS_VIEWED` | Saw the notice, opened the guide without an answer | The notice again |
| `SKIPPED` | "Not now", or closed | Nothing: there is no other way to the guide |
| `NAVIGATION_ACTIVE` | Accepted a campus, route on | The route comes back, unless another route or a shift is running |
| `DESTINATION_SELECTED` | Accepted, route switched off or replaced | No route, but the notice; the guide opens at the choice, and arriving still counts |
| `COMPLETED` | Got there | Nothing |

`POST /onboarding/events` `{event, direction?}` reports a step. The server alone decides what it leads to
(`backend/src/modules/onboarding/domain/progress.ts`): progress never goes back, repeated and late steps change nothing, and
the row is locked while it changes. The server cannot prove where a player
is; as nothing is paid for arriving, a false report gains nothing.

## Client (`src/features/onboarding/`)

| File | What it does |
|---|---|
| `store.ts` | Progress, what is open, and the queue of steps: without an answer they are sent again, in order, for this account only |
| `journey.ts` | Destinations, setting out, taking up again, arrival |
| `components/OnboardingLayer.tsx` | When to show the notice; the arrival card (not modal: one can walk on) |
| `components/GuideWindow.tsx` | The guide and the choice of a campus; loaded when opened |
| `components/EarnAlert.tsx` | The notice; it waits while a shift of a job is running |

The campuses are existing places of the registry: the console of the first HTML lesson (`frontend-lesson-1`) and the Node.js
Building (`nodejs-building`). To move a destination, change `FIRST_PLACE`. The route is the city's own GPS
(`docs/3d/NAVIGATION.md`): a waypoint whose place has the kind `education`, which gives it a cyan marker with a cap on both maps
and a cyan light in the city. Arrival is being within 7 m, whichever way one came, or the end of a car's route.
Without WebGL 2 there is no GPS, so the guide links to the practice pages instead.

The guide names only topics that have lessons. Databases are not taught yet, so they are not listed.

## Tests

`backend/test/unit/onboarding.test.ts`, `backend/test/integration/onboarding.test.ts`, `src/features/onboarding/onboarding.test.tsx`
(also that both campuses can be reached from every place of the old city).
