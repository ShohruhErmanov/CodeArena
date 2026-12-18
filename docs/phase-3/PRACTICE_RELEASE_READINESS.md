# Practice module: release readiness

Date: 2026-12-18. Branch `feature/frontend-practice`, based on `main` at `74be7b6`
(`origin/main` is at the same commit: nothing to rebase). Scope: HTML & CSS practice (backend +
pages), three-language i18n, the Monaco editor, and the 3D integration handoff docs.

Related: `PRACTICE_CHALLENGES.md` (design; never committed, see section 8),
[PRACTICE_API_INTEGRATION_GUIDE.md](PRACTICE_API_INTEGRATION_GUIDE.md) (API contract),
[PRACTICE_3D_MAPPING_GUIDE.md](PRACTICE_3D_MAPPING_GUIDE.md) (3D mapping).

Sections 1–7 are the snapshot of 2026-12-18 and are kept as written. What changed afterwards is in
[section 8](#8-update-2026-12-19-after-javascript-practice-and-the-merge).

## 1. Verdict

**Ready to commit and open a pull request to `main`, not ready to deploy** until the release steps
in section 6 are done (migration on the target DB, seed, image pull is not needed for practice).
All automated checks pass. Nothing is committed yet.

## 2. Git state

- 77 status entries: 56 tracked files modified (+1886 / −841) and 21 untracked paths.
- No commits on the branch beyond `main`; no stashes.
- Untracked, part of this release:
  - backend: `prisma/migrations/20261215120000_practice_html_css/`, `prisma/seed-data/practice/`,
    `src/common/i18n/`, `src/modules/practice/`, `src/modules/xp/`, tests
    `test/integration/{i18n,practice}.test.ts`, `test/unit/{i18n.test.ts, practice-content.test.ts,
    practice-solutions.ts, practice-validator.test.ts}`
  - frontend: `src/features/practice/` (incl. `editor/`), `src/i18n/`, `src/types/`,
    `src/components/layout/LanguageSwitcher.tsx`, `src/pages/Practice{Catalog,Challenge}Page.tsx`
  - docs: `docs/phase-3/PRACTICE_CHALLENGES.md` and the three documents of this handoff
- Untracked, decide separately: `SESSION_HANDOFF.md` (repo root; a working note, not product docs).
- Modified files that are **not** practice but belong to the same branch and must be kept:
  i18n of existing pages and layout (`src/pages/*`, `src/components/layout/*`,
  `src/features/{authoring,projects,skills,world,locations,character}/*`), the 3D label font
  (`DistrictLabels.tsx`, labels only, no logic), localized API errors
  (`backend/src/common/http/*`, `api-exception.filter.ts`), `CLAUDE.md`, `docs/phase-3/API_REFERENCE.md`,
  dependency manifests.

Suggested commits (Conventional Commits), in order:

1. `feat(practice): HTML & CSS practice challenges with static grading and XP ledger`
   (backend module, migration, seed data, XP module, backend tests, practice pages, docs)
2. `feat(i18n): English, Uzbek and Russian UI and localized API messages`
3. `fix(world): render Uzbek and Russian district labels` (DistrictLabels font)
4. `feat(practice): Monaco editor with Emmet, diagnostics and live preview`
5. `docs(practice): release readiness, API integration and 3D mapping guides`

Several files touch more than one of these (for example `src/pages/PracticeChallengePage.tsx`,
`package.json`), so a clean split needs `git add -p`; one squashed feature commit is the simpler
alternative.

## 3. Verification

### 3.1 Automated (run 2026-12-18 on this working tree)

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` (Vitest) | 159 / 159 tests, 23 files |
| `npm run build` | pass; warning: `MonacoPracticeEditor` chunk 4.26 MB (≈1.1 MB gzip), lazy-loaded only on challenge pages |
| `npm run api:typecheck` | pass |
| `backend: npx eslint .` | pass |
| `npm run api:test` (unit) | 402 / 402 tests, 15 files |
| `npm run api:test:integration` (real PostgreSQL, built server over HTTP, test DB `codearena_test` in container `codearena-practice-testdb`) | 121 / 121 tests, 10 files |

Integration tests that cover practice and i18n: session required on every endpoint; CSRF header
required for submissions; 404 for unknown and 400 for malformed codes; catalogue with placeholders,
states and progress and without validation rules; challenge detail exposes only requirement labels;
locked challenges refused (open and submit); administrators bypass locks; failing solution gets
per-requirement feedback and no XP; first pass grants XP, records completion and unlocks the next
challenges; repeated passes grant nothing; 8 concurrent passing submissions grant XP once;
completion and latest code persist across sessions; unknown body fields (e.g. `xp`) rejected;
oversized code and NUL rejected; the database refuses a second ledger grant, history edits and
completions without a passing submission; messages translated with codes unchanged; unsupported
languages fall back to English; catalogue and feedback localized while stored results stay English.

### 3.2 Manual API check (2026-12-18, local API on the test DB, test user)

Real responses captured for the API guide: `401 UNAUTHENTICATED` without a session; catalogue
(23 lessons, 50 challenges, `xpAvailable` 1505, lesson 12 `UNSUPPORTED`, lesson 13 `PLACEHOLDER`,
a `LOCKED` example); challenge detail in Uzbek; `403 CHALLENGE_LOCKED` in Russian with
`details.prerequisites`; `404 NOT_FOUND`; `400 VALIDATION_FAILED` for a malformed code;
`403 CSRF_HEADER_MISSING`; `400` for an extra `xp` body field. No passing submission was made in
this check (XP behaviour is covered by the integration tests above).

### 3.3 Browser checks

Performed on 2026-12-17 during the Monaco work (Vite dev server and production build, test DB):
Emmet (`!`, `h1`, `ul>li*5`), CSS autocomplete, auto-closing brackets and tags, HTML diagnostics
re-localized on language switch, format, find, font size, shortcuts panel, debounced live preview,
reset with confirmation, a passing submission (+10 XP, a second pass gave no XP), en/uz/ru, 375 px
phone width, no console errors.

**Not** browser-tested in this release pass: the editor's fallback (plain textarea) path, the
catalogue page after the editor change, mentor/admin pages, and preview modes beyond the existing
preview pane. No browser test was run on 2026-12-18.

### 3.4 Feature checklist

| Area | State | Evidence |
|---|---|---|
| 50 challenges, 23 lessons, prerequisites | done | seed validation (`validatePracticeContent`), `practice-content.test.ts`, every challenge has a reference solution that passes (`practice-solutions.ts`) |
| Server-side evaluation | done | static: jsdom without scripts + own CSS parser; never executed; rules never sent to the client |
| Submission history | done | append-only `practice_submissions`, last 10 in challenge detail |
| XP awarding, no duplicates | done | `XpLedgerService.grantOnce`, unique keys, transaction, integration tests incl. concurrency |
| Unlocking | done | per-request `state`, `CHALLENGE_LOCKED` |
| i18n en/uz/ru | done | UI messages, content translations (`seed-data/practice/i18n`), API messages |
| Monaco, Emmet, autocomplete, highlighting, live preview | done | 3.3 |
| Monaco internal UI (find widget, context menu, CSS hover docs) | English only | Monaco limitation |

## 4. Configuration and environment

Checked by name only (no values read or printed):

- Backend config (`backend/src/config/env.ts`): `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET`,
  `CORS_ORIGINS`, `TRUST_PROXY`, `API_DOCS`, `AUTH_RATE_LIMIT`, `CODE_RUNNER`, `CODE_RUNNER_IMAGE`.
- Practice adds one **optional** variable: `PRACTICE_RATE_LIMIT` (submissions per minute,
  default 30). Practice grading needs no Docker and no code runner.
- No dependency on temporary local configuration: the test DB container, port 54339 and the
  scratch scripts used for testing are not referenced by any committed file. Integration tests read
  their database from the environment like the existing suites.
- Frontend: no new environment variables. The Vite `/api` proxy is unchanged.

## 5. Risks and known issues

| Item | Severity | Note |
|---|---|---|
| Migration `20261215120000_practice_html_css` not applied to the **dev** DB | blocker for running there | Back up with `pg_dump -Fc` into `backups/`, then `prisma migrate deploy`, then seed. Needs explicit approval. |
| `npm audit`: 2 advisories in `dompurify` pulled by `monaco-editor` (1 high) | medium | Monaco uses it for its own hover/markdown rendering; no user HTML goes through it. Re-check on the next Monaco release. |
| Monaco chunk 4.26 MB | low | Lazy-loaded on challenge pages only; TS/JSON workers are emitted but never loaded. |
| Emmet integration uses Monaco internals (`forceTokenization`) | low | Wrapped in try/catch; editor keeps working without Emmet. Re-test on Monaco upgrades. |
| Lesson 13 content missing; Git lessons unsupported | product | Shown honestly as placeholder / unsupported. |
| No lesson slug | product | 3D mapping uses lesson `number`; see the mapping guide. |
| Fallback editor not browser-tested | low | Covered indirectly: the unit tests render the plain editor. |

## 6. Release steps (after approval)

1. Commit (section 2) and open a PR to `main`; CI must pass.
2. On each target database: back up (`pg_dump -Fc`), `npm --prefix backend run build`,
   `prisma migrate deploy`, then the seed (idempotent: upserts lessons by number and challenges by
   code, deactivates removed challenges, never changes granted XP).
3. Optionally set `PRACTICE_RATE_LIMIT`.
4. Smoke test: sign in, open `/practice/frontend`, pass `html-first-document`, see +10 XP once.

## 7. Database ownership (for the 3D team)

| Table | Written by | 3D frontend may |
|---|---|---|
| `practice_lessons`, `practice_challenges`, `practice_challenge_prerequisites` | seed only (`backend/prisma/seed.ts`) | read via `GET /api/practice/lessons` |
| `practice_submissions` (append-only trigger) | `PracticeService.submit` | nothing directly; the Practice page submits |
| `practice_completions` (unique user + challenge) | `PracticeService.submit`, same transaction | read state via the API only |
| `xp_ledger` (append-only, unique idempotency key) | `XpLedgerService.grantOnce` only | nothing; read totals via the API |
| `developer_profiles.xp` (cached XP sum) | `XpLedgerService` | read via `GET /api/developer/profile` |
| `audit_logs` | services (`PRACTICE_CHALLENGE_COMPLETED`) | nothing |

The 3D frontend never awards XP, never writes completions, and never sends XP, state or results
(the API rejects unknown fields). Schema ideas (lesson slug, more tracks) are recommendations in the
mapping guide and need approval plus a backup before any migration.

## 8. Update 2026-12-19: after JavaScript practice and the merge

This section adds to the snapshot above; it does not replace it. The results in section 3 are from
2026-12-18 and were not re-run for this update.

What changed after the snapshot:

- JavaScript practice was added on `main` in `fc2a219` (2026-12-18 22:34 +05:00): lessons 24–41, track
  `JAVASCRIPT`, migration `20261218120000_practice_javascript` (new enum value, `practice_challenges.starter_js`,
  `practice_submissions.js`). The curriculum is now 41 lessons and 99 challenges (13 HTML, 37 CSS, 49 JavaScript),
  2,905 XP in total.
- `main` was merged into `feat/assessment-authoring` in `34ba9fb` (2026-12-18 23:58 +05:00), together with the
  Blender-made 3D city.

Statements above that no longer hold as written:

- "Practice grading needs no Docker and no code runner" (section 4) is true for HTML and CSS only. JavaScript
  solutions run in the Docker `CodeRunner` with the pinned `node:22-alpine` image. Production forces
  `CODE_RUNNER=disabled` (`backend/src/config/env.ts`), so there JavaScript submissions answer
  `503 RUNNER_UNAVAILABLE` until an isolated runner host exists.
- Release step 2 (section 6) must also apply `20261218120000_practice_javascript` on each target database.
- `docs/phase-3/PRACTICE_CHALLENGES.md` (section 2) was never committed to any branch, and neither was
  `docs/phase-3/PRACTICE_JAVASCRIPT.md`. Their content is not available in the repository.

Checks run on the merged tree (`34ba9fb`) on 2026-12-18, on a Windows development computer:

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | pass |
| `npm test` (Vitest) | 350 passed, 7 skipped, 43 files |
| `npm run build` | pass; chunk-size warning for the Monaco workers |
| `npm run api:typecheck` | pass, after regenerating the Prisma client |
| `npm run api:test` (unit) | 541 of 542; `practice-js-grader.test.ts` fails on Windows because it expects `/` in mount paths |
| `npm run api:test:integration` | not run |
