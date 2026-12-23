# Express.js practice

Lessons 74–85, track `EXPRESS`, page `/practice/express`. Added on 2026-12-22 next to the Node.js track
([PRACTICE_BACKEND.md](PRACTICE_BACKEND.md)) and built from the same parts: catalogue, unlocking, XP ledger, Monaco workspace.

## Curriculum

12 lessons, 37 code challenges, 1040 XP, no quizzes. English, Uzbek and Russian.

| Lesson | Topic | Challenges | XP |
|---|---|---|---|
| 74 | What is Express.js? | 3 | 40 |
| 75 | Express Routing | 3 | 50 |
| 76 | Request and Response | 3 | 60 |
| 77 | Middleware | 3 | 75 |
| 78 | Router and Project Structure | 3 | 90 |
| 79 | REST API | 3 | 75 |
| 80 | CRUD API | 3 | 90 |
| 81 | Request Validation | 3 | 90 |
| 82 | Error Handling | 3 | 90 |
| 83 | Environment Variables | 3 | 90 |
| 84 | API Testing | 3 | 105 |
| 85 | Task Management REST API (final project, four stages) | 4 | 185 |

The first challenge (`express-first-server`) has no prerequisite; the others open one after another. Each stage of the final
project starts from a working version of the stage before it.

Content: `backend/prisma/seed-data/practice/express/`. Reference solutions: `backend/test/unit/practice-express-solutions.ts`.

## Grading

`index.js` runs only in the `CodeRunner` (Docker, no network), like Node.js practice.

- `practice/express/express-harness.ts` extends the Node.js harness through its extension point. The Node.js track's program is
  not affected.
- Express 5 is real. It is already installed through `@nestjs/platform-express`; its files are mounted read-only
  (`packageMounts("express")`) and loaded separately for every test case.
- Requests reach the learner's server through fake sockets. `fetch` works only for the learner's own servers.
- `node:test` has a small built-in version, so lessons 84 and 85 can run the learner's tests, also against broken copies of the
  given app (`express/project-files.ts`).
- A request without an answer stops after 30 virtual seconds with a message about `res.send()` and `next()`.

## Study materials and checklist

`practice_materials` holds the overview, the teacher recommendations and the student checklist. They are not challenges and give no XP.

- `GET /api/practice/materials/express` returns them. The checklist also has `checks` (item code and lesson) and `marked`.
- `PUT /api/practice/checklist/:item` with `{ "done": true | false }` saves a tick in `practice_checklist_marks`, for the session's
  user only. Ticks are the learner's own judgement: they grant nothing and unlock nothing. The page shows the real lesson state
  next to each item.

## Database

Migration `20261222120000_practice_express` is additive: the enum value `EXPRESS` and the table `practice_checklist_marks`.

Back up first (see DEPLOYMENT_GUIDE.md), then:

```bash
npm --prefix backend run prisma:deploy
npm --prefix backend run build
npm --prefix backend run db:seed:express-practice
```

The seed writes this track only.

## 3D

The Express.js Building in the Backend District leads here (2026-12-22): location and building id `expressjs-building`, a tower
that already stood there as scenery (`skyscraper-corner` at x -19, z -58), with no new model. Walking to its door and pressing E,
or clicking the building, opens the usual practice panel, whose button goes to `areaPath("EXPRESS")`. The city only navigates.
