# Phase 5: projects and daily work

Built 2026-12-29. After the first day a player plans a sprint, opens a ticket, changes the code of the company's project, sends a simulated pull request, reads the reviewer's and QA's comments,
corrects the code and merges it. **Nothing is paid yet:** no coins, XP or REP. Pay is Phase 6, and the board says so. (Since 2026-12-29 a closed sprint is paid: [PHASE_6_SALARY.md](PHASE_6_SALARY.md).)

The code runs in the sandbox, so like Phases 3 and 4 **this cannot be released before decision D4** (a code sandbox for production). Without it a pull request answers `503` and records nothing.

## What the player does

| Place | What happens there |
|---|---|
| Board `/work` | Three tickets for a sprint, suggested by the mentor and open to change. Four columns: to do, in progress, in review, done. A sprint has no deadline, closes by itself with its last ticket, and can be closed early |
| Ticket `/work/tickets/:code` | Who needs it and why, acceptance criteria, one or two files in the editor, three hints, preview of page scripts, the pull request |
| Pull request | Five steps: the code runs, criteria, review, QA, merge. Passed review and QA, the player merges, and the ticket is done |

- **One project per company, 8 tickets each**, 24 in all, in three languages. A position gets the 6 to 8 that fit its role.
- **A wrong solution** gets a comment for each unmet criterion: what the reviewer tried, what happened, why it matters. Never the solution. QA tries odd cases once the criteria are met, and
  only then names them.
- **Notes** (`var`, `==`, `console.log`, `innerHTML`, an empty `catch`, a thin description and so on) name the line, look only at lines the player wrote, and never block.
- **Hints** lead from a question to a pointer. They are counted and cost nothing.
- **Closed early:** unfinished tickets go back to the pool. Code and hints stay.
- **Probation** ends at the close of a sprint, once two sprints' worth of tickets (one for an internship) are done at that company.
- **Resigning** closes the sprint and cancels open tickets. Completed ones stay completed, also under a later contract at the same company.
- The board opens from the job page, the messages, the home computer's job program and a computer in the building of one's own company.

## Backend (`backend/src/modules/work`)

- **Migration** `20261229120000_work`, additive: `sprints`, `ticket_assignments`, `ticket_submissions`, `ticket_reviews`, three enums, four audit actions. Submissions and reviews cannot be
  changed or deleted, by a database trigger.
- **API**, with a session and only for one's own work: `GET /api/work`, `POST /api/work/sprints`, `POST /api/work/sprints/close`, `GET /api/work/tickets/:code`,
  `POST /api/work/tickets/:code/{start,hint,pull-requests,merge}`. Changes are limited by `WORK_RATE_LIMIT` a minute (30).
- **Completed once:** one row per player and ticket, one open sprint per contract (partial unique index), every step checks the state it leaves. The integration test sends plans and merges at the same time.
- **Dependencies:** a ticket can be planned when what it needs is done or planned with it, and started only when it is done.
- **Checking** goes through `CodeGrader`, shared with Practice and recruitment. Hidden checks and expected values are in no reply; a test looks for them.

**Different from the proposal in [ARCHITECTURE.md](ARCHITECTURE.md):** projects and tickets stand in code (`content/`), not in the tables `company_projects` and `work_tickets`. Checks, texts and
reference solutions change together and are tested together, as in recruitment. READY, BLOCKED and IN_REVIEW are not stored: the first two follow from the dependencies, and a review is over
within the request. Branch names and diffs are not kept; the submitted files are.

## Changed outside this phase

- **Forms in previews.** The preview frame has no `allow-forms`, so the browser never fired `submit` there. A small script (`FORMS` in `practice/script/sandboxDocument.ts`) now does; the frame's
  permissions stay the same. This also repairs the previews of JavaScript and React practice.
- **Backend unit tests run in fewer workers** (`backend/vitest.config.ts`, a quarter of the cores). Several files start sandboxes and starved each other past the time limit.

## Checks (2026-12-29, development computer)

| Check | Result |
|---|---|
| Typecheck of both parts, ESLint, build | Clean |
| Frontend tests | 1,629 passed, 8 skipped |
| Backend unit tests | 1,188 passed, three runs in a row with a quarter of the cores. With 35% two runs before had 4 and 3 failures; the 3 looked at were all time limits in the sandbox tests of JavaScript practice, and that file passes alone |
| All 24 tickets | The untouched start fails, the reference solution passes, careless versions are caught (unit tests, really run) |
| Backend integration tests | 272 passed, 2 failed. The mentors' queue test in `projects.test.ts` is known since Phase 2. The login limit test met the port of the server used for the browser check; with that stopped it passed |
| Development database | Backed up first; users, coins, XP, vacancies, contracts and audit rows the same before and after |
| Browser, test database, Karvonsoy in Uzbek | Planning, start, wrong solution, careless solution stopped by QA, right solution, merge, early close, next sprint, message; form in the preview by mouse and Enter; board and ticket at phone width; no console errors |
| The same, Tangachi | Ticket page with a hint in Russian; six tickets sent through the API from the page, then the board in English: probation over, two tickets left for the third sprint |

The contracts in the browser check were put into the test database by hand.

**Seen only by tests, not by eye:** the board opened from a computer in the 3D rooms, an internship, the company Ishnavis.
**Not checked:** a real phone, a screen reader, other browsers than Chromium, the Russian texts by a native speaker.

## Performance

Old is commit `262e5c6`, the state before this phase. Three rounds each, by turns, frame rate not capped, without the API; the development server ran beside
both. No code that runs in every frame was added.

| | Before | Phase 5 |
|---|---|---|
| Main chunk, gzip | 272.81 kB | 278.50 kB (mostly the new texts in three languages) |
| World3D chunk, gzip | 284.66 kB | 284.78 kB |
| Board and ticket pages, gzip, loaded when opened | | 2.62 and 5.40 kB |
| Frames a second while running | 85, 86, 71 | 87, 89, 70 |
| Frames a second in the open world | 113, 112, 76 | 117, 115, 112 |
| Frames a second while entering a building | 79, 83, 65 | 85, 82, 81 |
| Frames a second while driving | 79, 80, 65 | 82, 81, 72 |

The third round was slower for both builds.
