# API Reference (Slices 1–3.1)

Base path `/api`. Interactive OpenAPI docs are at `/api/docs`, with the JSON at `/api/docs-json`; both are generated from the controllers and DTOs. Since Slice 2.3 they are served only when `API_DOCS=true`, which is the default outside production and off by default in production.

## Conventions

| Topic | Rule |
|---|---|
| Success | `{ "data": … }`; lists are `{ "data": [...], "meta": { "page", "pageSize", "total" } }` |
| Error | `{ "error": { "code": "…", "message": "…", "details"?: … } }`, with codes listed in `backend/src/common/http/api-error.ts` |
| Session | httpOnly cookie `ca_session` (`SameSite=Lax`, `Path=/api`, `Secure` in production), 12 h |
| CSRF | POST/PUT/PATCH/DELETE must send `X-CodeArena-Request: 1`; otherwise **403** `CSRF_HEADER_MISSING` |
| Validation | Unknown body fields are rejected (**400**), never silently dropped. This blocks mass assignment of rank, XP, REP, role or owner ids. |
| Identity | "My" endpoints take the user from the session only. No endpoint accepts a user or profile id for reads or writes of personal data (no IDOR surface). |
| Rate limits | 300 requests/min per client overall; login and register `AUTH_RATE_LIMIT`/min (default 10); promotion requests `PROMOTION_RATE_LIMIT` (10/min); assessment start/submit `ASSESSMENT_RATE_LIMIT` (20/min); verification requests `VERIFICATION_RATE_LIMIT` (10/min); review decisions `REVIEW_RATE_LIMIT` (30/min); project mutations `PROJECT_RATE_LIMIT` (30/min); project review decisions `PROJECT_REVIEW_RATE_LIMIT` (30/min); public portfolio reads `PORTFOLIO_RATE_LIMIT` (60/min) → **429** `RATE_LIMITED` |
| Roles | `@Roles(...)` is checked server-side by `RolesGuard`. SUPER_ADMIN passes every role check. |

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | public | Liveness + database round trip |
| POST | `/auth/register` | public | `{ email, password (10–128), displayName (3–32) }` → 201 user + session cookie. 409 `EMAIL_TAKEN` / `DISPLAY_NAME_TAKEN`. Role is always STUDENT. |
| POST | `/auth/login` | public | `{ email, password }` → 200 user + cookie. 401 `INVALID_CREDENTIALS` (same answer for unknown email). 403 `ACCOUNT_SUSPENDED`. |
| POST | `/auth/logout` | session | Revokes **all** of the user's sessions (token version bump) and clears the cookie |
| GET | `/auth/session` | public | The signed-in user, or `null` for visitors (never 401) |
| GET | `/auth/me` | session | The signed-in user (401 when signed out) |
| GET | `/developer/profile` | session | Own profile: display name, headline, avatar, rank, XP, REP, role, member since |
| PATCH | `/developer/profile` | session | `{ displayName?, headline?, avatar?: { outfit, skinTone } }` only |
| GET | `/career/ranks` | public | The 7 ranks with their current requirements |
| GET | `/developer/career` | session | Rank, XP, REP, next rank, server evaluation (`eligible`, `checks[]`, `pendingCapabilities[]`), last 50 history events |
| POST | `/developer/career/promotions` | session | 201 `{ rank, evaluation }`, or 422 `PROMOTION_REQUIREMENTS_NOT_MET` with `details.evaluation`, 409 `ALREADY_TOP_RANK` / `CONCURRENT_UPDATE` |
| PUT | `/admin/career/ranks/:code/requirements/:kind` | ADMIN | `{ params, description? }`; 400 `INVALID_REQUIREMENT` for bad parameters |
| GET | `/admin/audit-logs?page&pageSize&action` | ADMIN | Paginated audit log (pageSize ≤ 100) |

### Skills and assessments (Slice 2)

Details and rules: [SKILLS_ASSESSMENTS.md](SKILLS_ASSESSMENTS.md).

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/skills/categories` | public | Active categories with skill counts |
| GET | `/skills/tree` | public (personal with session) | Categories → skills → 4 levels; signed in adds `myLevel`, per-level `status` (VERIFIED, IN_REVIEW, AVAILABLE, LOCKED) and `eligibility.reasons` |
| GET | `/skills/:code` | public (personal with session) | One skill, same shape; 404 for unknown or inactive |
| GET | `/developer/skills` | session | Own verified levels and verification requests with the latest review |
| GET | `/developer/skills/history?page&pageSize` | session | Own progress events (append-only), paginated |
| POST | `/assessments/:id/attempts` | session | Start or resume an attempt → 201 attempt view (no answer keys). 422 `NOT_ELIGIBLE` (`details`: reasons), 409 `ALREADY_PASSED` (rank), 503 `RUNNER_UNAVAILABLE` |
| GET | `/assessment-attempts/:id` | owner | Attempt view; result and submission once scored. Another user's attempt is 404 |
| POST | `/assessment-attempts/:id/submission` | owner | `{ answers?: [{ questionId, optionIds[] }] }` or `{ code? }` only → 200 scored view + `levelVerified`. 400 for unknown questions or options and for client score/passed/status fields; 409 `ATTEMPT_CLOSED` / `ATTEMPT_EXPIRED`. Practical only: 409 `SUBMISSION_IN_PROGRESS` while another request for the same attempt is being scored; 503 `RUNNER_BUSY` (`details.reason`: `owner-busy` when your other submission is running, `queue-full` when the runner queue is full). A refused submission ran nothing and the attempt stays open |
| GET | `/developer/assessment-attempts?page&pageSize` | session | Own attempts |
| GET | `/developer/rank-assessments` | session | Rank technical assessments, with `open` for the next rank until passed |
| POST | `/developer/skill-verifications` | session | `{ attemptId, evidenceUrl? (https), evidenceNotes? }` → 201. 409 `VERIFICATION_NOT_REQUIRED` (Beginner) / `CONFLICT` (attempt used or review pending), 400 `EVIDENCE_REQUIRED`, 422 `NOT_ELIGIBLE` |
| POST | `/developer/skill-verifications/:id/withdrawal` | owner | Withdraw a pending request; 409 `ALREADY_DECIDED` |
| GET | `/mentor/skill-reviews?status&page&pageSize` | MENTOR, ADMIN | Review queue, oldest first, never the caller's own requests |
| GET | `/mentor/skill-reviews/:id` | MENTOR, ADMIN | Evidence, attempt result and submitted answers or code, review history. 403 `SELF_REVIEW_FORBIDDEN` |
| POST | `/mentor/skill-reviews/:id/decision` | MENTOR, ADMIN | `{ decision: APPROVED \| REJECTED, feedback (10–2000) }`; approval grants the level atomically. 403 `SELF_REVIEW_FORBIDDEN`, 409 `ALREADY_DECIDED` |
| POST | `/admin/skills/categories` | ADMIN | `{ code, name, description, sortOrder? }` → 201, audited |
| PATCH | `/admin/skills/categories/:code` | ADMIN | `{ name?, description?, sortOrder?, isActive? }`, audited |
| POST | `/admin/skills` | ADMIN | `{ code, categoryCode, name, description, learningObjectives[], prerequisites?: [{ skillCode, level }] }` → 201 with 4 default level rules, audited |
| PATCH | `/admin/skills/:code` | ADMIN | Name, description, objectives, sort order, active flag, audited |
| PATCH | `/admin/skills/:code/levels/:level` | ADMIN | `{ description?, requiresEvidence?, requiresMentorReview? }`, audited |

### Assessment authoring (Slice 2.1)

Prefix every route below with `/api/admin/assessments`. All require ADMIN or SUPER_ADMIN. Use the same session cookie and mutation header as other admin routes. Authoring responses can contain answer keys. Keep them out of browser storage, shared caches and telemetry.

| Method | Suffix | Contract |
|---|---|---|
| GET | collection | Paginated summaries. Filters include `search` (title, skill name or code), `skillCode`, `status`, `level`, `kind`, `page`, `pageSize` (1–100). |
| POST | collection | Create a DRAFT from the document below. Returns the row with ID and revision. |
| GET | `/:id` | Admin detail, ordered questions, keys, explanations and practical cases. |
| PUT | `/:id` | Replace a draft document including its questions, options or cases. Supply current `revision` too. |
| GET | `/:id/preview` | Student projection with public examples, no keys, explanations or private test data. No attempt created. |
| GET | `/:id/validate` | Returns `{valid, errors}` for the saved document. Does not execute code. |
| POST | `/:id/publish` | Validate again, retire the prior publication in this series and publish atomically. |
| POST | `/:id/archive` | Stop new starts. Keep attempts and questions. |
| POST | `/:id/revise` | Copy the latest published or archived row into the next draft version. |
| GET | `/:id/history` | Version summaries and up to 100 recent audit events for the series. |

**Document format**

- Supply `title`, `instructions`, `kind`, `timeLimitSeconds` (1–86400, null allowed for quizzes), `passingScore` (1–100), `maxAttemptsPerDay` (1–100) and `questions`. Target either `skillCode` and `level`, or `rankCode` above INTERN.
- `MULTIPLE_CHOICE` accepts up to 50 ordered questions. Each has `prompt`, `options` (ordered objects with single lowercase letter `id` and `text`), `correctOptionIds`, `multiple`, `points` (1–1000), optional `explanation` and optional `difficulty` (skill level). Use 2–6 distinct options and at least one valid key to publish.
- `PRACTICAL_CODE` requires empty `questions` and a `practical` object with `language` set to `javascript`, `description`, `functionName`, `signature` such as `sum(items)`, `starterCode`, `maxSourceLength` (1–20000) and `tests`. Each case has `input` (JSON argument array), `expected` (JSON value), `hidden` and `points` (1–1000). Include a public example and a private case, with 30 cases maximum. Use compact documents within the HTTP body limit.
- Transition POSTs accept only the current integer `revision`. A stale write or duplicate transition returns 409. Reload before retrying. Invalid content returns 400, missing authentication 401 and insufficient role 403. Check the standard error details array for publication errors.
- Student attempt responses include the assessment version and practical source limit. They omit authoring keys and private case contents. Examples intentionally show their expected output. Submit only answers or code as before.

### Projects, project reviews and portfolios (Slice 3.1)

Full contract in [PROJECTS_API.md](PROJECTS_API.md). Summary:

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/projects/technologies` | public | Technology catalogue |
| GET | `/projects/summary` | session | Own counts and recent activity |
| GET, POST | `/projects` | session | List own projects (status, search, pagination); create a DRAFT |
| GET, PATCH | `/projects/:id` | owner | Read; edit content or visibility (optional `revision` guard) |
| POST | `/projects/:id/publish` · `/archive` · `/restore` | owner | Lifecycle transitions |
| POST | `/projects/:id/submit` | owner | Submit the current revision for verification (snapshot) |
| POST | `/projects/:id/submissions/:sid/withdrawal` | owner | Withdraw an open submission |
| GET | `/projects/:id/submissions` · `/history` | owner | Submissions with snapshots and reviews; event timeline |
| GET | `/mentor/project-submissions` · `/:id` | MENTOR, ADMIN | Queue (never your own) and frozen submission |
| POST | `/mentor/project-submissions/:id/review` | MENTOR, ADMIN | Decision, feedback and six criterion ratings; grants nothing |
| GET | `/portfolio/:name` · `/projects` · `/projects/:id` | public | Public, published projects only; every miss is the same 404 |

Another developer's project is always 404. New error codes: `PROJECT_UNDER_REVIEW`, `SUBMISSION_PENDING`, `ALREADY_VERIFIED`, `PROJECT_LIMIT_REACHED`.

### Economy and jobs

Wallet, history, shop purchases, job shifts and repainting: see the endpoint table in `ECONOMY.md`.

## Example

```http
POST /api/developer/career/promotions
Cookie: ca_session=…
X-CodeArena-Request: 1

422 Unprocessable Entity
{ "error": { "code": "PROMOTION_REQUIREMENTS_NOT_MET",
  "message": "Not every requirement for the next rank is met yet",
  "details": { "target": "JUNIOR", "evaluation": { "eligible": false, "checks": [
    { "kind": "MIN_XP", "description": "Earn 1,000 XP from learning and projects", "met": false, "current": 0, "required": 1000 } ],
    "pendingCapabilities": ["VERIFIED_PROJECTS", "MIN_AVERAGE_CODE_QUALITY"] } } } }
```

## Running locally

```powershell
npm run db:up
```
```powershell
npm --prefix backend run prisma:deploy
```
```powershell
npm run api:build
```
```powershell
npm --prefix backend run db:seed
```
```powershell
npm run api:start
```
```powershell
npm run dev
```

Practical assessments need the sandbox image once: `docker pull node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498`.

The first time, copy `.env.example` → `.env` and `backend/.env.example` → `backend/.env`, with a real password and a JWT secret of 32+ random characters.
