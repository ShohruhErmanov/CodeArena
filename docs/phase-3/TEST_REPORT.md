# Test report

This is the latest verified run for each slice, newest first. Only commands that were actually run are listed. Earlier slice runs are in [PHASE_3_IMPLEMENTATION.md](PHASE_3_IMPLEMENTATION.md).

## Slice 2.3 runner fixes R1–R4 (2026-12-13, after the acceptance audit)

See [SECURITY_REVIEW.md](SECURITY_REVIEW.md) for the findings.

**New tests:**

- `test/unit/docker-runner.test.ts` (11 tests, docker replaced by a fake process):
  - the command line keeps every isolation flag and adds `--init` and `timeout -s KILL 20`;
  - a normal run returns its result and frees its slot on exit;
  - after a timeout or output overflow, the slot stays taken until the container exits;
  - after a kill, the slot is freed after 10 s if docker never reports the exit;
  - a queued run starts only after a timed-out container is gone;
  - a docker start failure and an early-closed input are handled;
  - the orphan sweep kills only judge containers older than 50 s.
- `test/unit/scoring-claim.test.ts` (4 tests):
  - a busy runner releases exactly this request's claim;
  - a failed score recording releases the claim and returns the error;
  - a recorded score keeps the claim;
  - a held claim refuses the request without running anything.

**Real-container checks (pinned `node:22-alpine` image):**

| Check | Before | After |
|---|---|---|
| An async infinite loop whose docker client is killed at 4 s | still running 23 s after its client died | gone 20.9 s after start, with no `docker kill` sent |
| A judge container 55 s old when the built API starts | not handled | killed 2.4 s after API start, logged "Killed 1 orphaned judge container(s)" |
| `timeout -s KILL` without `--init` | the harness is PID 1 and ignores the signal | not used: the runner always passes `--init` |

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

**Browser check (acceptance audit, built-in browser, dev server and API, signed in as a dev test mentor):** the avatar walked to the Developer Tower and opened its panel. All seven ranks and the new sign-in and avatar-saving text show. Desktop (800×600) and mobile (375 px) have no horizontal overflow, and the page load had no console errors.

**Not verified:**
- The production database role SQL in DEPLOYMENT_GUIDE §4 has not been run.
- No CI run, because there is no workflow.
