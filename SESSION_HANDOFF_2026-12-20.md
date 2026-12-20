# Session handoff: React practice, admin panel, practice areas, 3D guide

Written 2026-12-20. Read this file, then `CLAUDE.md`. It continues `SESSION_HANDOFF.md` (2026-12-19, HTML/CSS/JavaScript);
where the two differ, this file is newer.

**To start a new chat, paste:**

> Read `SESSION_HANDOFF_2026-12-20.md` and `CLAUDE.md` in full, check `git status`, then continue from "Open items".
> Talk to me in Uzbek.

## 1. State at a glance

| Area | State on 2026-12-20, 14:40 |
|---|---|
| Git | `main` at `25f48d9`, same as `origin/main`. The user committed the React work (`f56e91c`) and merged the partner's 3D rebuild (`df76382`) |
| Working tree | **all 41 tracked files in `docs/` are deleted on disk**, not committed (section 2); this file is new and untracked |
| Practice catalogue | 61 lessons, 148 challenges: HTML 13, CSS 37, JavaScript 49, React 49 |
| Development database | backed up, migrated (latest `20261219120000_practice_react`) and seeded with React; local administrator exists |
| Production | nothing applied or deployed |
| 3D city | the partner's rebuild is merged; no building opens Practice yet |
| Running | both database containers; something of the user's listens on 3000 (API) and 5173 (Vite). Not checked whether that API was rebuilt after the merge |

## 2. Deleted documents (decide first)

The whole `docs/` content vanished from disk around 12:53, just after the merge. Claude did not delete it, and it is not
known whether it was intended. Everything is still in the commit, including the partner's guide. To bring it back:

```bash
git restore docs
```

Until that is decided, **do not run `git add -A` or `git commit -a`**: it would commit the deletion for the partner too.
To read one file without restoring: `git show HEAD:docs/react-3d-integration-guide.md`.

Separately, six older practice documents were never in Git and exist only in `backups/docs-phase-3/` on this Mac:
`PRACTICE_CHALLENGES.md`, `PRACTICE_JAVASCRIPT.md`, `PRACTICE_JAVASCRIPT_3D_INTEGRATION_GUIDE.md`,
`PRACTICE_3D_MAPPING_GUIDE.md`, `PRACTICE_API_INTEGRATION_GUIDE.md`, `PRACTICE_RELEASE_READINESS.md`.
`CLAUDE.md` links to the first two.

## 3. What was done in this session

1. **React practice** (lessons 42–61, 49 challenges): grading in `backend/src/modules/practice/react/` through the Docker
   `CodeRunner`, never in the API process; preview in `src/features/practice/react/`. Reference solutions:
   `backend/test/unit/practice-react-solutions.ts`.
2. **Admin panel**: `/admin`, `/admin/login`, `backend/src/modules/admin/`. Same sign-in system as everyone; the server checks
   the role. `admin:ensure` creates the local administrator from the backend environment file (development only).
3. **Grading only on the "Tekshirish" (check) button**, with a success window showing XP and the buttons "Menyuga qaytish"
   and "Keyingi bosqich". A repeated submission gives no XP again.
4. **Practice redesign**: `/practice/html|css|javascript|react` each show one technology; lessons are floors of a tower,
   challenges are windows (`src/features/practice/area/`).
5. **The "Binoni tanlang" chooser was removed**: `/practice` and `/practice/frontend` lead to the city (`/`). The menu link
   "Amaliyot" reopens the last used technology (`lastArea.ts`, HTML at first). `/practice/frontend/:code` is unchanged.
6. **Guide for the 3D partner**: `docs/react-3d-integration-guide.md` (only written; nothing was connected).

## 4. Checks

Run on the merged commit `25f48d9` on 2026-12-20:

| Check | Result |
|---|---|
| Frontend tests | 430 passed, 7 skipped (46 files) |
| Backend unit tests | 667/667 (20 files) |
| Typecheck (frontend, backend), ESLint | clean |
| Vite production build (to a temporary folder) | passes, with a large-chunk warning |

**Not run on the merged code:** backend integration tests, any browser check, Firefox and Safari. The browser checks of
Practice (areas, return to the city, menu link, locked challenge) were done before the merge, with the old 3D city.

Known: `projects.test.ts > only reviewers see the queue…` fails on the old integration test database because of accumulated
rows; it passes on a fresh one.

## 5. Running it locally

Use Node from `/usr/local/bin` (the shell finds nvm Node 12 first). The merge changed `package.json`, the root lock file and
`backend/package.json`; the checks above passed with the installed packages.

1. `npm run db:up`
2. `npm run api:build`, then `npm run api:start` (port 3000)
3. `npm run dev` (port 5173)

Development database: `codearena-postgres-1`, 127.0.0.1:54329. Test database: `codearena-practice-testdb`, 127.0.0.1:54339.
Backups from before the React migration and before the administrator are in `backups/`.

## 6. Facts that are easy to get wrong

- **No HTML, CSS, JavaScript or React building exists in the repository**, and nothing in the city links to Practice. The
  guide therefore uses the Learning Academy as its model.
- Until the buildings are connected, a new learner reaches CSS, JavaScript and React only by typing the address.
- The guide's note that React is "not on `origin/main` yet" is out of date: the partner can start now.
- 2D map buildings are not clickable, so a learner without WebGL 2 cannot choose a technology there.
- For the 3D work: call `interactionStore.close()` before navigating, or the avatar stays frozen; a building without a
  `<id>_Far` node turns all buildings into plain blocks.
- The preview and the grader repeat the same React import and fetch rules: change both.
- Production cannot grade JavaScript or React: the code runner is forced off there on purpose.

## 7. The user's standing rules

- Reply in Uzbek; code, comments and docs in English.
- Commit, push, merge or deploy only when asked. No force-push, `git reset --hard` or `git clean`.
- Never touch production. Back up the development database before a migration; never reset it. Do not change old migrations.
- Never read, print or create environment files, keys or tokens; never print or hardcode passwords.
- Do not change 3D code or connect the buildings (the partner does that), delete lessons or challenges, or overwrite docs
  without asking.
- Do not break grading, XP or progress. Never run learners' code in the API process. Never add `allow-same-origin` to the
  preview iframe.
- Ask before adding dependencies or changing CI, infrastructure or authentication.
- Report only checks that were really run.

## 8. Open items

1. Decide about the deleted `docs/` (section 2), and whether the six backup-only documents should go into Git.
2. Check Practice and the new 3D city together in the browser, and run the backend integration tests on the merged code.
3. Correct the outdated note in the guide (its section on what to read first).
4. Partner: connect the React building with the guide, then the other three technologies.
5. Still open from `SESSION_HANDOFF.md`: an isolated runner for production, the lesson 30 slides, ES modules in lesson 39.
