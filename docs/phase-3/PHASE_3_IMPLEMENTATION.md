# Phase 3: Developer Life & Virtual Companies

Status: **Slices 1, 2, 2.1, 2.2 and 2.3 implemented** (2026-12-13). The order of the remaining slices (3.1–3.9) is in [PHASE_3_ROADMAP.md](PHASE_3_ROADMAP.md); none has started. Each slice adds its own documents when it is built. Nothing here describes unbuilt functionality as working.

## Audit (start of Phase 3)

| Item | Finding |
|---|---|
| Git | `main`, clean, HEAD `da88da7` (Phase 2 committed) |
| Node / npm | 20.20.0 / 11.19.1. Node 20 is end-of-life, but it is installed; every package is pinned to a release that supports it. |
| Backend / auth / database | None existed. Slice 1 introduces the only auth system and the only user table. |
| Docker | Engine 29.8.2; Docker Desktop was stopped and was started. Other projects' containers (FinCore, task manager) were left untouched. |
| Frontend | React 19 + Vite 8 + R3F, no router, local-only avatar preference |
| Skills used | `prisma-orm-setup`, `prisma-cli`, `supabase-postgres-best-practices`, `nestjs-best-practices`, `test-driven-development` |

## Version decisions (Node 20)

| Package | Pinned | Why |
|---|---|---|
| prisma / @prisma/client / @prisma/adapter-pg | 7.10.1 | npm `latest` is the 8.0 RC (needs Node ≥ 22.18) |
| @nestjs/* | 12.6.3 (swagger 12.1.3, jwt 12.0.5, throttler 6.8.0) | ESM-only; Node ≥ 20 |
| helmet | 8.3.1 | 9.x needs Node ≥ 22 |
| react-router | 7.18.7 | 8.x needs Node ≥ 22.22 |
| PostgreSQL | 17-alpine (Docker) | |

npm 11 blocks dependency install scripts by default. Prisma's two scripts (engine download) are approved in `backend/package.json → allowScripts`; `@scarf/scarf` (install telemetry) is denied.

## Architecture

```
CodeArena/
  docker-compose.yml           postgres 17 on 127.0.0.1:54329 (password from git-ignored .env)
  infra/postgres/init/         creates the separate codearena_test database
  src/                         React app: world (/), sign-in (/signin), developer (/developer)
    app/                       router, shell, route guards
    lib/api/client.ts          fetch wrapper: cookie session, CSRF header, envelopes, typed errors
    features/session/          session store, avatar server sync
    features/developer/api.ts  typed API calls
  backend/                     NestJS modular monolith (ESM, tsc build, own package.json)
    prisma/                    schema, migrations, idempotent seed, seed-data/ranks.ts
    src/common/                guards (CSRF, session, roles), envelope interceptor, error filter
    src/modules/               auth · developer-profile · career (domain/ is pure TS) · audit · health
    scripts/grant-role.ts      operator CLI for elevated roles (audited)
    test/unit · test/integration
```

Responses are `{ data, meta? }` and errors are `{ error: { code, message, details? } }`. OpenAPI is served at `/api/docs` (JSON at `/api/docs-json`).

## Slice status

| # | Slice | Status |
|---|---|---|
| 1 | Backend foundation, Prisma schema, auth, developer profile, career ranks, promotion evaluation, audit log, profile/career UI | **Done** |
| 2 | Skill categories and tree, assessment engine (multiple choice + sandboxed code), skill verification, mentor review, career integration, skills/assessment/mentor UI | **Done**: see [SKILLS_ASSESSMENTS.md](SKILLS_ASSESSMENTS.md) |
| 2.1 | Versioned assessment authoring and Advanced / Expert catalog | **Done** |
| 2.2 | Complete Intermediate coverage and end-to-end skill progression | **Done** |
| 2.3 | Deployment readiness: dev DB brought up to date with a tested backup, runner admission control, production config, deployment guide | **Done**: see below |
| 3.1 | Projects: lifecycle, snapshots, structured mentor verification, history, public portfolio | **Done**: see [PROJECTS_SYSTEM.md](PROJECTS_SYSTEM.md) |
| 3.2–3.9 | Project quality and XP/REP ledger, activity, companies, recruitment, contracts, economy, office, release audit | Planned: see [PHASE_3_ROADMAP.md](PHASE_3_ROADMAP.md) (this order replaces the earlier 3–9 numbering) |

## Slice 1: what was built

**Database** (migration `20261212191306_slice1_identity_career`, applied to `codearena` and `codearena_test`):
- `users`, `developer_profiles`, `developer_ranks`, `rank_requirements`, `career_history`, `audit_logs`.
- Database-level rules: CHECK constraints for XP/REP ≥ 0, rank level 1–7, a lower-case email and a non-blank display name; a trigger makes `audit_logs` append-only. Details in `DATABASE_SCHEMA.md`.
- Seed: 7 ranks and 44 requirement rows. It is idempotent and never overwrites administrator edits.

**API:** 13 endpoints (see `API_REFERENCE.md`): register, login, logout, session probe, me, profile get/update, career ladder, my career, promotion request, admin requirement editing, admin audit log, health.

**Promotion** (`DEVELOPER_CAREER.md`):
- Configurable requirements per rank, evaluated by a pure function from server-side data.
- Promotion runs in a serializable transaction with an optimistic rank check, writes career history and an audit entry, and refuses with the full checklist when requirements are unmet.
- XP alone never promotes.

**Frontend:**
- Sign-in / create-account page.
- Developer page: profile, the seven-rank ladder, the server-evaluated next-rank checklist, promotion request, profile and avatar editing, career history.
- Header account area.
- The Phase 2 avatar now syncs to the server profile when signed in (server wins on sign-in).
- The 3D world keeps working when the API is offline.

**Fixed along the way (Phase 2 bug):** under React StrictMode (dev), the avatar animator was disposed and then reused, throwing on every frame. It is now created per effect run; there is a regression test.

## Slice 2: what was built

- **Database:** migration `20261213093541_slice2_skills_assessments`, additive. It has 11 new tables with CHECK constraints, partial unique indexes (one in-progress attempt, one pending review, one active assessment per level or rank) and append-only triggers on `skill_reviews` and `skill_progress_events`. A data step moved `VERIFIED_SKILLS.minLevel` to the 1–4 scale, with audit rows. Applied to the development database without data loss; the user count was unchanged.
- **Seed (create-only, idempotent):** 6 categories, 12 skills, 48 level rules, 4 prerequisites, 16 assessments (68 questions, 3 coding tasks). A second run created nothing.
- **Backend:** `SkillsModule` (skills, assessments, verification controllers), `SkillProgressService.grantLevel` as the only writer of `developer_skills`, and `CodeRunner` (Docker sandbox, digest-pinned, or disabled). `CareerMetricsService` reads verified skills and rank assessments. Per-route rate limits are configurable through `ASSESSMENT_RATE_LIMIT`, `VERIFICATION_RATE_LIMIT`, `REVIEW_RATE_LIMIT` and `PROMOTION_RATE_LIMIT`.
- **Frontend:** `/skills`, `/skills/:code`, `/assessments/attempts/:id`, `/skills/history` and `/mentor/reviews`, plus header links (Reviews only for mentors and admins) and checklist actions on `/developer`.

## Slice 2.1 implementation and verification

- Reuses SkillsModule, existing global guards, scoring, mentor review and Docker execution. The new admin controller and transactional service live in backend/src/modules/assessments. Read [the contracts](API_REFERENCE.md#assessment-authoring-slice-21) and [coverage matrix](SKILLS_ASSESSMENTS.md#seed-coverage).
- The lazy admin workspace at /admin/assessments includes search, filters, pagination, JSON test editing, question order, preview, server validation, publication, version history and archival. Only ADMIN and SUPER_ADMIN see this workspace.
- One additive migration, 20261213152000_slice21_authoring, preserves historical IDs and adopts legacy active rows as published version 1. Each successor has its own immutable publication and question IDs. See [database notes](DATABASE_SCHEMA.md).
- For a separate development installation, run npm run api:build, npm --prefix backend run prisma:deploy and npm --prefix backend run db:seed against the intended development database before starting the updated API. The integration suite applies migrations and reference data to the dedicated test database only. No reset is required.
- Slice 2.1 brought the seed to 40 targets, with 18 new quizzes and six JavaScript challenges. Legacy weights default to one. Historical passes remain valid. Seeding skips existing codes and occupied publication targets.
- The runner stays disabled in production. Validation checks content shape and budgets without executing authored starter code. Reviewers must still verify semantic correctness. Draft edits retain audit metadata and published snapshots, without per-edit draft recovery.

### Slice 2.1 test run

| Check | Result |
|---|---|
| Frontend and asset tests including jsdom authoring interactions | 107 passed in 18 files |
| Backend unit tests including upper-level reference cases | 100 passed in 6 files |
| Backend HTTP integration with PostgreSQL and Docker | 65 passed in 6 files |
| Frontend production build, backend build, both typechecks and lint | Passed |

Integration coverage includes duplicate publication, stale edits, frozen questions, weighted Docker evaluation, preservation of old submissions, cross-version limits and an Advanced to Expert JavaScript path with evidence and mentor decisions. That test originally started from an Intermediate fixture. Slice 2.2 replaces the fixture with the complete learner workflow.

## Slice 2.2 implementation and verification

[The catalog](SKILLS_ASSESSMENTS.md#seed-coverage) covers all 12 skills at all four levels. The nine additions use the existing assessment tables, publication guards, scoring and mentor workflow. There are no new migrations, endpoints or dependencies. On an existing Slice 2.1 database, rebuild with `npm run api:build` before running `npm --prefix backend run db:seed` against the intended database. The seed skips existing codes and targets with an active publication, preserving administrator edits and archived versions. No reset is required.

The integration suite creates fresh learners and verifies all 12 paths through HTTP. Each learner earns prerequisite skills, submits assessments, requests review, supplies evidence where required and receives mentor decisions. The suite checks history and the Junior skill count at each stage. It also checks that a failed quiz cannot enter review and that three approved Intermediate skills meet only the skills portion of the Junior requirements.

## Slice 2.3 implementation and verification

Starting point: [PHASE_3_ARCHITECTURE_AUDIT.md](PHASE_3_ARCHITECTURE_AUDIT.md). Findings closed here: S1, S2, S3, S10, T1, T2 and T3. The status of every finding is tracked in [SECURITY_REVIEW.md](SECURITY_REVIEW.md).

- **Dev database.**
  - Backed up with `pg_dump -Fc` to the git-ignored `backups/` folder. The backup was restored into a scratch database, the row counts matched, and the scratch database was dropped.
  - Then `migrate deploy` applied `20261213152000_slice21_authoring` and the idempotent seed ran (33 new assessments, 49 in total).
  - The new migration `20261213190000_slice23_scoring_claim` was applied after that. There was no reset.
  - Users (4), profiles (4), attempts (1), audit rows (15) and rank requirements (44) were unchanged. A second seed run created nothing.
- **Code runner.** `RunSlots` bounds admission to 2 running, 8 waiting and 1 per user. A busy runner answers `RUNNER_BUSY` instead of queueing without limit. A practical submission claims its attempt (`scoring_started_at`) before any container starts. The user id is not sent into the sandbox.
- **Configuration.** `API_DOCS` controls `/api/docs` (default off in production). `HOST` sets the bind address (default `127.0.0.1`).
- **Frontend copy.** The Developer Tower panel lists all seven ranks and describes accounts and avatar sync correctly.
- **Docs.** [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md), [SECURITY_REVIEW.md](SECURITY_REVIEW.md), [TEST_REPORT.md](TEST_REPORT.md) and [PHASE_3_ROADMAP.md](PHASE_3_ROADMAP.md) were added, and `CLAUDE.md` was synced.
- **Not done (needs a decision):**
  - The DISTINGUISHED skill count (D1) is unchanged; it is proposed in the roadmap.
  - No CI workflow was added.
  - The feature branch was not merged.

## Slice 3.1 implementation and verification

Developers create, edit, publish, archive and restore projects, link them to technologies and existing skills, and submit a frozen snapshot for mentor verification. Mentors review with six rated criteria and feedback. A public portfolio lists public, published projects. Details: [PROJECTS_SYSTEM.md](PROJECTS_SYSTEM.md), [PROJECTS_API.md](PROJECTS_API.md), [PROJECTS_SECURITY_REVIEW.md](PROJECTS_SECURITY_REVIEW.md), [PROJECTS_TEST_REPORT.md](PROJECTS_TEST_REPORT.md).

- **Database.** The additive migration `20261213210000_slice31_projects` (seven tables, see [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)) and a create-only seed of 62 technologies. The dev database was backed up and the backup restore-tested before the migration was applied; existing row counts were unchanged.
- **Backend.** A new `projects` module: owner, mentor and portfolio controllers, pure domain rules, row locks, conditional updates, history events and audit entries. No new dependency.
- **Frontend.** `/projects` (dashboard, form, detail, submit, history), `/mentor/project-reviews`, and `/portfolio/:name`. A Projects link appears in the top bar for signed-in users; skill and project review pages link to each other.
- **Not wired yet:** a decision grants no XP, REP or rank, and `CareerMetricsService` still counts 0 verified projects. Both belong to Slice 3.2.

## Historical verification for Slice 2

| Check | Command | Result |
|---|---|---|
| Frontend typecheck | `npm run typecheck` | ✅ |
| Lint (frontend + backend) | `npm run lint` | ✅ 0 problems |
| Frontend tests | `npm test` | ✅ 99/99 |
| Frontend build | `npm run build` | ✅ |
| Backend typecheck | `npm run api:typecheck` | ✅ |
| Backend unit tests | `npm run api:test` | ✅ 84/84 (Slice 1: 49) |
| Backend integration tests (real PostgreSQL, built server over HTTP, Docker sandbox) | `npm run api:test:integration` | ✅ 59/59 (Slice 1: 32; Slice 2 adds 27 in `skills.test.ts`) |
| Migration applied and verified in PostgreSQL | `prisma migrate dev` / `deploy` + catalog queries | ✅ constraints and trigger present |

**Browser** (Vite dev server with proxy, API on :3000, dev database):
- `/developer` redirects visitors to sign-in.
- Created an account through the form and landed on `/developer` with the Intern ladder and checklist.
- Avatar change saved to the server profile.
- The session cookie is not readable from JavaScript.
- Sign-out ends the session.
- Signing back in restores the server avatar over a local change.
- The 3D world loads in dev mode with the avatar animating, and the console shows no new errors.

**Slice 2 browser check** (same setup):
- `/skills` renders the public catalogue for visitors.
- A new developer sees Beginner available and higher levels locked, with reasons.
- Starting an assessment shows the server-clock countdown. Submitting 2 of 5 answers was scored 40% by the server, with per-question results.
- `/skills/history` lists the event and the attempt.
- `/developer` links "Verify skills" and starts the Junior technical assessment.
- A MENTOR account sees the Reviews link and an empty queue.
- At 375 px wide there is no horizontal overflow.
- The console shows no errors.

**Accounts created during verification (dev database only):** `skills-ui-a629cc@test.codearena.local` and `mentor-ui-01ace7@test.codearena.local` (Slice 2, both MENTOR via the operator CLI; passwords were random, generated in the page and never stored). `smoke@example.com` (API smoke test) and `uitest-7f3a@test.codearena.local` (UI test). Integration tests create uniquely named accounts in `codearena_test` only.

## Known limitations

- Projects have no media: there is no upload or storage system, so the UI draws a generated cover. Public portfolio text and links cannot yet be reported or hidden by an admin (see [PROJECTS_SECURITY_REVIEW.md](PROJECTS_SECURITY_REVIEW.md#residual-risks)).
- Verified skills and the rank technical assessment are live (Slice 2). Projects, review scores, active weeks and mentor approval of promotions arrive in Slice 4+, so nobody can be promoted with the seeded requirements yet. Only JUNIOR's technical assessment is seeded.
- All 12 skills have Intermediate content. Four Intermediate tasks require the JavaScript runner, which remains disabled in production.
- Practical assessments need Docker and the pinned `node:22-alpine` image on the API host. Production enforces `CODE_RUNNER=disabled` until a dedicated, isolated runner host exists (a container sharing the API host's Docker daemon is not a production sandbox).
- The populated mentor queue and approval flow are covered by integration tests; the browser check saw only the empty queue.
- XP and REP have no earning path yet (Slice 5 adds their ledgers). They are 0 for every account.
- Sessions last 12 hours, with no refresh token. Logout revokes all of the user's sessions.
- The rate limiter keys by client IP. Behind the Vite proxy every request comes from 127.0.0.1; set `TRUST_PROXY` for a real reverse proxy.
- `npm audit` reports a ReDoS advisory in `effect`, used only by the Prisma CLI's config loader (dev-time, not in the server runtime). The suggested fix is a downgrade to Prisma 6, so it is accepted and documented.
- The database owner role can still `TRUNCATE audit_logs` (row triggers don't fire). Production should run the app as a non-owner role without TRUNCATE.
- Authoring has jsdom component tests. Browser layout and full navigation with a live admin account still need manual verification.
