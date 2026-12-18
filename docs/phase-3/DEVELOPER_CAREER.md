# Developer Career (Slices 1–2)

## Ranks

| Level | Code | Title | Seeded requirements to enter |
|---|---|---|---|
| 1 | INTERN | Intern Developer | none: every account starts here |
| 2 | JUNIOR | Junior Developer | 1,000 XP · 3 skills ≥ Intermediate · 2 projects · avg quality 60 · assessment |
| 3 | MIDDLE | Middle Developer | 4,000 XP · 100 REP · 6 skills ≥ Advanced · 6 projects · quality 70 · assessment · 8 active weeks |
| 4 | SENIOR | Senior Developer | 10,000 XP · 400 REP · 8 skills at Expert · 12 projects · quality 78 · assessment · 20 weeks · mentor |
| 5 | TECH_LEAD | Tech Lead | 18,000 XP · 900 REP · 10 skills at Expert · 20 projects · quality 82 · assessment · 32 weeks · mentor |
| 6 | PRINCIPAL | Principal Engineer | 30,000 XP · 1,800 REP · 12 skills at Expert · 30 projects · quality 85 · assessment · 52 weeks · mentor |
| 7 | DISTINGUISHED | Distinguished Engineer | 50,000 XP · 3,500 REP · 14 skills at Expert · 45 projects · quality 88 · assessment · 104 weeks · mentor |

These are fictional, educational thresholds. The values live in the `rank_requirements` table, seeded from `backend/prisma/seed-data/ranks.ts`. Administrators change them through the API, and every change is audited. The seed never overwrites an administrator's edit.

## Requirement kinds

| Kind | Parameters | Data source |
|---|---|---|
| `MIN_XP` | `{ value }` | profile XP (Slice 1; earning arrives in Slice 5) |
| `MIN_REP` | `{ value }` | profile REP (same) |
| `VERIFIED_SKILLS` | `{ count, minLevel 1–4 }` (Beginner–Expert) | `developer_skills` (**live since Slice 2**) |
| `VERIFIED_PROJECTS` | `{ count }` | approved projects (Slice 4) |
| `MIN_AVERAGE_CODE_QUALITY` | `{ score 0–100 }` | review scores (Slice 4); `score: 0` means no minimum |
| `TECHNICAL_ASSESSMENT` | `{ required }` | a passed `RANK_TECHNICAL` attempt for the target rank (**live since Slice 2**; only JUNIOR's assessment is seeded so far) |
| `ACTIVE_WEEKS` | `{ weeks }` | verified activity (Slice 4/5) |
| `MENTOR_APPROVAL` | `{ required }` | mentor decision on a promotion (not built yet; Slice 2 built mentor review of skill levels) |

Parameters are validated strictly by `backend/src/modules/career/domain/requirements.ts`, on read and on every admin write. Wrong types, out-of-range values and unknown keys are rejected.

## Promotion

1. `GET /api/developer/career` evaluates the next rank's requirements against server-side metrics (`CareerMetricsService`) and returns each check with its current and required value.
2. `POST /api/developer/career/promotions` re-evaluates inside a **serializable transaction**:
   - Unmet requirements: **422** `PROMOTION_REQUIREMENTS_NOT_MET` with the checklist, and a `PROMOTION_DENIED` audit entry.
   - All met: the rank is updated only if it is still the rank that was read (an optimistic check), plus a `PROMOTION_GRANTED` audit entry and a `PROMOTED` career-history row carrying the evaluation snapshot.
   - A concurrent duplicate loses the race (409 `CONCURRENT_UPDATE`) or evaluates the following rank (422). The integration test fires 5 parallel requests and asserts exactly one promotion.
3. Promotion is always one level at a time. There is no endpoint that sets a rank directly.

XP alone never promotes: every seeded rank above Intern also needs skills, projects and an assessment, and a unit test enforces that.

## Career history

`career_history` records `JOINED` (registration), `PROMOTED`, and later `RANK_ADJUSTED` (admin correction, planned), with from/to rank, actor, note and evaluation snapshot. The developer page shows the 50 most recent events.

## Administration

- `PUT /api/admin/career/ranks/:code/requirements/:kind` (ADMIN, SUPER_ADMIN) creates or updates a requirement. It is audited as `RANK_REQUIREMENT_UPDATED` with before/after values. The entry rank (INTERN) cannot have requirements.
- Elevated roles are granted only through the operator CLI, never the public API:
  ```powershell
  npm --prefix backend run role:grant -- someone@example.com ADMIN
  ```
  This is audited as `ROLE_CHANGED` and revokes the user's existing sessions.
