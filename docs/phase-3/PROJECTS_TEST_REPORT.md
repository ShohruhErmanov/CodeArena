# Projects test report (Slice 3.1)

Run on 2026-12-13, branch `feat/assessment-authoring`, uncommitted working tree. Node 20.20, Vitest 4.1.12, PostgreSQL 17 in Docker (127.0.0.1:54329).

## Gates

| Gate | Command | Result |
|---|---|---|
| Frontend typecheck | `npm run typecheck` | pass |
| Lint (frontend + backend) | `npm run lint` | pass, 0 findings |
| Frontend tests | `npm test` | **127 / 127** in 19 files (was 107 in 18) |
| Frontend build | `npm run build` | pass |
| Backend typecheck | `npm run api:typecheck` | pass |
| Backend build | `npm run api:build` | pass |
| Backend unit | `npm run api:test` | **209 / 209** in 12 files (was 139 in 10) |
| Backend integration | `npm run api:test:integration` | **103 / 103** in 8 files (was 81 in 7), 58 s, real `codearena_test` over HTTP |
| Whitespace | `git diff --check` (including new files) | clean |
| Secret and stray-file scan | diff grep for keys, tokens, connection strings, `.env`, dumps, logs | nothing found |

No existing test was removed or weakened. The projects integration file passed three runs in a row before the final full run.

## New tests

| File | Tests | Covers |
|---|---|---|
| `backend/test/unit/projects-domain.test.ts` | 52 | technology normalisation and seed stability; 19 URL cases (`javascript:`, `data:`, `file:`, `http:`, credentials, IPv4/IPv6, localhost, `.local`, single-label host, whitespace, length); text cleaning; DTOs under the production `ValidationPipe` settings (mass assignment, unsafe links, multi-line titles, NUL, limits, duplicates after normalising); every lifecycle transition and submission rule; verification state; review criteria and feedback rules; public and owner views; snapshot parsing of malformed JSON |
| `backend/test/unit/projects-service.test.ts` | 18 | services against fake databases: 404 for foreign projects with no writes; owner-scoped row lock; audit and history on create; unknown tags; project limit; under-review lock and visibility exception; revision guard; no-op edits; archive withdraws in one transaction; snapshot contents; P2002 → `SUBMISSION_PENDING`; mentor validation before any transaction; self-review for MENTOR, ADMIN and SUPER_ADMIN; `ALREADY_DECIDED` writes nothing; a decision touches no skills or career tables; portfolio 404 cases and public-only queries |
| `backend/test/integration/projects.test.ts` | 22 | catalogue; create with normalised tags and the owner from the session; mass assignment, unsafe links, unknown tags, anonymous and CSRF-less requests; IDOR on 7 endpoints; revisions and stale edits; archive/withdraw/restore; double withdrawal; one pending submission; three concurrent submits → one row; queue hides own projects; self-review; structured changes-requested review; resubmission needs a change and the old snapshot is intact; two mentors at once → one review; XP, REP, rank and skills unchanged; history and audit rows; rejection is final; database triggers and the partial index refuse 7 tampering statements; portfolio shows only public published projects, with no private data, the same 404 everywhere, the verified mark only for the current revision, and disappears when archived; dashboard counts, filters, pagination and search by title and by summary |
| `src/features/projects/projects.test.tsx` | 20 | link and form checks; edit diffing; review rules; deterministic cover; `SafeLink` never renders a non-https href; dashboard counts, status filter, empty and error states with retry; signed-out redirect; form blocks invalid input and sends tag codes; under-review lock sends only visibility with the revision; conflict message; archive needs confirmation; actions per status; mentor review needs all criteria and a confirmation and sends the exact payload; the queue steps back from an emptied page; developers cannot open the review page; portfolio shows the verified mark without owner controls; one neutral "not available" page |

## Migration and data safety

Target checked first: `DATABASE_URL` → `127.0.0.1:54329/codearena` (dev), `TEST_DATABASE_URL` → `codearena_test`. Credentials were never printed. `migrate status` showed `20261213210000_slice31_projects` as the only pending migration.

1. **Backup:** `pg_dump -Fc` → `backups/codearena-pre-slice31-20261213T144852.dump` (109,165 bytes, sha256 `2d8cb9df7d4bf4e81fe61c1763ac761f13e6249d0da98e117d9dd5e7ac38833d`). `backups/` is git-ignored.
2. **Backup verified:** `pg_restore --list` showed 18 table-data entries. A full restore into a scratch database `codearena_restore_check` matched the live counts (users 4, profiles 4, career history 4, audit 15, rank requirements 44, assessments 49, questions 154, attempts 1, progress events 1, migrations 4). The scratch database was dropped afterwards (confirmed).
3. **Applied:** `prisma migrate deploy` applied only `20261213210000_slice31_projects`. The seed added 62 technologies and nothing else; a second run added 0.
4. **After:** every existing count was unchanged (the list above, plus 7 ranks, 12 skills, 6 categories, 48 level requirements, 0 developer skills, 0 verification requests, 0 skill reviews). Migrations went from 4 to 5. The new project tables are empty: no fake projects or reviews were seeded.

The migration contains no DROP, TRUNCATE, DELETE or RENAME, and no earlier migration was modified. `prisma db push` was not used, and no database was reset.

## Browser check (performed)

The dev server (`npm run dev`, :5173) ran against an API on :3000 that was started on **`codearena_test`**. The launcher refused any other database, so no test accounts or projects reached the dev database. Two throwaway accounts were registered through the app's own API with random passwords that were never stored; the mentor role was granted with the operator script on the test DB only. Both servers were stopped afterwards.

Checked in the built-in browser:
- Empty dashboard with real zero counts and the "Add your first project" state.
- Form: per-field errors on an empty submit, tag pickers, a `javascript:` link refused in the form, and the same link (plus an `ownerId`) refused by the API when sent directly (400 with both reasons). A valid draft was created.
- Detail: the `<script>` in the description rendered as text, with no script element; the repository link was `https` with `rel="noopener noreferrer nofollow ugc"`. Then publish, the submit page (showing exactly what the mentor sees), and submit.
- Under review: a content edit got 409 `PROJECT_UNDER_REVIEW`, a duplicate submit got 409 `SUBMISSION_PENDING`, and a visibility change was accepted.
- As the mentor: the owner API for the developer's project returned 404. In the queue, "Review decision" listed the missing items, rating all six criteria and choosing Verify showed the confirmation panel, and confirming recorded the decision.
- Signed out: the portfolio showed the project with "Mentor verified", and the API response had no email, `revision` or `ownerId`. An unknown name showed the neutral "not available" page. The console showed only the deliberately triggered 4xx responses.

**Found and fixed during the check:**
1. After a decision emptied the last queue page, the mentor page said "No projects are waiting" while page 1 still had 20. It now steps back a page; a regression test was added.
2. Status badges stretched to full width inside grid layouts.
3. The draft detail showed the same hint twice.
4. Search matched titles only, while the UI said "title or summary". Summaries now match too, with an integration assertion.

## Not covered

- No Playwright end-to-end suite exists in the repo; the browser check above was manual.
- Layout was checked at the pane's default size only, not on a phone-sized viewport.
- The rate limits are raised to 1000/min in the integration server, so the production defaults (30/30/60 per minute) are configured but not exercised by a test.
