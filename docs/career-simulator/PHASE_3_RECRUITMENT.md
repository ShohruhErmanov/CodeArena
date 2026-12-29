# Phase 3: recruitment

> State of 2026-12-27. Since [Phase 4](PHASE_4_EMPLOYMENT.md) the offer can be accepted or declined, and it is no longer withdrawn.

Built 2026-12-27, approved with decision D5 (frontend, backend, full-stack). A player writes a CV, applies for a vacancy of Phase 2 and goes through the company's own
selection to a decision with reasons. It ends at the offer: contract and first day are Phase 4, and the page says so.

**It cannot be released yet.** The coding stages run in the Docker sandbox, which production disables (decision D4). There they answer `503 RUNNER_UNAVAILABLE`; the application
stays where it is and loses nothing.

## The way of an application

`DRAFT → SUBMITTED → UNDER_REVIEW → SHORTLISTED → ASSESSMENT_REQUIRED → ASSESSMENT_IN_PROGRESS → INTERVIEW_SCHEDULED → INTERVIEW_COMPLETED → OFFER_PENDING`, or `REJECTED` after the
first talk or at the end; `WITHDRAWN` is possible until then. Every legal move stands in `domain/machine.ts`. `OFFER_ACCEPTED` and `OFFER_DECLINED` wait for Phase 4.

| Company | Stages |
|---|---|
| Karvonsoy | First talk, assessment, technical interview |
| Ishnavis | First talk, assessment, pairing, technical interview |
| Tangachi | First talk, assessment, technical interview, final talk with another team |

- **CV:** the player writes objective, education, experience, languages and links. Verified skills, passed assessments, practice and approved projects come from the records and are
  refused in the request. An application keeps the CV as it was when it was sent.
- **Before sending:** evidence for half of the required skills (an internship: one). Evidence is a verified level, an approved project or five completed challenges of the skill's track.
- **Talks:** questions one after another; nothing is said about right or wrong until the end. The technical talk also asks about the code the player has handed in.
- **Code:** three attempts for each part, the best counts. The pairing session goes on with the player's own code; a hint costs five points.
- **Decision:** by fixed rules, no language model. The cover letter is kept for the reader and gives no points; the page says so.
- **Applying again:** after 24 hours, or at once when a weak skill has new evidence. The other assessment and questions not met before come first.

All numbers stand in `backend/src/config/recruitment.ts` with a `RULE_VERSION`. They are assumptions of the game, not of any real company.

| Part | Weight | | Total | Result |
|---|---|---|---|---|
| First talk | 15 | | 70 and no part below 50 | Offer |
| Assessment | 40 | | 55 | Internship, where the company has one of that role |
| Pairing | 15 | | Less, or first talk below 50 | Refusal |
| Interviews | 30 | | | |

A company without pairing gives those 15 points to the other parts in proportion. The technical and the final talk count as one part, by their average.

## Content (`backend/src/modules/recruitment/content/`)

For each role two assessments, one pairing task and 30 technical questions; for the first and the final talk eight questions each. Each has a reference answer or solution, checked by a
test, and texts in three languages. **The 30 questions of a role are not 30 different ones per role:** general ones are shared between the roles.

ARCHITECTURE.md had planned a table `interview_questions`. The content stands in the code instead: questions, checks and solutions change together, are reviewed together, and no query
can return a key by mistake. A stage keeps the codes of what it asked.

## Backend

- **`CodeGrader`** (`practice/grading/`) was taken out of Practice first, with all its tests green. Practice and recruitment check code through the same class and the same sandbox.
- **Migration** `20261227200000_recruitment`, additive: `resumes`, `job_applications`, `application_stages`. The database itself refuses a second open application of one player for a
  vacancy and a score outside 0 to 100.
- **API**, all with a session, only one's own rows (others answer 404): `GET|PUT /api/resume`; `GET|POST /api/applications`; `GET /api/applications/standing/:vacancyCode`;
  `GET /api/applications/:id`; `PUT /:id/letter`; `POST /:id/submit`, `/withdraw`, `/stage/start`, `/stage/answers`, `/stage/submissions`, `/stage/hint`, `/stage/next`. Changes are limited by
  `RECRUITMENT_RATE_LIMIT` a minute.
- **What never leaves the API:** which option is right, expected values, reference solutions. The integration test reads every reply for them. A result names requirements and counts per
  skill, not the question that was wrong.
- **Missions** 5 to 8 of the tutorial are open. The server closes them only from its records (`PROVEN_STEPS`, `provenSteps`); the overview says `ready` when the present one is proven.

## Client (`src/features/recruitment/`)

Pages `/career/cv`, `/career/applications` and `/career/applications/:id`; they work without 3D. "Apply" is on the vacancy page with one's own evidence beside it. The city's mission
tracker, the messages, the home computer and the recruiter in the rooms lead there. Answers and code not yet handed in are kept in the browser.

## Checks (2026-12-27, development computer)

| Check | Result |
|---|---|
| Typecheck of both parts, ESLint, build | Clean |
| Frontend tests | 1,592 passed, 8 skipped |
| Backend unit tests | 1,097 passed |
| Backend integration tests | 252 passed, **1 failed**: the mentors' queue test that failed before this phase too ([PHASE_2_COMPANIES.md](PHASE_2_COMPANIES.md)) |
| Development database | Backed up first; users, coins, submissions, vacancies and audit rows the same before and after |
| Browser, test database, in Uzbek | One application from the empty CV to an offer (93 of 100) with real code in the sandbox; one refusal; messages; mission 5 closing in the city with its 250 coins; phone width |

**Seen only by tests, not by eye:** the pairing session and the two-part full-stack task as pages, the home computer's new app, the recruiter's new link, the English and Russian pages.
**Not checked:** a real phone, a screen reader, other browsers than Chromium, the Russian texts by a native speaker.

**Known:** `pg` warns once per process that it will refuse parallel queries on one connection from version 9. Our own such queries were made sequential; the rest come from Prisma, which loads
several relations of one query side by side inside a transaction. Harmless with the installed `pg` 8; check it before upgrading.

## Performance

Old is commit `a50a33f`, the state before this phase. Three rounds each, by turns, nothing else running but the API and both preview servers.

| | Before | Phase 3 |
|---|---|---|
| Main chunk, gzip | 256.40 kB | 266.55 kB (mostly the new texts in three languages) |
| World3D chunk, gzip | 279.66 kB | 279.79 kB |
| Frames a second while running | 105, 111, 131 | 105, 104, 133 |
| Frames a second while entering a building | 93, 103, 115 | 93, 99, 104 |
| Frames a second in the open world | 104, 109, 140 | 108, 100, 118 |
| Frames a second while driving | 106, 107, 125 | 105, 116, 109 |

The rounds of one build differ more than the two builds do in most rows; in the third round the open world and entering were slower than before. No code of the 3D scene changed in this phase.
