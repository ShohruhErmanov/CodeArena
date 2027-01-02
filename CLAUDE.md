# CodeArena — Claude Code project instructions

CodeArena is an immersive 3D programming-education, developer-career and virtual-economy platform
(3D world, avatars, virtual IT companies, career ranks, challenges, competitions, marketplace,
CA Coins / CA Gems economy, mentor and admin dashboards).

**Status:** Phase 2 (developer character & world) complete: see `docs/3d/PHASE_2_IMPLEMENTATION.md`,
`WORLD_ARCHITECTURE.md`, `CHARACTER_CONTROLLER.md`, `AVATAR_SYSTEM.md`, `DISTRICT_SYSTEM.md`, `INTERACTION_SYSTEM.md`.
Phase 1 docs: `docs/3d/PHASE_1_IMPLEMENTATION.md`, `3D_ARCHITECTURE.md`. Setup reports live at the repo root.

**3D reconstruction (done 2026-12-15):** the city, six district settings, eight enterable buildings (plus one shared
far model) and the modular avatar v3 with its wardrobe and Low-tier `-lite` files are Blender-made; Auto quality follows
the measured frame rate. Accepted on the development computer with open items (no real phone or 60 Hz check, licence
of the 3D sign letters, no walkable interiors): see `docs/3d/3D_ACCEPTANCE_REPORT.md`. Also `3D_RECONSTRUCTION_PLAN.md`,
`FULL_3D_INVENTORY.md`, `ASSET_INTEGRATION_MAP.md` (gameplay contracts), `WORLD_STYLE_GUIDE.md`, `BLENDER_PIPELINE.md`.

Commands: `npm run dev` · `npm run build` · `npm run typecheck` · `npm run lint` · `npm test`.
Assets: `npm run assets` rebuilds every current model with headless Blender 4.5 into `.cache/assets/` and saves its
`.blend` source in `assets-src/blender/` (single models: `asset:city-streets`, `asset:building-kit`, `asset:street-props`,
`asset:district-settings`, `asset:landmarks`, `asset:avatar-v3`, `asset:avatar-lite`). Publish a staged file with
`npm run asset:optimize -- <staged.glb> public/assets/3d/<folder>/<file>.glb` (meshopt; it never overwrites, so delete
the old output first), then update its budget in `src/three/loaders/assetRegistry.ts`. The original `developer-tower`,
`developer-avatar` and `tech-district` GLB and `.blend` files are protected (`scripts/assets/protected-assets.mjs`):
`asset:tower`, `asset:avatar`, `asset:tech` only write to `.cache/assets/`.
Blender MCP is registered in Claude Code (local scope) and passed its probe on 2026-12-15 (`docs/3d/BLENDER_MCP_SETUP.md`).
Keep its asset download and generator integrations off. CodeArena's own models are made by this repo's scripts; since
2026-12-19 third-party models may be added only through the Sketchfab pipeline (`sketchfab-mcp/`, MCP server
`codearena-sketchfab`, guide `docs/3d/SKETCHFAB_PIPELINE.md`): licence gate first (CC0 and CC BY by default; never NC, ND,
store or paid), every download approved by the user per batch, originals kept, source and attribution in
`src/three/loaders/external-assets.json` and on `/credits`, files only under `public/assets/3d/external/`.
For Desktop use `docs/3d/CHATGPT_DESKTOP_MCP.md`. Set CODEARENA_ROOT explicitly. Every approved UID and category
requires a single-use local terminal grant before download. Keep live Blender read-only and inspect the staged preview
before publishing the GLB. Follow `docs/3d/GITHUB_ASSET_WORKFLOW.md` before any Git delivery.
Two earlier exceptions outside that pipeline (2026-12-20): the city's birds (`src/features/world/birds/`) use "Flying Stork"
by Google Data Arts Team (CC BY 3.0, `asset:bird`), and its pedestrians (`src/features/world/people/`) ten characters by
Quaternius (CC0, one CC BY 3.0, `asset:people`). Their credits in the info panel must stay. Details: `assets-src/third-party/README.md`.
Birds of the whole world (2026-12-25, `docs/3d/BIRDS.md`): the storks only fly; crows, pigeons and gulls (CC BY 3.0, `asset:perching-birds`) also land in trees, on
lawns, roofs and water, and flee from people. After changing a tree model run `npm run asset:perches`; credits in the panel and on `/credits` must stay.
The Backend District (2026-12-21, `src/features/world/backend/`, layout in `config/backendDistrict.ts`) uses 44 CC0 models by
Kenney, Quaternius and others (its campus of courtyards: `config/backendCampus.ts`, `backend/Campus.tsx`; `asset:backend`, one `backend-district.glb`, merged per surface at run time). Its Node.js Building and
Express.js Building (`expressjs-building`, a former scenery tower) are `practice` locations that link to `/practice/backend` and `/practice/express`; the 3D layer only navigates, it grants and records nothing.
Both buildings have a walkable office (2026-12-22, `src/features/interiors/`, `docs/3d/INTERIORS.md`, `asset:offices`): E at the Express door, or the Node.js
reception's "About this building" panel (its door leads to its company-interiors rooms), enters; E at any monitor or laptop
flies the camera into its screen and opens the building's practice page (`interiors/computers/`, navigation only). Their teams are the city's people (`interiors/people/`), decoration only.
Eleven drivable cars stand in the city (`docs/vehicles/VEHICLE_ARCHITECTURE.md` and its neighbours, code in `src/features/vehicles/`; first two cars: `docs/3d/VEHICLES.md`). The 2019 Malibu Premier, Captiva, Tracker and Monza are CC BY-NC-SA,
kept by the owner's recorded `licenseException` on each (non-commercial use only); do not copy that exception to other models. Held models: `docs/vehicles/VEHICLE_ASSET_AUDIT.md`.
Since 2026-12-21 the player wears "3D person" (Sketchfab, CC BY 4.0, `scripts/blender/person_avatar.py`, see
`docs/3d/AVATAR_SYSTEM.md`); the v3 avatar files and wardrobe are kept but not worn.
Its walk and run (2026-12-26, `docs/3d/HUMAN_GAIT.md`): four clips computed by `scripts/blender/lib/ca_gait.py` from measured human gait, mixed by speed and advanced by distance
(`avatar/animations/gaits.ts`, `footLock.ts`). Clip speeds, strides and `gaits.ts` must agree (`tests/assets/gait.test.ts`); mark what no source gives as estimated.
All nine registry buildings can be entered (headquarters 2026-12-22, the other eight 2026-12-23; `src/features/company-interiors/`,
`docs/3d/COMPANY_INTERIOR_IMPLEMENTATION.md`, `_ASSETS.md`, `CITY_BUILDING_COVERAGE.md`, pipeline `BLENDER_PRODUCTION_PIPELINE.md`): one
layout JSON per building feeds both Blender and the app. Company, staff and vacancy records come only from the companies seed
or an administrator, are fictional (no real company's name, logo or salary), and every page that shows them says so.
Live weather, seasons and New Year (2026-12-23, `src/features/world/climate/`, `docs/3d/CLIMATE.md`, `asset:seasons`): Open-Meteo for Tashkent (free tier is
non-commercial; its link beside the values and the CC BY credits in the info panel must stay). Weather and calendar are independent; `applyClimate` only on outdoor materials.
The open world around the old city (2026-12-24, `src/features/world/openworld/`, `docs/3d/OPEN_WORLD.md`): roads, river, lakes, areas and hills all come from
`plan.ts`, read alike by drawing, collision, map and pedestrians. The old city (±150 m) keeps its coordinates; areas are not districts and hold no gameplay.
Its decoration, shops, suburb houses and trees are third-party models (`docs/3d/OPEN_WORLD_DECOR.md`, `asset:open-world`, CC0 and CC BY 3.0); `/credits` lists them and must stay.
Car dealerships stand in it (2026-12-24, `openworld/dealerships/`, `docs/3d/DEALERSHIPS.md`, `asset:dealerships`): places of an area (`AREA_LOCATIONS`), not of a district;
one walks in and buys cars with XP from the staff (`src/features/garage/`, `backend/src/modules/vehicles`): the server owns prices, balance, ownership and who drives;
`xp` is all XP earned (ranks count it), `xpSpent` what was paid, so spend only through `XpLedgerService.spend`. Seed: `npm --prefix backend run db:seed:vehicles`.
A third, Chevrolet (2026-12-25, `chevrolet-dealership`, `dealership-chevrolet.glb`), sells the city's own Chevrolets. Every bought car stays in the city where it was left
(`garage/ownedCar.ts`; many `ACTIVE` rows per owner, never garage or move one on restore). Windows of cars are see-through; X5, M2, AMG GT, 300 SL and G-Class carry the Tahoe's cabin.
The driver is seen in every car; seat, roof and steering wheel of a dealership car are measured into `ownedCarRigs.json` by `build-owned-cars.mjs`, never guessed in code.
BMW and Mercedes logos are trademarks, so the disclaimers in the panel and on `/credits` must stay.
Economy (2026-12-25, `backend/src/modules/economy` and `jobs`, client `src/features/economy/`, `docs/phase-3/ECONOMY.md`): CA Coins change only through
`WalletService` (append-only `coin_transactions`, one idempotency key per payment; lock the profile before the wallet); every number is in
`backend/src/config/economy.ts`. Cars cost coins or XP. The venues' places stand in that file and in `locations.ts`; `tests/economy-places.test.ts` compares them.
Introduction for new players (2026-12-26, `src/features/onboarding/`, `backend/src/modules/onboarding`, `docs/phase-3/ONBOARDING.md`): registration makes the row in
`player_onboarding`; an account without one is not new. The server moves the status, it grants nothing, and the way is the city's own GPS (waypoint kind `education`). Its notice waits for the career tutorial (`tutorialRuns`).
GPS navigation and the mini-map (2026-12-25, `src/features/navigation/`, `docs/3d/NAVIGATION.md`): road and pavement graphs are made from the streets and `plan.ts`
at run time, so a new road needs no extra data; planning happens five times a second at most, never per frame; it navigates only and changes no game data.
AI traffic with working lights (2026-12-25, `src/features/traffic/`, `docs/traffic/`, start with `AI_TRAFFIC_SYSTEM.md`; `asset:traffic-signals`, `asset:traffic-cars`): the lane graph
is computed from `streets.ts` and `plan.ts`, the simulation runs in fixed steps without three.js or React, and one controller per junction feeds lenses, drivers, people,
and the display (the player's car is never stopped at red). Its cars are light copies of five CC BY cars only: never add one with a non-commercial licence. F8 (dev or `?debug`) shows its inner life.
Pedestrian contact and danger (2026-12-26, `docs/3d/PEDESTRIANS.md`, `src/features/world/people/`): `crowd.ts` and `strollers.ts` share `danger.ts` (cars) and
`contact.ts` (bumps, falls); no physics engine. New movers that people must meet become a `CarBody` in `streetCars.ts`; every `Person` needs `alert: createAlert(id)`.
Performance (2026-12-25, `docs/performance/`, start with `PERFORMANCE_FINAL_REPORT.md`): shaders are compiled beside the page by `ProgramGate` (`src/three/utils/programGate.ts`);
call `prepareToShow` before showing something hidden with new materials. Heavy arithmetic goes through `workerClient` or `inSteps`. F9 (dev or `?debug`) shows the performance
panel; `npm run perf:startup|perf:play|perf:memory|perf:session` measure a build served by `vite preview`. Compare builds by turns, with nothing else running.
Vehicle dynamics (2026-12-26, `docs/vehicles/`, start with `REALISTIC_VEHICLE_PHYSICS.md`): four tyres with combined slip, engine and gears, springs, ABS/TCS/ESC (keys B, T, N). Every number of a
car is in `src/features/vehicles/config/profiles.ts`; mark what no source gives as `estimated`, never invent a source. Player, AI traffic, sound, marks and dashboard read one state; the road under a
tyre comes only from `world/climate/roadSurface.ts`, whose noise (`groundNoise.ts`) must stay equal to the shader's (`climateMaterial.ts`). Speed limits: `traffic/network/cityRoads.ts`.
After changing physics run `src/features/vehicles` and `src/features/traffic` and update `PHYSICS_VALIDATION_REPORT.md`. Weather trials (the badge) are per player and never stored.
Electric scooter (2026-12-28, `src/features/scooter/`, `docs/3d/SCOOTER.md`, `asset:scooter`): stands beside the player at every entry; E gets on and off. "Tier scooter" by Niilo Poutanen
(CC BY 4.0, credit on `/credits` must stay). While `onScooter()` its system (priority -0.5) owns the player's body; it grants and saves nothing.
Look of the picture (2026-12-26, `docs/3d/GRAPHICS_LOOK.md`): AgX with a grade (`src/three/lighting/cityLook.ts`), post stage on High and Ultra (`src/three/postprocessing/`, called by
`ProgramGate`; nothing else may take over rendering), street lamps in one light map (`lampField.ts`; moving things take `addLamplight`). Ultra is chosen by hand only and has the tier `high`.
Career simulator (2026-12-26, `docs/career-simulator/`, phase by phase after the owner's approval; all nine done: `PHASE_1_NEW_PLAYER.md`, `PHASE_2_COMPANIES.md`, `PHASE_3_RECRUITMENT.md`, `PHASE_4_EMPLOYMENT.md`, `PHASE_5_WORK.md`, `PHASE_6_SALARY.md`, `PHASE_7_HOMES.md`, `PHASE_8_PROGRESSION.md`): identity, tutorial, messages and starter home in
`backend/src/modules/{career-identity,tutorial,notifications}`, client `src/features/career/`, room `interiors/plans/starterHome.ts` (`asset:starter-home`). The employment level (Junior) is not the CodeArena rank.
Fictional companies and vacancies (2026-12-27): `backend/prisma/seed-data/companies/` in three languages, seeded alone with `npm --prefix backend run db:seed:companies`, read-only API
`backend/src/modules/companies`, pages and notes `src/features/companies/`; pay bands follow `SPRINT_PAY` in `config/economy.ts`, a person's `staffId` must exist in the building's layout.
Recruitment (2026-12-27, `PHASE_3_RECRUITMENT.md`): `backend/src/modules/recruitment` (state machine and scoring in `domain/`, questions, tasks and keys in `content/`, numbers in `config/recruitment.ts`),
client `src/features/recruitment/`. No key or expected value in any reply; decisions follow fixed rules; code is checked by `CodeGrader` (`practice/grading/`), shared with Practice. Queries on a transaction go one by one.
Employment (2026-12-28, `PHASE_4_EMPLOYMENT.md`): `backend/src/modules/employment` (offer, contract, ten first-day steps, mentor; texts per company in `content/`, numbers in `config/employment.ts`), client `src/features/employment/`,
page `/career/job`. One running contract per player is kept by a partial unique index; declining costs nothing; the city only reports steps. Whoever has a talk in the first day needs a `staff` station in the building's layout (`tests/companies.test.ts`).
Daily work (2026-12-29, `PHASE_5_WORK.md`): `backend/src/modules/work` (24 tickets with hidden checks and comments in `content/`, states and planning in `domain/`, numbers in `config/work.ts` and `config/employment.ts`),
client `src/features/work/`, pages `/work` and `/work/tickets/:code`. Pull requests are simulated and say so. Every ticket needs a reference solution and careless variants in `backend/test/unit/work-solutions.ts`.
Salary (2026-12-29, `PHASE_6_SALARY.md`): `backend/src/modules/payroll`, client `src/features/payroll/`, page `/career/pay`. Whatever closes a sprint calls `PayrollService.issue` in its transaction; numbers are
`PAYROLL` and `SIDE_JOBS_PER_DAY` in `config/economy.ts` (all side jobs together 8,000 a day). Payslips are immutable except for being paid once; lock career identity, profile, wallet.
Homes (2026-12-29, `PHASE_7_HOMES.md`): `backend/src/modules/housing`, numbers and codes in `backend/src/config/homes.ts`, client `src/features/housing/`, page `/career/home`, rooms `interiors/plans/{home,homes,furnished}.ts`
(`asset:home-furniture`; read a home's plan with `planOf`). Furniture is looks only. Upkeep is a line of the payslip, at most half of it, for the dearest home owned: never charge the wallet for it.
Progression (2026-12-29, `PHASE_8_PROGRESSION.md`): reviews, raises, moves and the talk after a sprint in `backend/src/modules/employment` (`reviews.service.ts`, `domain/`), numbers in `config/progression.ts`, client `employment/Growth.tsx`,
`Retro.tsx`, page `/career/growth`. What a contract says today comes from `employment_events` (append-only), never from the offer alone; REP only through `RepLedgerService`. Nobody is dismissed; levels above Middle are closed.
Virtual economy (2027-01-02, `docs/virtual-economy/`, phase by phase after the owner's approval; Phase 1 done, start with `ARCHITECTURE.md`): CA Coins only, no real money. Everything new that can be owned goes to `item_ownerships`
through `ItemOwnershipService.buy` (`backend/src/modules/ownership`) inside the caller's transaction, sold by code from a server catalogue with a `limit`; nothing sells through it yet. Homes, cars and furniture keep their tables;
`GET /ownership` and `/ownership/purchases` join them for the page `/career/property` (`src/features/ownership/`), which only reads.
The staff's day (`company-interiors/systems/officeDay.ts`, `wanderers.ts`) is decoration: visible floors only, room maps through `inSteps`.
Preview frames never fire `submit` without `allow-forms`: `FORMS` in `practice/script/sandboxDocument.ts` does it; keep the sandbox at `allow-scripts`. Backend unit tests run in a quarter of the cores (`backend/vitest.config.ts`), or sandboxes time out.
The guide (2026-12-30, "The guide" in `PHASE_1_NEW_PLAYER.md`): a new player wakes up at home (`career/startAtHome.ts`) and 17 missions lead through everything up to the first salary. The guide calls before each
(`briefing.ts`), the tracker and, on other pages, `MissionBar.tsx` name the step. Steps with a record are proven on the server (`tutorial/evidence.ts`); a new step needs `steps` and `hints`, a mission `brief`, in three languages.
Final audit (2026-12-29, `FINAL_ACCEPTANCE_REPORT.md`): `npm run e2e:journey` (after `build` and `api:build`) plays the new player's 23 steps in Chrome against `codearena_test`, `-- --audit=<file>` also checks 19 pages;
`npm run e2e:buildings` visits every interior. `career-security.test.ts` reads all routes from the controllers: a new public route must be added to its list. A page's title is its first `main h1` (`usePageTitle`).
Missions of later phases stay closed on the server until they work; `tests/career-config.test.ts` compares server codes with the client's words and places.
Add `?debug` to the URL to expose the read-only player runtime as `window.__codearena` for browser automation.

**Phase 3 (in progress, Slices 1, 2, 2.1, 2.2, 2.3, 3.1 done):** see `docs/phase-3/PHASE_3_IMPLEMENTATION.md`, `PHASE_3_ROADMAP.md`
(the slice order), `SKILLS_ASSESSMENTS.md`, `PROJECTS_SYSTEM.md` and `DEPLOYMENT_GUIDE.md`. Backend in `backend/`
(NestJS 12 ESM + Prisma 7.10.1 + PostgreSQL 17 in Docker on 127.0.0.1:54329). Root scripts: `npm run db:up`,
`api:build`, `api:start`, `api:typecheck`, `api:test` (unit), `api:test:integration` (real DB `codearena_test`,
built server over HTTP). Operator role grants: `npm --prefix backend run role:grant -- <email> <ROLE>`.
Backend rules: never accept rank/XP/REP/role/balances from clients (ValidationPipe forbids unknown fields);
"my" data comes from the session only; mutations of progression run in DB transactions and write `audit_logs`
(append-only); integers only for XP/REP/coins; Nest DI needs runtime class imports (no `import type` for
injected classes; the backend ESLint block disables consistent-type-imports). Never reset the databases.
Skill levels change only through `SkillProgressService.grantLevel` (assessment auto-verify or mentor approval, one level
at a time); never send expected outputs into the code sandbox. Practical assessments need `docker pull` of the pinned
`node:22-alpine@sha256:…` image (see `backend/src/config/env.ts`); the runner uses `--pull never`. Sandbox runs go
through `RunSlots` (2 running, 8 queued, 1 per user) and a practical attempt is claimed (`scoring_started_at`) before it
runs; containers run with `--init` and an in-container `timeout -s KILL`, and the API kills old `codearena-judge-*`
containers on startup. Back up the dev DB (`pg_dump -Fc` into the git-ignored `backups/`) before applying migrations to it.
Production runs players' code in AWS Lambda (2026-12-29, `docs/phase-3/JUDGE_ON_AWS.md`; not yet tried in AWS, so production stays without a runner): `runner/judge-function.ts` (Node.js only, no imports), `lambda-runner.ts`,
`infra/judge/template.yaml`. After changing a harness, a grader or a library run `npm --prefix backend run judge:build` and `judge:check`. `docker` never runs in production.
Projects (`backend/src/modules/projects`): owner routes lock `projects` by id and `owner_id` and answer 404 for others' rows; mentors
review the frozen submission snapshot, never their own projects; a decision grants nothing (career wiring is Slice 3.2); the
server never fetches submitted links; `project_reviews`, `project_events` and decided submissions are immutable in the database.
HTML & CSS practice (`backend/src/modules/practice`, page `/practice/frontend`; 3D and API docs in the Practice section below): solutions
are checked statically (jsdom without scripts plus an own CSS parser), never executed; only requirement labels reach the client.
XP goes only through `XpLedgerService.grantOnce` (append-only `xp_ledger`, one grant per user and challenge). Content lives in
`backend/prisma/seed-data/practice/`; every challenge needs a reference solution in `backend/test/unit/practice-solutions.ts`.
JavaScript practice (lessons 24–41, same module and page) runs submitted code only in the Docker `CodeRunner`
(`practice/javascript/`), which production disables (`503 RUNNER_UNAVAILABLE`); expected values stay in the API. The browser preview is an `allow-scripts`
iframe (never add `allow-same-origin`). Reference solutions: `practice-js-solutions.ts`. jsdom enters the container as one file (`practice/javascript/library-pack.ts`), never as mounted folders: those take 35 s on Windows.
React practice (lessons 42–61, same module and page, see `docs/phase-3/PRACTICE_REACT.md`) compiles and runs `App.jsx` (stored in
`js`) only in the `CodeRunner` (`practice/react/`); the preview (`src/features/practice/react/`) repeats the harness's import and
fetch rules, so change both. Reference solutions: `practice-react-solutions.ts`.
Backend practice (lessons 62–73, track BACKEND, page `/practice/backend`, see `docs/phase-3/PRACTICE_BACKEND.md`): quizzes are graded
in the API (`domain/quiz.ts`, answers never reach the client); `index.js` runs only in the `CodeRunner` (`practice/node/`). Study
materials live in `practice_materials`. Seed only this track with `npm --prefix backend run db:seed:backend-practice`.
Reference solutions and quiz answers: `practice-node-solutions.ts`.
Express.js practice (lessons 74–85, track EXPRESS, page `/practice/express`, see `docs/phase-3/PRACTICE_EXPRESS.md`): code only, run in the
`CodeRunner` (`practice/express/`, which extends the Node.js harness and mounts the installed Express). Checklist ticks live in
`practice_checklist_marks` and grant nothing. Seed only this track with `npm --prefix backend run db:seed:express-practice`.
Reference solutions: `practice-express-solutions.ts`.
Practice areas (`src/features/practice/area/`, see `docs/phase-3/PRACTICE_AREAS.md`): `/practice/html|css|javascript|react` each show
one technology only (`?lesson=<number>` opens a lesson); learners choose it in the city, so `/practice/frontend` leads to `/`. Build links
with `areaPath`. Connecting a 3D building: `docs/react-3d-integration-guide.md`.
Admin (`backend/src/modules/admin`, pages `/admin` and `/admin/login`, see `docs/phase-3/ADMIN.md`): one sign-in system, no parallel
admin login. `npm --prefix backend run admin:ensure` creates or restores the local administrator from `DEV_ADMIN_EMAIL` and
`DEV_ADMIN_PASSWORD`; it only runs in development on the local `codearena` database.

i18n (en default, uz, ru; no library): UI text lives in `src/i18n/messages/<area>.ts` (en/uz/ru side by side; `Translation<T>`
forces the same keys) and is read with `useT()`/`useI18n()`, or `translate()` outside React; catalogue content (ranks, skills,
levels, districts) is translated by stable code in `src/i18n/content.ts` / `world.ts` with the server's English as fallback.
The choice is stored in `localStorage` (`codearena.locale`) and sent as `Accept-Language`. The API keeps error codes and stored
data in English; `ApiExceptionFilter` localizes messages from `backend/src/common/i18n/api-messages.ts` (a unit test fails on any
new literal message without uz/ru), and practice text is localized in `practice-i18n.ts` (grading itself never changes).
Skill assessments likewise (`assessments/assessment-i18n.ts`, texts in `backend/prisma/seed-data/assessment-i18n/{uz,ru}.ts`, found by their English words): a new or changed question needs both languages.
Uzbek uses ʻ (U+02BB) and ʼ (U+02BC); Uzbek dates and numbers are formatted in `core.ts`, not by the browser's ICU.

Per-frame values (position, velocity, camera angles, clip) live in `CharacterRuntime`, never in React or
Zustand state. React Hooks v7 forbids assigning to props and hook values: mutate runtime/three.js objects
through helper functions or setter methods (`recordClip`, `orbitCamera`, `position.setY`). Node 20.20 is installed, so
Vitest stays on 4.x and TypeScript on 6.0.x (typescript-eslint does not support TS 7 yet).

## Practice System — Official Technical Documentation

Three handoff documents for connecting the Practice system to the 3D city. They were written on 2026-12-18 on branch
`feature/frontend-practice` and updated on 2026-12-19 for JavaScript practice (lessons 24–41, track `JAVASCRIPT`) and the
Blender-made `learning-academy`. Release Readiness keeps its 2026-12-18 snapshot and adds a dated update section.

- [3D Mapping Guide](docs/phase-3/PRACTICE_3D_MAPPING_GUIDE.md): the City → FRONTEND hierarchy; the `html` and `css`
  neighborhoods; lesson → building and challenge → interactive object mapping; stable identifiers; challenge states and how
  each one looks; how the FRONTEND area relates to the existing `learning` district.
- [API Integration Guide](docs/phase-3/PRACTICE_API_INTEGRATION_GUIDE.md): the Practice endpoints; session authentication;
  the CSRF header; localization (`Accept-Language`); the TypeScript contracts; challenge navigation (`/practice/frontend/:code`);
  submission ownership; completion and once-only XP; error codes.
- [Release Readiness](docs/phase-3/PRACTICE_RELEASE_READINESS.md): the release status of Practice on 2026-12-18, the Git state at
  that moment, automated test evidence, known issues and risks, database migration and seed steps, release prerequisites.

The FRONTEND city itself (built 2026-12-19, `src/features/frontend-city/`, asset `asset:frontend-city`) is described in
[docs/3d/FRONTEND_CITY.md](docs/3d/FRONTEND_CITY.md).

Rules for Practice and its 3D integration:
1. Read the relevant document above before changing Practice code or its 3D integration, then inspect the current
   implementation: the documents describe a moment, the code is what runs.
2. The backend seed files (`backend/prisma/seed-data/practice/`) and the API implementation are the source of truth for the
   curriculum. Do not invent JavaScript, React or Git practice content.
3. Identify a lesson by its `number` and a challenge by its `code`, never by a translated display title.
4. Use the existing `practiceApi` client in `src/features/practice/api.ts`; do not create a second Practice API client.
5. The 3D city only reads Practice data. It never submits solutions, calculates or awards XP, writes completions or works out
   unlock states itself. The backend owns challenge validation, submission evaluation, completion records, XP and
   prerequisite enforcement.
6. Show the `state` the API returns (`COMPLETED`, `AVAILABLE`, `LOCKED`). Refetch the catalogue when the player returns to
   the city, or on focus; never update states optimistically.
7. Keep the existing world, location, character, navigation, camera and interaction behaviour working.
8. A database schema or API contract change needs explicit approval (and a dev-DB backup before any migration).
9. Release readiness is a dated snapshot, not proof of the current Git, database or deployment state.

## Target stack

Installed: React 19 + TypeScript + Vite, React Three Fiber, Three.js, @react-three/drei, Zustand, Tailwind CSS,
shadcn/ui (a few components), react-router; NestJS, PostgreSQL, Prisma; Docker (Postgres and the code sandbox); Vitest.

Not yet added:
- Frontend: Motion.
- 3D: WebGPU (optional later), Web Workers. Draco and KTX2 are not used: Draco's decoder would come from a CDN, and
  textures were measured well under budget (see `docs/3d/ASSET_OPTIMIZATION_GUIDELINES.md`).
- Backend: Redis, BullMQ, WebSockets.
- Infra: GitHub Actions (CI), Playwright E2E, an API container image, performance monitoring.

Add a dependency only when a task needs it, and say why.

## Which skill to use

Full routing table: `CODEARENA_AI_DEVELOPMENT_GUIDE.md`. Short version:

| Work | Project skills (`.claude/skills/`) |
|---|---|
| R3F components, hooks, drei | `threejs-react-three-fiber` (+ the `threejs-*` topic skill below) |
| Scene, camera, renderer, loop | `threejs-fundamentals` |
| Meshes, instancing, batching | `threejs-geometry` |
| Materials / lighting / textures | `threejs-materials`, `threejs-lighting`, `threejs-textures` |
| Character & clip animation | `threejs-animation` |
| glTF, Draco, KTX2 loading | `threejs-loaders` |
| Asset optimisation (gltf-transform) | `threejs-asset-pipeline` |
| Blender → glTF export | `blender-web-pipeline` |
| Shaders / post-processing | `threejs-shaders`, `threejs-postprocessing` |
| Picking, controls, drag | `threejs-interaction` |
| FPS, draw calls, memory | `threejs-performance` |
| 2D UI look and feel | `frontend-design` |
| React performance & structure | `vercel-react-best-practices`, `vercel-composition-patterns` |
| UI / accessibility review | `web-design-guidelines` |
| NestJS modules, DI, guards | `nestjs-best-practices` |
| Prisma schema / client / CLI | `prisma-orm-setup`, `prisma-client-api`, `prisma-cli` |
| Postgres schema & queries | `supabase-postgres-best-practices` (generic Postgres rules) |
| Redis | `redis-core`, `redis-connections`, `redis-security`, `redis-observability` |
| Tests first | `test-driven-development` |
| Browser E2E checks | `webapp-testing` |

User-level skills also apply here: `ui-styling` (shadcn/Tailwind), `ui-ux-pro-max`, `design-system`,
`nestjs-security-scan`, `owasp-web`, `api-security`, `auth-security`, `docker-security`,
`devsecops`, and the `gstack-*` workflow skills (`gstack-verify`, `gstack-investigate`,
`gstack-review`, `gstack-qa`, `gstack-benchmark`, `gstack-cso`).

## Rules

- **Library versions win over skills.** Skills are snapshots (see `.claude/skills-lock.json`).
  When a skill and the installed package's types/docs disagree, follow the installed package.
  `prisma-*` skills target Prisma ORM 7; the R3F skill targets fiber 9 / drei 10 / React 19.
- **3D budget:** WebGL2 baseline; design for a mid-range laptop at 60 fps and a phone fallback.
  Instance repeated props, compress meshes with meshopt, keep each GLB within its `assetRegistry.ts` budget
  (checked by `tests/assets`), lazy-load zones, dispose GPU resources on unmount, respect `prefers-reduced-motion`.
- **Economy and progression are server-authoritative.** CA Coins, CA Gems, XP, ranks and rewards
  change only in NestJS services inside DB transactions, never from client-side state.
- **RBAC everywhere:** STUDENT, MENTOR, COMPANY_OWNER, ADMIN, SUPER_ADMIN (passes every role check).
  Guard every endpoint and socket event.
- **Secrets:** never read, print or commit `.env` files, keys or tokens. Project settings deny
  reading them.
- **Testing:** Vitest everywhere: frontend units, jsdom component tests and `tests/assets` (GLB checks), backend
  units, and backend integration tests over HTTP against the built server. Playwright for E2E once it is added (needs
  approval as a new dependency). A task is done when its tests pass and you ran them.
- **Skill hygiene:** do not install new skills without the vetting steps in
  `SKILL_SECURITY_AUDIT.md`; record each one in `.claude/skills-lock.json`.
