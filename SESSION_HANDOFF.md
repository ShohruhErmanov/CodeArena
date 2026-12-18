# Session handoff: HTML & CSS practice + three-language i18n

Written 2026-12-17 at the end of a long Claude Code session, so a new session can continue without
the old conversation. Read this file first, then `CLAUDE.md` (project rules, already updated with the
i18n conventions below).

**To start a new chat, paste:**
> Read `SESSION_HANDOFF.md` and `CLAUDE.md` in full, check `git status`, then continue from
> "Open items". Talk to me in Uzbek.

---

## 1. The user and how to work with them

- Talk to the user in **Uzbek**. Code, comments, docs and commit messages in English.
- Global rules (`~/.claude/CLAUDE.md`) plus project `CLAUDE.md`. The ones that mattered most here:
  - **Do not commit or push unless asked.** Never commit to `main`, never force-push.
  - **Do not touch the development database** (Postgres in Docker, 127.0.0.1:54329). No migrations on it
    without a `pg_dump -Fc` backup into `backups/` first, and only when the user says so. Never reset databases.
  - **Never read or print `.env` files, keys or tokens.** A `protect-secrets` hook blocks shell commands that
    contain ".env"-like strings; explain env variables by name only.
  - Ask before adding dependencies, migrations, deleting data or files, CI/infra/auth changes.
  - Do not rewrite or change 3D logic; only minimal i18n hooks were allowed there.
  - Keeping existing features working is the top priority. Report real test results, including failures.
  - Subagents only when the user asks.

## 2. Repository state

- Branch: **`feature/frontend-practice`** (created from `main` at `74be7b6`). **Nothing is committed.**
  About 74 modified or new entries in `git status`. All of the work below is uncommitted on this branch.
- Development DB: **untouched**. The practice migration
  `backend/prisma/migrations/20261215120000_practice_html_css/` is **not applied to the dev DB** (only to the
  test DB). Apply it only when the user asks, after a backup.

## 3. What was done, in order

1. **Read-only architecture analysis (A–J)** of the project. No code changes.

2. **HTML & CSS practice system** (page `/practice/frontend`, details in `docs/phase-3/PRACTICE_CHALLENGES.md`):
   - Backend module `backend/src/modules/practice/` and `backend/src/modules/xp/` (`XpLedgerService.grantOnce`,
     append-only `xp_ledger`, one grant per user and challenge).
   - Solutions are checked **statically**: jsdom without scripts + an own CSS parser. Never executed.
     Only requirement labels reach the client.
   - Content: `backend/prisma/seed-data/practice/`: 23 lessons, 50 challenges, 238 checks, 1 505 XP in total.
     Lessons 12, 22, 23 (Git) are UNSUPPORTED (need real GitHub; the server never fetches links).
     Lesson 13 is a PLACEHOLDER (its content was not given; do not invent it).
   - Every challenge has a reference solution in `backend/test/unit/practice-solutions.ts`.
   - Dependency added (user approved): `jsdom` in `backend/package.json`.
   - Frontend: `src/features/practice/`, `src/pages/PracticeCatalogPage.tsx`, `PracticeChallengePage.tsx`.
   - Migration: `20261215120000_practice_html_css` (schema in `backend/prisma/schema.prisma`).

3. **Branch + local run instructions** were given; nothing deleted; dev DB not migrated.

4. **ADMIN role** granted to `eldor@gmail.com` **on the test DB only** (`codearena_test`, 127.0.0.1:54339) via the
   built `grant-role` script with the test `DATABASE_URL`. An audit row was written; that user's sessions were revoked.

5. **Full three-language i18n** (English default, Oʻzbekcha, Русский). See section 4.

6. **Bundled Cyrillic font for 3D labels** (user approved the dependency). See section 4, "3D labels".

## 4. i18n architecture (no i18n library)

**Frontend: `src/i18n/`**
- `core.ts`: locales, `Translation<T>` (forces uz/ru to have exactly the English keys), plural forms via
  `Intl.PluralRules` (`zero` when count is 0), `{param}` interpolation (numbers formatted), missing key returns
  the key. **Uzbek dates and numbers are formatted by our own code** ("17-dek, 2026", "1 000"), because many
  browsers ship ICU without Uzbek data ("2026 M12 17", "1,000").
- `store.ts`: Zustand store; choice in `localStorage` key `codearena.locale`; first visit uses
  `navigator.languages`, else `en`; sets `<html lang>`. Survives refresh and sign-out/sign-in; works signed out.
- `index.ts`: `useI18n()` → `{locale, t, number, date, dateTime}`, `useT()`, `translate()` (outside React),
  `getLocale()`, `LANGUAGE_OPTIONS`.
- `messages/`: one file per area, en/uz/ru side by side: `auth`, `authoring`, `common`, `content`, `developer`,
  `mentor`, `practice`, `projects`, `skills`, `world` (registered in `messages/index.ts`).
- `content.ts` / `world.ts`: catalogue content (ranks, levels, skills, categories, objectives, districts,
  places) translated by **stable code**, falling back to the server's English. `rankTitleFromName` handles
  responses that carry only a rank's English title.
- `src/lib/api/client.ts` sends `accept-language: getLocale()`.
- Label maps in `src/features/projects/model.ts` and `src/features/authoring/model.ts` are getter-based, so
  they read the current language each render while keeping the old export names.
- `src/components/layout/LanguageSwitcher.tsx`: native `<select>` in the header (compact "🇺🇿 UZ" on phones,
  the real select lies transparent on top) and in the profile page (`showLabel`).

**Backend: `backend/src/common/i18n/`**
- `locale.ts`: `resolveLocale(Accept-Language)` (q-values, fallback `en`), `localeOf(req)`, `@RequestLocale()`.
- `api-messages.ts`: `API_MESSAGES` (exact English → uz/ru), `PATTERNS` (templated + class-validator messages),
  authoring check messages, `localizeMessage()`.
- `ApiExceptionFilter` localizes `message`, `details` and `details.reasons[].message`. **Error codes and stored
  data stay English.** Unit test `backend/test/unit/i18n.test.ts` fails if any new literal message lacks uz/ru.
- Additive API fields only (no migration): eligibility reasons got `params`, `RequirementCheck` got `params`.
- `GET /admin/assessments/:id/validate` returns localized `errors`.

**Practice localization**: `backend/src/modules/practice/practice-i18n.ts` + data in
`backend/prisma/seed-data/practice/i18n/{uz,ru}.ts`. Presentation only: the DB and validator stay English,
submissions are stored in English, **grading and XP are unchanged**.

**Typography**
- Uzbek uses ʻ (U+02BB) for oʻ/gʻ and ʼ (U+02BC). IBM Plex draws U+02BB wide ("Ko ʻnikmalar"), so
  `src/styles/index.css` has an `@font-face "CA Uzbek Marks"` (local system fonts, `unicode-range: U+02BB-02BC`)
  placed first in `--font-sans` / `--font-display`.
- **3D labels** (`src/features/world/districts/DistrictLabels.tsx`): troika-three-text 0.52.5 accepts only ONE
  font URL per text (passing an array breaks: "Failure loading font [object Object]"). Labels keep Chakra Petch
  (Latin, digits, ʻ, ʼ); `configureTextBuilder({ defaultFontURL })` points troika's fallback to the bundled
  `@fontsource/ibm-plex-sans` Cyrillic WOFF. Troika resolves per character (label font → default font → CDN);
  all label characters in all three languages were checked to be covered, so no CDN request.
  Dependencies added: `@fontsource/ibm-plex-sans` 5.3.1 and `troika-three-text` 0.52.5 declared directly
  (it was already installed via drei). Types: `src/types/troika-three-text.d.ts` (only `configureTextBuilder`).

## 5. What is translated / what is not

**Translated:** header and navigation, sign in / sign up, 3D city (panels, 2D map, 3D labels, controls,
loading, context-lost notice, skip link), profile and career (ladder, requirements, history, language setting),
skills, skill detail, skill history, assessment attempt and results, practice (catalogue, 50 challenges,
feedback), projects (list, form, detail, history, submit), public portfolio, mentor skill reviews, mentor
project reviews, admin assessment authoring, API errors.

**Not translated (by design or limitation):**
- Admin-authored assessment questions, instructions and hand-written titles (seeded title patterns are translated).
- User-generated content: project texts, mentor feedback, display names, headlines.
- Technology and brand names: Developer City, Developer Tower, Tech Lead, Principal Engineer,
  Distinguished Engineer, Next.js, etc.
- Sample text learners type and ASCII diagrams in practice lessons.
- Authoring history audit action identifiers.
- After a language switch, an already-shown error or practice result stays in the old language until the next
  request.

**Modules that do not exist** (do not invent them): forgot/reset password, email verification, marketplace,
notifications, messages, achievements, footer.

## 6. Tests and results (last run, all passing)

| Check | Command | Result |
|---|---|---|
| Frontend typecheck | `npm run typecheck` | clean |
| Frontend lint | `npm run lint` | clean |
| Frontend tests | `npm test` | 143/143 (21 files), incl. `src/i18n/i18n.test.ts` |
| Frontend build | `npm run build` | OK |
| Backend typecheck / lint | `npm run api:typecheck`, `cd backend && npx eslint .` | clean |
| Backend unit | `npm run api:test` | 402/402 |
| Backend integration | `npm run api:test:integration` (needs test env, below) | 121/121 (10 files), incl. `test/integration/i18n.test.ts` |

**Browser-verified** (Claude's built-in browser, en/uz/ru, desktop and 375px mobile): instant switching with
no navigation, persistence across refresh and sign-out/sign-in, localized API error, practice in Russian
(wrong answer 3/9, correct +10 XP) and resubmission in Uzbek (no XP; one `xp_ledger` row), Cyrillic 3D labels.
**Not opened in the browser:** mentor and admin pages (the test user is a student); covered by unit tests only.

## 7. Local resources (keep them; do not delete)

- **Test DB container** `codearena-practice-testdb` (Postgres, 127.0.0.1:54339, DB `codearena_test`).
  Start with `docker start codearena-practice-testdb` (Docker Desktop must be running: `open -a Docker`).
  Other containers on this machine belong to other projects: do not touch them.
- **Previous session scratchpad** `/private/tmp/claude-501/s/403808470346/scratchpad/` (may be wiped on reboot):
  - `testenv.sh`: exports the test `DATABASE_URL` / `TEST_DATABASE_URL` (password in `testdb.secret`;
    never print values). Integration tests and `api:build` need it:
    `source <scratchpad>/testenv.sh && npm run api:test:integration`.
  - `start-api.sh`: runs the built API on port 3000 against the test DB (random JWT secret per start).
  - `i18n-user.txt`: credentials of test user `i18n_tester` on the test DB (student, 10 XP). Do not paste them in chat.
  - `edit.py`: helper `edit(path, pairs, add_import)` for exact multi-replacements.
- **Browser preview**: `.claude/launch.json` is tracked. To run the API for browser checks, temporarily add an
  entry `practice-api-verify` → `bash <scratchpad>/start-api.sh` (port 3000), start `codearena-dev` (5173), and
  afterwards restore with `git checkout -- .claude/launch.json`.
- The runner image `node:22-alpine@sha256:…` (pinned in `backend/src/config/env.ts`) must be pulled for practical
  assessment tests.

## 8. Pitfalls learned

- zsh: `grep --include=*.tsx` fails ("no matches found"); quote the glob or use `find … | xargs grep`.
- `edit.py` uses `str.replace` (all occurrences): an old string that is a substring of another line replaces both.
- troika 0.52: one font URL only; no WOFF2 (WOFF1/TTF/OTF only).
- Fontsource packages split fonts by subset; the Cyrillic subset lacks digits and punctuation.
- Uzbek: use ʻ/ʼ, not `'`; the i18n test flags `o'`/`g'` with plain apostrophes.
- When adding backend error messages, add uz/ru to `api-messages.ts` or the unit test fails.
- `authoring.test.tsx` now expects "Node.js Expert" (level shown by name, not code).

## 9. Open items / possible next steps

1. **Pending question to the user:** browser-test the mentor and admin pages in three languages, using an ADMIN
   test user on the test DB (`eldor@gmail.com` is ADMIN there; its password is the user's, so ask them to sign in,
   or create a new test user and grant a role with the grant script against the test DB only).
2. Commit and open a PR **only when the user asks** (Conventional Commits; branch `feature/frontend-practice`).
   Suggested split: practice system, i18n, 3D font.
3. Apply the practice migration to the dev DB **only on request**, after `pg_dump -Fc` into `backups/`.
4. Optional improvements: lazy-load uz/ru catalogues (main bundle ~552 kB, includes all three languages);
   refetch already-shown messages after a language switch; translate assessment content if the product wants it
   (needs a content model change).
