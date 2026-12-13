# Test report

This is the latest verified run for each slice, newest first. Only commands that were actually run are listed. Earlier slice runs are in [PHASE_3_IMPLEMENTATION.md](PHASE_3_IMPLEMENTATION.md).

## Slice 2.3 (2026-12-13, branch `feat/assessment-authoring`)

| Gate | Command | Result |
|---|---|---|
| Frontend typecheck | `npm run typecheck` | pass |
| Lint (frontend + backend) | `npm run lint` | pass, 0 problems |
| Frontend tests | `npm test` | 107 / 107 in 18 files |
| Frontend production build | `npm run build` | pass |
| Backend typecheck | `npm run api:typecheck` | pass |
| Backend unit tests | `npm run api:test` | 124 / 124 in 8 files (audit baseline: 113 in 7) |
| Backend integration (PostgreSQL `codearena_test`, built server over HTTP, Docker sandbox) | `npm run api:test:integration` | 81 / 81 in 7 files (audit baseline: 78 in 6) |

**New tests:**

- `test/unit/run-slots.test.ts` (6 tests):
  - concurrency limit and FIFO queue;
  - an immediate `queue-full` refusal;
  - one place per owner, running or queued;
  - a repeated release is ignored;
  - the owner never enters the sandbox input;
  - the disabled runner reports unavailable.
- `test/unit/security.test.ts` (+5 cases):
  - invalid `API_DOCS` and `HOST` values are refused (3 cases);
  - defaults are loopback with docs on;
  - production turns docs and code execution off, and an explicit `CODE_RUNNER=docker` cannot turn execution back on.
- `test/integration/runner-admission.test.ts` (3 tests):
  - three parallel submissions of one practical attempt give one score, the other two get 409, and there is exactly one `ASSESSMENT_SUBMITTED` audit row;
  - two parallel submissions by one user give 200 and 503 `RUNNER_BUSY owner-busy`, the refused attempt stays open with its claim released, and the retry is scored;
  - a fresh claim blocks with 409 `SUBMISSION_IN_PROGRESS`, and a claim older than 120 s is taken over.

**Database checks (development database `codearena`):**

- **Backup:** `pg_dump -Fc` backup taken, then restored into a scratch database. The restored database had the same counts (users 4, attempts 1, audit 15, assessments 16, migrations 2); the scratch database was then dropped.
- **Migration status:** 2 of 4 migrations applied before; 4 of 4 after, and `prisma migrate status` reports up to date.
- **Seed:** 33 new assessments (16 → 49, all published, 154 questions). A second run created nothing.
- **Existing data:** users 4, profiles 4, attempts 1, audit rows 15, rank requirements 44 and skills 12, all unchanged.

**Production-mode smoke** (built API, `NODE_ENV=production`, port 3911, dev database, stopped afterwards):

| Request | Result |
|---|---|
| `GET /api/health` | 200 |
| `GET /api/docs` | 404 |
| `GET /api/docs-json` | 404 |

The startup log omits the docs URL.

**Not verified:**
- No browser check was done. The only UI change is copy in the Developer Tower panel, rendered by an unchanged component.
- The production database role SQL in DEPLOYMENT_GUIDE §4 has not been run.
- No CI run, because there is no workflow.
