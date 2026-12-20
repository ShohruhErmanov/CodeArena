# Session handoff: frontend practice (HTML, CSS, JavaScript) and 3D integration

Written 2026-12-19. Read this file, then `CLAUDE.md`. The previous handoff (2026-12-17: i18n architecture, 3D label
fonts, Uzbek typography, pitfalls) is still useful: `git show fc2a219:SESSION_HANDOFF.md`.

**To start a new chat, paste:**

> Read `SESSION_HANDOFF.md` and `CLAUDE.md` in full, check `git status`, then continue from "Open items".
> Talk to me in Uzbek.

## 1. State at a glance

| Area | State on 2026-12-19 |
|---|---|
| Git | branch `main` at `fc2a219` "i added javascript" (committed by the user, same as `origin/main`); only this file changed since |
| JavaScript practice | finished and in that commit: 18 lessons (24–41), 49 challenges, 1,400 XP |
| Whole catalogue | 41 lessons, 99 challenges: HTML 13, CSS 37, JavaScript 49 |
| Development database | created, backed up, migrated (7 migrations) and seeded |
| Production | nothing applied or deployed |
| 3D city | no 3D code changed; the integration guide is written |
| **`docs/phase-3/`** | **empty in the working tree and in the commit** (see section 2) |
| Running now | nothing: Docker Desktop, the API and the Vite server are all stopped |

## 2. Missing documents (decide first)

All 20 files of `docs/phase-3/` were gone from disk before commit `fc2a219`, so they are not in Git. Nobody has confirmed
whether this was intended. `CLAUDE.md` links to several of them.

A complete copy was rebuilt in `backups/docs-phase-3/` (git-ignored, so it exists only on this Mac):

- 14 project docs, from Git history before `af67ad7` (`API_REFERENCE.md` also has the practice endpoints);
- 6 practice docs, from the session log: `PRACTICE_JAVASCRIPT_3D_INTEGRATION_GUIDE.md`, `PRACTICE_JAVASCRIPT.md`,
  `PRACTICE_3D_MAPPING_GUIDE.md`, `PRACTICE_API_INTEGRATION_GUIDE.md`, `PRACTICE_CHALLENGES.md`,
  `PRACTICE_RELEASE_READINESS.md` (the last one is a historical record).

To put them back without overwriting anything: `cp -n backups/docs-phase-3/*.md docs/phase-3/`.

## 3. What was done

1. **Monaco editor** for practice (Emmet, autocomplete, diagnostics, formatting, plain-text fallback).
2. **JavaScript practice** in the existing module `backend/src/modules/practice/`:
   - grading in `javascript/` through the Docker `CodeRunner`; expected values never enter the container;
   - migration `20261218120000_practice_javascript` (one enum value, two text columns with default `''`);
   - content in `backend/prisma/seed-data/practice/js-*-challenges.ts`, translations in `i18n/js-uz.ts` and `js-ru.ts`;
   - reference solutions in `backend/test/unit/practice-js-solutions.ts`.
3. **Browser preview** in `src/features/practice/script/`: sandboxed iframe, network blocked, endless loops stopped.
4. **JavaScript opens independently**: `js-first-output` has no prerequisites. Inside JavaScript the order is kept.
   HTML and CSS unlocking is unchanged.
5. **Submission history** on the challenge page (last 10).
6. **3D handoff guide**: area `frontend`, neighborhood `javascript`, building = lesson `number`, object = challenge `code`,
   click opens `/practice/frontend/:code`. The 3D city only reads the API.

## 4. Verification (2026-12-18, before the commit)

| Check | Result |
|---|---|
| Frontend tests | 181/181 |
| Backend unit | 542/542 (two slow tests hit the 5 s limit in one loaded run; they now have 30 s) |
| Backend integration (test database, real sandbox) | 137/137 |
| Typecheck, ESLint (both sides), production build | clean |

Browser, test database: catalogue and filter, locked page, Monaco, reset, console, DOM click, endless loop, failed and passed
submissions, XP once, unlocking, history, EN/UZ/RU catalogue, 375 px, HTML challenge with Emmet.
Browser, development database: the same main path, shorter. It left one "Smoke test" user there.

Upgrade rehearsal on a scratch database with a real completion: users, XP, submissions and HTML/CSS content were identical
before and after the migration and two seed runs.

Nothing was run again after the commit.

## 5. Running it locally

Development database: container `codearena-postgres-1`, 127.0.0.1:54329, databases `codearena` and `codearena_test`.

Its password and the JWT secret were generated into
`/private/tmp/claude-501/s/605110227005/scratchpad/dev/` (`root.settings`, `backend.settings`). **That folder can be wiped;
without the password the database cannot be opened from the API.** They belong in the repository's root and `backend/`
environment files (see the example files). The user was given two `cp -n` commands for this; it is not known whether they
ran them. Claude must not read, print or create those environment files: the user copies them.

Once they are in place, with Docker Desktop running:

1. `npm run db:up`
2. `npm run api:build` (only after backend changes)
3. `npm run api:start` (port 3000)
4. `npm run dev` (port 5173), then open `/practice/frontend` and register

Use Node from `/usr/local/bin`; the shell finds an old nvm Node first.

**API stopped twice:** started as a background task of the chat session, it exited twice without any error in its log. The
cause is unknown. Start it in a normal terminal.

Test database: container `codearena-practice-testdb`, 127.0.0.1:54339 (stopped). Its settings script is
`/private/tmp/claude-501/s/403808470346/scratchpad/testenv.sh`. Other containers on this Mac belong to other projects.

Backup taken before the migration: `backups/codearena-dev-20261218-215452-before-practice-js.dump` (the database was empty).

## 6. Facts that are easy to get wrong

- **Production cannot grade JavaScript.** `backend/src/config/env.ts` forces the code runner off when
  `NODE_ENV=production`, even with `CODE_RUNNER=docker`; submissions answer 503 `RUNNER_UNAVAILABLE`. This is deliberate and
  covered by tests. It needs an approved, isolated runner host and a reviewed code change.
- Never add `allow-same-origin` to the preview iframe.
- The API has no neighborhood field; the 3D client derives it from `track`. Titles are never identifiers.
- `progress` in the catalogue covers HTML, CSS and JavaScript together.
- Lessons 12, 22, 23 (Git) and 13 (placeholder) have no challenges on purpose.
- Docs mention `npm run db:seed` and `start`; both need the backend environment file.

## 7. The user's standing rules

- Reply in Uzbek; code, comments and docs in English.
- Commit, push, merge or deploy only when asked. No force-push, `git reset --hard` or `git clean`.
- Never touch the production database. Back up the development database before a migration; never reset it.
- Never read or print environment files, keys or tokens.
- Do not change 3D code, delete lessons or challenges, or overwrite docs without asking.
- Ask before adding dependencies or changing CI, infrastructure or authentication.
- Report only checks that were really run.

## 8. Open items

1. Decide whether `docs/phase-3/` should be restored and committed (section 2). The 3D partner needs the guide from there.
2. Copy the development settings to a permanent place (section 5).
3. Find out why the API stops, if it also happens in a normal terminal.
4. Decide on the production sandbox (section 6).
5. Lesson 30: the supplied Canva deck is about React controlled forms; confirm it is the right one. Only its validation rules
   are practised.
6. Lesson 39: ES modules are not practised, because a challenge has one JavaScript file.
7. The 3D developer connects the JavaScript neighborhood with the guide (checklist in its section 16).
