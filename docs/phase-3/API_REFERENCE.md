# API Reference (Slices 1–2)

Base path `/api`. Interactive OpenAPI docs are at `/api/docs`, with the JSON at `/api/docs-json`; both are generated from the controllers and DTOs.

## Conventions

| Topic | Rule |
|---|---|
| Success | `{ "data": … }`; lists are `{ "data": [...], "meta": { "page", "pageSize", "total" } }` |
| Error | `{ "error": { "code": "…", "message": "…", "details"?: … } }`, with codes listed in `backend/src/common/http/api-error.ts` |
| Session | httpOnly cookie `ca_session` (`SameSite=Lax`, `Path=/api`, `Secure` in production), 12 h |
| CSRF | POST/PUT/PATCH/DELETE must send `X-CodeArena-Request: 1`; otherwise **403** `CSRF_HEADER_MISSING` |
| Validation | Unknown body fields are rejected (**400**), never silently dropped. This blocks mass assignment of rank, XP, REP, role or owner ids. |
| Identity | "My" endpoints take the user from the session only. No endpoint accepts a user or profile id for reads or writes of personal data (no IDOR surface). |
| Rate limits | 300 requests/min per client overall; login and register `AUTH_RATE_LIMIT`/min (default 10); promotion requests `PROMOTION_RATE_LIMIT` (10/min); assessment start/submit `ASSESSMENT_RATE_LIMIT` (20/min); verification requests `VERIFICATION_RATE_LIMIT` (10/min); review decisions `REVIEW_RATE_LIMIT` (30/min) → **429** `RATE_LIMITED` |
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
| POST | `/assessment-attempts/:id/submission` | owner | `{ answers?: [{ questionId, optionIds[] }] }` or `{ code? }` only → 200 scored view + `levelVerified`. 400 for unknown questions or options and for client score/passed/status fields; 409 `ATTEMPT_CLOSED` / `ATTEMPT_EXPIRED` |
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
