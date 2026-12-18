# Phase 3 architecture audit

Audit date: 2026-12-13. Branch `feat/assessment-authoring`, HEAD `16c6484`, clean working tree.
This is a read-only audit: no application code, schema or database was changed. Details already covered elsewhere are linked, not repeated:
[PHASE_3_IMPLEMENTATION.md](PHASE_3_IMPLEMENTATION.md) (slice history), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md),
[API_REFERENCE.md](API_REFERENCE.md), [DEVELOPER_CAREER.md](DEVELOPER_CAREER.md), [SKILLS_ASSESSMENTS.md](SKILLS_ASSESSMENTS.md),
and `docs/3d/*` for Phases 1–2.

## 1. Git baseline

| Ref | Commit | Content |
|---|---|---|
| `main` = `origin/main` | `d28fb99` | Phase 3 Slice 2 (skills, assessments, mentor review) |
| `feat/assessment-authoring` (HEAD, local only, not pushed) | `03345dc` | Slice 2.1: versioned assessment authoring, Advanced/Expert catalog |
| | `16c6484` | Slice 2.2: full Intermediate coverage, end-to-end progression tests |
| earlier | `2777ae1`, `da88da7`, `592df19` | Slice 1, Phase 2, Phase 1 |

All four commits named in the Phase 3 brief exist. The branch is 2 commits ahead of `main` (39 files, +3,013 / −82), adds `jsdom` as a dev dependency for component tests, and has not been merged or pushed.

## 2. Verified baseline (run during this audit)

| Gate | Command | Result |
|---|---|---|
| Frontend typecheck | `npm run typecheck` | pass |
| Lint (frontend + backend) | `npm run lint` | pass, 0 problems |
| Frontend tests | `npm test` | 107 / 107 in 18 files |
| Frontend production build | `npm run build` | pass |
| Backend typecheck | `npm run api:typecheck` | pass |
| Backend unit tests | `npm run api:test` | 113 / 113 in 7 files |
| Backend integration (real PostgreSQL `codearena_test`, built server over HTTP, Docker sandbox) | `npm run api:test:integration` | 78 / 78 in 6 files |
| Frontend production dependency audit | `npm audit --omit=dev` | 0 vulnerabilities |
| Backend dependency audit | `npm --prefix backend audit --omit=dev` | 3 high, all `effect` via the `prisma` CLI's config loader (dev tooling, not in the server runtime; already accepted in PHASE_3_IMPLEMENTATION) |
| Dev database migration status | `prisma migrate status` (read-only) | **`20261213152000_slice21_authoring` not applied to `codearena`** |

No browser test was run during this audit.

## 3. Architecture

**Frontend** (`src/`): React 19.3, Vite 8, TypeScript 6.0, react-router 7 (data router), Zustand 5, Tailwind 4, lucide-react. Pages are lazy-loaded. `lib/api/client.ts` handles the cookie session, the CSRF header, the response envelope and typed errors.

**3D** (`src/features/world`, `src/three`, `src/features/character`, `src/features/locations`): R3F 9.8 / drei 10.7 / three 0.187, demand rendering, lazy districts, 2D fallback, a mobile controller, and an interaction registry (`locations.ts`) with three panel kinds (`developer-tower`, `district-info`, `preview`). Per-frame state lives in `CharacterRuntime`, outside React.

**Backend** (`backend/`): NestJS 12 ESM modular monolith with Prisma 7.10.1 and `@prisma/adapter-pg` on PostgreSQL 17.
- Global guards, in order: Throttler, CSRF header, Session (JWT cookie re-checked against the DB on every request), Roles.
- Global ValidationPipe with `whitelist` and `forbidNonWhitelisted`.
- Response envelope interceptor and an error filter.
- OpenAPI at `/api/docs`.

**Infrastructure:**
- `docker-compose.yml` runs only Postgres, bound to `127.0.0.1:54329`.
- `infra/postgres/init` creates `codearena_test`.
- Practical assessments run in Docker containers of the digest-pinned `node:22-alpine` image (image present locally).
- There is no CI workflow, no API Dockerfile, no reverse-proxy configuration and no backup procedure.

**Dependency map (backend modules):**

```
AppModule ─ Config(global) · Prisma · Jwt(global) · Throttler · Audit
          ├ Auth ───────────── Audit
          ├ DeveloperProfile ─ Audit
          ├ Career ─────────── Audit, CareerMetricsService ─► developer_skills, assessment_attempts
          └ Skills (Skills, Assessments, Authoring, Verification controllers)
                ├ SkillProgressService  (only writer of developer_skills)
                ├ CodeRunner (Docker | Disabled)
                └ exports SkillsService
```

## 4. Implemented modules

| Area | Evidence |
|---|---|
| Auth | `auth.controller/service`: register, login, logout (revokes all sessions via `tokenVersion`), session probe, me. scrypt hashes, constant-time compare, dummy hash for unknown emails, httpOnly `SameSite=Lax` cookie, `Secure` in production |
| Profile | `GET/PATCH /developer/profile`: only `displayName`, `headline`, `avatar` are editable |
| Career | 7 ranks, 44 requirement rows, pure evaluation (`domain/promotion.ts`), serializable promotion transaction, history, admin requirement edits (audited) |
| Skills | 6 categories, 12 skills, 4 levels, prerequisites, level rules, public catalogue and tree, admin editing |
| Assessments | MCQ and practical code, server timer, daily attempt limit, server scoring, hidden tests never leave the API, digest-pinned sandbox |
| Authoring (2.1) | Versioned series, draft → publish → archive with revision checks, immutable published versions, preview, validation, history, admin-only UI at `/admin/assessments` |
| Catalog (2.2) | All 12 skills × 4 levels plus the Junior rank technical assessment (49 seeded targets per SKILLS_ASSESSMENTS.md) |
| Verification | Evidence (https only, ≤ 500 chars), mentor queue excluding the reviewer's own requests, self-review forbidden, decide-once by conditional update, approval grants a level in the same transaction |
| Audit | Append-only `audit_logs` (trigger), admin read endpoint |
| Operator | `role:grant` CLI, audited |

**Database entities (17 models, 3 migrations):** `users`, `developer_profiles`, `developer_ranks`, `rank_requirements`, `career_history`, `audit_logs`, `skill_categories`, `skills`, `skill_prerequisites`, `skill_level_requirements`, `assessments`, `assessment_questions`, `assessment_attempts`, `developer_skills`, `skill_verification_requests`, `skill_reviews`, `skill_progress_events`.

**API:** 43 endpoints. 8 are public: health, register, login, session, career ranks, and three skill catalogue routes. Admin routes are `ADMIN` (SUPER_ADMIN passes every role check) and mentor routes are `MENTOR`/`ADMIN`.

**Frontend routes:**

| Access | Routes |
|---|---|
| Public | `/`, `/signin`, `/skills`, `/skills/:code` |
| Session required | `/developer`, `/skills/history`, `/assessments/attempts/:id` |
| Reviewers | `/mentor/reviews` |
| Admins | `/admin/assessments` with `new`, `:id/edit`, `:id/preview`, `:id/history` |

## 5. Module status against the Phase 3 brief

| Module | Status | What exists / what is missing |
|---|---|---|
| A Developer identity | **Partial** | Exists: display name (unique, acts as the handle), 120-character headline, avatar, rank, career history, skill progress. Missing: biography, public profile and portfolio page, XP/REP history, projects, achievements, learning activity |
| B Skills and assessments | **Complete (core)** | Missing: skill analytics, and project evidence beyond a single URL |
| C Career ranks | **Partial** | The engine and dashboard (`/developer`) work. No one can reach Junior: XP has no earning path, projects, code quality, active weeks and promotion approval have no data source, and only the Junior technical assessment exists. DISTINGUISHED requires 14 Expert skills, but only 12 skills exist (see D1) |
| D Projects | Missing | |
| E Developer activity | Missing | `skill_progress_events` is the only activity history |
| F Virtual companies | Missing | Only the `COMPANY_OWNER` role value exists |
| G Recruitment | Missing | |
| H Contracts | Missing | |
| I Virtual economy | Missing | Integer `xp` and `rep` columns with `CHECK ≥ 0`, no ledger, no coins |
| J World integration | **Partial** | The Developer Tower panel (avatar editing) and avatar sync exist. 3D panels never link to the 2D routes, and the tower copy is stale (see T3) |

## 6. Security review

This section is a snapshot from the audit date. Current status per finding is in [SECURITY_REVIEW.md](SECURITY_REVIEW.md); S1, S2, S3 and S10 were fixed in Slice 2.3.

Controls confirmed in code:
- Unknown request fields are rejected.
- "My" data is always scoped by the session user, and other users' attempts return 404.
- The role is re-read from the database on every request.
- CSRF header and `SameSite=Lax` cookie.
- Hidden tests and expected outputs never enter the sandbox or responses.
- Sandbox: no network, read-only filesystem, all capabilities dropped, non-root, memory/CPU/pid/file limits, 15 s wall clock, 64 KB output cap.
- Production forces `CODE_RUNNER=disabled`.
- Evidence links render with `rel="noopener noreferrer nofollow"`, and `dangerouslySetInnerHTML` is not used anywhere.
- Progression writes run in transactions with conditional updates and partial unique indexes.
- Audit, review and skill-event tables are append-only.

Findings, highest first:

| ID | Severity | Finding | Recommendation |
|---|---|---|---|
| S1 | High (operational) | The dev DB `codearena` lacks migration `20261213152000_slice21_authoring`. An API built from this branch would fail on the new assessment columns against the dev DB. Integration tests pass only because they migrate `codearena_test` | In Slice 2.3, with approval: `prisma migrate deploy` then the idempotent seed against `codearena` (no reset) |
| S2 | Medium | Code-runner resource exhaustion. The wait queue is unbounded, and `submit` runs the sandbox **before** claiming the attempt, so parallel submissions of one attempt each start a container (only one result is stored). Limits are 2 containers at a time and 20 requests/min/IP | Bound the queue and fail fast with `RUNNER_BUSY`. Claim the attempt (status or row lock) before execution. Add a per-user in-flight limit |
| S3 | Medium | Swagger UI and JSON are served publicly in every environment, including production | Disable or put behind an admin role in production |
| S4 | Medium | The rate limiter is in memory and keyed by IP. It does not work across several instances, and there is no per-account login throttle | Redis store once horizontal scaling is planned; per-email login backoff |
| S5 | Medium (documented) | The app runs as the database owner, which can `TRUNCATE audit_logs` (row triggers don't fire) | Production uses a non-owner role without TRUNCATE (Slice 2.3 deployment guide) |
| S6 | Low | One admin can author **and** publish their own assessment (no second reviewer) | Optional two-person rule for publication |
| S7 | Low | Registration answers `EMAIL_TAKEN`, so it reveals which emails have accounts (rate limited) | Accept, or move to an email-verification flow later |
| S8 | Low | Every mentor sees every pending request, including submissions and evidence (only self-review is blocked) | Acceptable at this scale; add assignment and conflict-of-interest rules with companies (Slice 3.4+) |
| S9 | Info | Node 20 is end-of-life and pins Prisma 7, helmet 8 and react-router 7 | Plan a Node 22 upgrade as its own slice |
| S10 | Info | The API binds to `127.0.0.1` in code | Fine behind a local reverse proxy; make it configurable for container deployment |

## 7. Data integrity

| ID | Finding | Proposed handling (needs approval; not changed) |
|---|---|---|
| D1 | DISTINGUISHED's `VERIFIED_SKILLS` is `{count: 14, minLevel: 4}`, but only 12 skills exist, so the rank is unreachable | Lower to 12 through the audited admin endpoint, or add skills before anyone nears that rank |
| D2 | Ranks above Junior have a `TECHNICAL_ASSESSMENT` requirement but no rank assessment exists | Author them through `/admin/assessments` (no code change) |
| D3 | `MIN_XP`, `MIN_REP`, `VERIFIED_PROJECTS`, `MIN_AVERAGE_CODE_QUALITY`, `ACTIVE_WEEKS` and `MENTOR_APPROVAL` have no data source, so nobody can be promoted. This is by design until those systems exist | Slices 3.1–3.3 supply the sources |
| D4 | `assessments` has both `status` and the older `is_active` flag. Reads check both | Keep until a documented cleanup migration |

## 8. Technical debt (repository findings)

- T1: `CLAUDE.md` still says "Slices 1–2 done", but the branch contains 2.1 and 2.2.
- T2: The slice numbering in `PHASE_3_IMPLEMENTATION.md` (3 = companies, 4 = projects, …) differs from the new roadmap. [PHASE_3_ROADMAP.md](PHASE_3_ROADMAP.md) supersedes it.
- T3: Developer Tower copy in `src/features/locations/registry/locations.ts` is stale. It says the profile arrives "once accounts exist" and that the ladder ends at "Principal Engineer". No 3D panel links to `/developer` or `/skills`.
- T4: No CI pipeline, API container image, deployment guide or backup and restore procedure.
- T5: No Playwright end-to-end suite, although `CLAUDE.md` names Playwright for E2E. Browser checks so far were manual.
- T6: In `Assessment` and `AssessmentQuestion`, the Slice 2.1 fields were prepended in `schema.prisma`. This is cosmetic, with no migration impact.
- T7: The feature branch exists only locally (not pushed), so it is a single copy.
- T8: Four documents named in the brief overlap existing ones:
  - `DATABASE_DESIGN.md` overlaps `DATABASE_SCHEMA.md`;
  - `SECURITY_REVIEW.md`, `TEST_REPORT.md` and `DEPLOYMENT_GUIDE.md` do not exist yet.
  - Proposal: keep `DATABASE_SCHEMA.md` as the database document, and create the other three in Slice 2.3.

## 9. Blockers and dependencies

- Merging `feat/assessment-authoring` into `main` is the user's decision. Every later slice should start from it.
- Applying S1 to the dev DB is a database operation and needs explicit approval.
- Career promotion depends on projects (3.1/3.2), activity (3.3) and a reward ledger (3.2) before any rank is reachable.
- Companies (3.4) come before recruitment (3.5) and contracts (3.6). Salary (3.7) depends on contracts and the ledger.
- Production code execution needs a separately approved isolated runner host. It is out of scope until then.

The prioritized sequence, acceptance criteria and risks are in [PHASE_3_ROADMAP.md](PHASE_3_ROADMAP.md).
