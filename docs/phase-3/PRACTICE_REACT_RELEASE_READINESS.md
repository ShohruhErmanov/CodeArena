# React practice: release readiness

Date: 2026-12-19, working tree on `main` at `fc2a219`. Nothing is committed, pushed or deployed.
Overview: [PRACTICE_REACT.md](PRACTICE_REACT.md).

## 1. Verdict

**The module is complete and ready for review.** The development database has the migration and the content since 2026-12-20
(section 4). Production is untouched and needs a decision about the sandbox first (section 5).

## 2. Checks that were run

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` (frontend and backend) | pass |
| `npm test` | 213 / 213 tests, 27 files |
| Vite production build | pass; the known chunk size warning for Monaco |
| `npm run api:typecheck` | pass |
| `npm run api:test` | 656 / 656 tests, 19 files |
| `npm run api:test:integration` (database `codearena_test`, real Docker sandbox) | 151 / 151 tests, 12 files |
| All 49 reference solutions, submitted in order by one new learner over HTTP | 49 / 49 passed, 1,820 XP, a repeat gave 0 XP |

Browser (built-in Chromium browser, Vite dev server, API on the test database): editor colors and completions for React, the
router and attributes; live preview with routing, the challenge's API data, bookmarks and the tab title; console; error lines of
runtime and syntax errors; a blocked import; an endless loop stopped by the guard; a failed and a passed submission with XP and
history; the catalogue filter; Uzbek text; a JavaScript and an HTML challenge unchanged.

The preview could not read the parent page or cookies, navigate the top window, open a popup or load an external image.

Not tested: Firefox, Safari, phones, a screen reader, and many learners at the same time.

## 3. Effect on the other topics

- HTML, CSS and JavaScript content, grading rules and progress did not change. The challenges of these topics were not edited.
- Shared files were changed by addition: `practice.service.ts`, `practice-i18n.ts`, `sandbox-libraries.ts` (one `export`),
  the two practice pages, the Monaco and plain editors, `ScriptPreview.tsx` and `sandboxDocument.ts` (parts exported for reuse).
- Three existing test files expect the new totals (61 lessons, 3 open challenges for a new learner). No test was removed.
- The overall progress on the catalogue page now counts 148 challenges instead of 99, so the percentage of existing learners
  goes down. Their completed challenges and XP stay.
- React's editor settings are switched on only while a React challenge is open, because Monaco shares them with JavaScript.

## 4. Development database

The migration `20261219120000_practice_react` only adds: the value `REACT` to the enum `PracticeTrack` and the nullable column
`practice_lessons.material_url`.

Applied to the development database (`codearena`, 127.0.0.1:54329) on 2026-12-20, after the backup
`backups/codearena-before-react-20261220T102653.dump`. All 646 existing rows were unchanged (compared without `updated_at`); 20 lessons, 49
challenges and 48 prerequisites were added; a second seed changed nothing.

Other development databases need these steps:

1. Create the backend environment file from its example and fill in `DATABASE_URL`.
2. Back up. Stop if this fails.

   ```bash
   docker exec codearena-postgres-1 pg_dump -U codearena -d codearena -Fc > backups/codearena-before-react.dump
   ```

3. Build, check the target (it must say `127.0.0.1:54329`), migrate and seed, one after another:

   ```bash
   npm run api:build
   ```

   ```bash
   cd backend && npx prisma migrate status
   ```

   ```bash
   npm --prefix backend run prisma:deploy
   ```

   ```bash
   npm --prefix backend run db:seed
   ```

The seed works by lesson number and challenge code: running it twice creates no duplicates and keeps progress.

Going back: PostgreSQL cannot remove an enum value. Restore the backup, or leave the additions in place; older code ignores them
only as long as the React lessons are not seeded.

## 5. Before production

1. **Script grading is off in production on purpose** (`backend/src/config/env.ts`). JavaScript and React submissions answer
   503 `RUNNER_UNAVAILABLE` until an approved sandbox exists. Decide this before showing the React lessons to real learners.
2. The sandbox takes `react`, `react-dom`, `scheduler`, `react-router` and `typescript` from the installed packages. A server
   that installs only the backend's production dependencies will not have all of them. Add them there as direct dependencies
   (this needs approval).
3. The judge image must be pulled on the server; runs need 384 MB each, and two run at once.
4. The first React challenge of a visit loads about 1.3 MB of library source and a 3.5 MB compiler worker before compression,
   besides Monaco. The router adds about 0.5 MB when it is imported.

## 6. Open points

- Lesson 61: the presentation link answers 404. Compare the lesson with the real deck.
- Some slides of lessons 44, 45, 50, 57 and 60 did not load (list in [PRACTICE_REACT.md](PRACTICE_REACT.md), section 8).
- A native speaker should read the Uzbek and Russian text once.
- The catalogue page labels `progress.xpAvailable` as the XP that is left, but the API returns the XP of all challenges. This
  was so before React and was not changed here.
