# Backend (Node.js) practice

Lessons 62–73 (`track = BACKEND`), page `/practice/backend`, challenges at `/practice/backend/:code`.
Same module as the other practice subjects (`backend/src/modules/practice`), same XP, completion, history and unlock rules.

## Content

| # | Lesson | Challenges |
|---|---|---|
| 62 | What Is Node.js? | five beginner coding tasks (print, variable, sum, `greet`, `setTimeout`), first script, browser → Node (debug) |
| 63 | Development Environment | quiz, version check |
| 64 | Terminal, CLI and npm | terminal quiz, greet CLI, calculator CLI |
| 65 | Node.js Modules | quiz, math module, exports bug (debug) |
| 66 | Global Object and process | quiz, app info, env config |
| 67 | path and os | quiz, path tools, system report |
| 68 | File System | quiz, notes file, JSON store, callback bug (debug) |
| 69 | Events and EventEmitter | quiz, order service, countdown |
| 70 | Buffers and Streams | quiz, buffer tools, stream files |
| 71 | The HTTP Module | quiz, hello server, JSON API |
| 72 | A Web Server with Node.js | quiz, products API (project), server bugs (debug) |
| 73 | Project: CLI File Manager | file manager, safe file manager (projects) |

39 challenges: 9 quizzes, 1 terminal quiz, 22 code, 4 debugging, 3 projects (955 XP).

Lesson 62 has no quiz (changed 2026-12-22): its five 10 XP tasks (`node-hello-print`, `node-variable-greeting`,
`node-simple-sum`, `node-greet-function`, `node-set-timeout`) run in the sandbox and check the output and the code that made
it (`source` rules on the code without comments and strings; values such as `name` and `a`/`b` read in the sandbox). The old
quiz `node-what-is-node` is inactive, never deleted: its submissions, completions and XP stay. Learners who had finished
lesson 62 keep their completions but must do the five new tasks before lesson 63 opens.
Source: `backend/prisma/seed-data/practice/backend/` (`lessons-*.ts` study text, `challenges-*.ts`, `materials.ts`).
Every text has en, uz and ru; uz/ru are stored in `practice_lessons.content` and `practice_challenges.translations` and
also merged into `PRACTICE_UZ`/`PRACTICE_RU` for the shared localizer.

Study materials (month overview, teacher guide, student checklist) are not challenges: table `practice_materials`,
endpoint `GET /practice/materials/backend`, shown at the bottom of the building page.

## Unlock

Sequential inside a lesson; the first challenge of lesson N needs every challenge of lesson N−1; lesson 62 starts open.
`GET /practice/lessons/:number/content` answers 403 `LESSON_LOCKED` until the lesson's first challenge is open
(authors and admins bypass, as for challenges).

## Grading

- **Quizzes** (`checks` of kind `choice`/`answer`): graded in the API by `domain/quiz.ts`. The client gets only
  `questions` (prompt, options, placeholder); right answers, accepted spellings and explanations stay on the server.
  Submissions send `answers` (object of strings) and no code; the answers are stored in `practice_submissions.answers`.
- **Code** (`index.js`, stored in `js`): runs only in the Docker `CodeRunner` through `node/node-grader.ts`.
  The harness (`node/node-harness.ts`) gives a CommonJS `index.js` in `/app`, a virtual file system, fake `os`,
  `process.argv/env/exit`, an in-memory `http` server driven by test requests, and timers. Expected values stay in
  the API; the report is graded like the JavaScript lessons. Nothing runs inside NestJS.

## Seeding

`npm --prefix backend run db:seed:backend-practice` (after `npm run api:build`) upserts only BACKEND lessons,
challenges, prerequisites and materials, and retires only BACKEND rows no longer in the source. It is idempotent.
The full `db:seed` writes them too. Migration: `20261221120000_practice_backend` (additive only).

## Tests

- `backend/test/unit/practice-node-content.test.ts`: content shape, three languages, unlock chain, every reference
  solution passes and every starter fails (local harness runner).
- `backend/test/unit/practice-node-solutions.ts`: quiz answers and reference solutions — every new challenge needs one.
- `backend/test/integration/practice-backend.test.ts`: catalogue, lesson text, materials, quiz and sandbox grading, XP once.
- `src/features/practice/backend/backend.test.tsx`: building, study text, quiz form, Node workspace.
