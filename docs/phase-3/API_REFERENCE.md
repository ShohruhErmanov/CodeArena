# API Reference (Slice 1)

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
| Rate limits | 300 requests/min per client overall; login and register `AUTH_RATE_LIMIT`/min (default 10); promotion requests 10/min → **429** `RATE_LIMITED` |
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
    "pendingCapabilities": ["VERIFIED_SKILLS", "VERIFIED_PROJECTS", "MIN_AVERAGE_CODE_QUALITY", "TECHNICAL_ASSESSMENT"] } } } }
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

The first time, copy `.env.example` → `.env` and `backend/.env.example` → `backend/.env`, with a real password and a JWT secret of 32+ random characters.
