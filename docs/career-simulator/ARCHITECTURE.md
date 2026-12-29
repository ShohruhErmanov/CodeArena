# Architecture of the Junior Developer Life Simulator

Proposal of 2026-12-26. Nothing here is built. It builds on [SYSTEM_AUDIT.md](SYSTEM_AUDIT.md) and [RESEARCH_REPORT.md](RESEARCH_REPORT.md).

## Principles

1. **The server decides, the city shows.** Stages, scores, pay and ownership change only in NestJS services inside a transaction.
2. **Evidence, never dice.** Every decision stores its inputs, the rule version and the reasons shown to the player.
3. **Extend, do not duplicate.** One wallet, one XP ledger, one code runner, one place registry, one avatar.
4. **Honest simulation.** Companies, people and products are fictional and labelled. Git, CI and deploy are called simulated.
5. **No LLM** in scoring, pay or task completion. NPC dialogue is written text.

## Decision 1: rank and employment level are two things

| | Platform rank (exists) | Employment level (new) |
|---|---|---|
| Meaning | What CodeArena has verified over time | The position somebody holds or looks for |
| Starts at | Intern Developer | **Junior Developer** |
| Changes by | Rank requirements, one level at a time | Employer's decision, from evidence |
| Shown | Developer page, as "CodeArena rank" | Above the character, dashboard, CV |

So a new player is a "Junior Developer, looking for a job" as the brief asks, and the promotion rules stay intact. A company may still offer an internship.
The alternative, starting everybody at rank Junior, would skip the requirements of that rank and touch existing accounts; not recommended.

## Decision 2: company records

Approved on 2026-12-27 and in force. The rule in CLAUDE.md "never invent company, job or staff records" became: *company records come only from the seed or an administrator, are fictional,
and every page that shows them says so.* No real company's name, logo or salary is used.

## Backend modules

```
career-identity  who the player is at work: level, status, home, first-time setup
tutorial         missions, progress, once-only rewards
notifications    stored messages, read state
companies        companies, departments, people, vacancies           (read-only for players)
recruitment      CV, application, stages, scoring, decision
employment       offer, contract, onboarding, mentor, promotion, resignation
work             company projects, tickets, submissions, review, QA, sprints
payroll          sprint pay, bonuses                                  (calls WalletService)
housing          homes, furniture, equipment                          (calls WalletService)
```

Dependencies point one way: `recruitment → companies`, `employment → recruitment`, `work → employment`, `payroll → work, economy`. The code graders of
`practice` move behind an exported `CodeGrader` service, used by practice, recruitment and work. Behaviour of practice stays the same.

## Data model

New tables only; existing tables get new enum values and, in one case, an optional column. All ids are UUIDs, times are UTC, amounts are integers.

| Phase | Table | Main columns | Constraints |
|---|---|---|---|
| 1 | `career_identities` | user, level, status, created | one per user |
| 1 | `tutorial_progress` | user, mission, state, step, completed, skipped | unique (user, mission) |
| 1 | `notifications` | user, type, params JSON, link, read | unique (user, dedupe key); index (user, read, created) |
| 1 | `home_ownerships` | user, home code, acquired, price paid, is current | unique (user, home); one current per user (partial index) |
| 2 | `companies` | code, name, industry, technologies, hiring stages, building, texts JSON, active | unique code, name and building |
| 2 | `company_departments`, `company_people` | company, code, texts JSON; person: department, figure in the rooms | unique (company, code) and (company, figure) |
| 2 | `vacancies`, `vacancy_skills` | company, department, code, role, kind, level, format, pay band, ticket bonus, texts JSON, open; skill, level, required | unique code; check 0 < min ≤ max |
| 3 | `resumes` | user, content JSON, version | one per user; content checked against real records |
| 3 | `job_applications` | user, vacancy, state, resume snapshot, attempt, decided | one open per (user, vacancy), partial index |
| 3 | `application_stages` | application, kind, order, state, score, evidence JSON, rule version, feedback | unique (application, order) |
| 3 | ~~`interview_questions`~~ | Not built: questions, tasks and keys stand in `backend/src/modules/recruitment/content/` | [why](PHASE_3_RECRUITMENT.md) |
| 4 | `job_offers` | application, terms JSON, expires, state | one per application |
| 4 | `employment_contracts` | user, company, level, pay, probation, mentor, state, started, ended | **one active per user** (partial index) |
| 4 | `onboarding_progress` | contract, step, done | unique (contract, step) |
| 5 | ~~`company_projects`, `work_tickets`~~ | Not built: projects, tickets and checks stand in `backend/src/modules/work/content/` | [why](PHASE_5_WORK.md) |
| 5 | `sprints` | contract, number, state, planned tickets, started, closed | unique (contract, number); one open per contract |
| 5 | `ticket_assignments` | user, ticket code, sprint, state, hints, started, completed | unique (user, ticket code) |
| 5 | `ticket_submissions` | assignment, number, title, description, files, duration, created | append-only |
| 5 | `ticket_reviews` | submission, kind (CODE, QA), passed, remarks JSON | one per kind; append-only |
| 6 | `payroll_records` | user, sprint (which has the contract), items JSON, amount, payable and paid time | unique sprint; payment found by the key `payroll:<contract>:<sprint>`. Built as [PHASE_6_SALARY.md](PHASE_6_SALARY.md) says |
| 7 | `furniture_ownerships` | user, item, slot, price paid, in use | unique (user, item); one in use per user and slot (partial index). Built as [PHASE_7_HOMES.md](PHASE_7_HOMES.md) says |
| 8 | `employment_events` | user, contract, type, from, to, evidence | append-only |

From the brief's list, `PropertyOwnership` is `home_ownerships`; `VehicleOwnership` and `AssessmentAttempt` already exist; `CompanyEmployee` is `company_people`
for NPCs and `employment_contracts` for players; `CodeReview` and `QAReview` share `ticket_reviews`; `CareerEvent` stays for ranks, `employment_events` is for jobs.

Texts of companies stand in their rows as `{ en, uz, ru }`, because an administrator may add a company later; the API sends the language of the request. A test fails when
a language is missing. The staff's day is computed in the client ([Phase 8](PHASE_8_PROGRESSION.md)).

## State machines

Transitions live in one pure table per machine, tested exhaustively, and run as `UPDATE … WHERE state = expected`.

**Application**

```
DRAFT → SUBMITTED → UNDER_REVIEW → SHORTLISTED → ASSESSMENT_REQUIRED → ASSESSMENT_IN_PROGRESS
      → INTERVIEW_SCHEDULED → INTERVIEW_COMPLETED → OFFER_PENDING → OFFER_ACCEPTED | OFFER_DECLINED
UNDER_REVIEW, ASSESSMENT_IN_PROGRESS, INTERVIEW_COMPLETED → REJECTED
every state before OFFER_PENDING except the ended ones → WITHDRAWN
```

A company without an assessment goes from SHORTLISTED straight to INTERVIEW_SCHEDULED; one with several interviews returns to it. Which stages exist is the
company's `hiring policy`. Expired offers become OFFER_DECLINED when next read; no scheduler is needed.
An offer is answered, not withdrawn: declining it costs nothing.

**Ticket**

```
ASSIGNED → IN_PROGRESS → CHANGES_REQUESTED | QA_FAILED | APPROVED
CHANGES_REQUESTED, QA_FAILED → any of the three by the next pull request
APPROVED → COMPLETED (the player merges)
any open state → BACKLOG (sprint closed early) | CANCELLED (contract ended) → ASSIGNED when planned again
```

As built in Phase 5. Work can begin only when all dependencies are completed. COMPLETED is set only by the server after code review and QA pass on the same submission.

**Offer:** OPEN → ACCEPTED | DECLINED | EXPIRED.

**Contract:** PROBATION → ACTIVE → ENDED. Built so far: resigning, ACTIVE at the close of a sprint, and moving to another company. Nobody fails a probation: it lasts until enough tickets are done.

## Recruitment

| Evidence | Source | Scored by |
|---|---|---|
| CV match | Verified skills, approved projects, completed practice | Rule: required skills covered. Self-declared skills are shown as "declared" and count nothing |
| Screening | Chosen answers in a dialogue with HR | Key per answer |
| Technical assessment | Code tasks, quiz | `CodeGrader`, quiz grader |
| Pairing | One task in three steps; requirements grow, hints may be asked for | `CodeGrader` per step. A hint costs little, silence is not punished |
| Technical talk | Question bank: choose, order, read code, find the bug | Key per question |
| Explain your code | Questions written for that very task | Key per question |

A free-text answer may be written; it is stored for the player's own review and **not** scored, and the page says so.

Decision (default policy, version 1; all numbers are assumptions): screening 15%, assessment 40%, pairing 15%, interview 30%. Missing stages hand their share to the others.

| Result | Outcome |
|---|---|
| 70 or more and no part below 50 | Junior offer |
| 55 to 69, or one part below 50 | Internship offer where the company has one, otherwise improve and reapply |
| Below 55 | Rejected with feedback per part and links to matching practice |

Reapplying opens after 24 hours **or** as soon as a weak skill has new verified evidence. The second attempt draws other questions.

## Work

- A ticket is written by hand with starter files, acceptance criteria, hidden checks and a reference solution, like a practice challenge. "Generation" means
  **choosing** from this pool by role, level, skill, project stage and history, not inventing tickets.
- **Simulated Git:** the server stores branch name, commit message and diff. The pull request page says "simulated; nothing is sent to GitHub".
- **Review** comes from real results: failed checks, static rules (unused code, missing alt text, `var`, missing error handling) and the pull request's description.
  A comment names the line, the reason and the way to fix it. Style never blocks a merge alone.
- **QA** runs a second set of checks (edge cases). **CI** shows the sandbox's own steps and times; **deploy** is a labelled animation with no result of its own.
- **Mentor:** three written hints per ticket, from question to pointer. Never the solution. Hints are recorded and lower no pay.
- Security roles get reading and fixing tasks in the sandbox only: find the missing check, repair it. Nothing is attacked.

## Interface

`/career` (dashboard), `/career/cv`, `/career/vacancies`, `/career/applications/:id`, `/work` (board), `/work/tickets/:code` (workspace), `/career/home` and `/settings/tutorial`.
Every page works without 3D and by keyboard. The city only leads to them: reception opens the company, HR's desk the application, a computer the workspace.

Tutorial client: `TutorialManager` (reads progress, one mission at a time), `TutorialMission`, `TutorialStep`, `TutorialGuideNPC` (city people batch), `TutorialDialogue`,
`MissionTracker`, `WorldObjectiveMarker` (uses the navigation route), `TutorialReward`. Skipping is one button, and every mission can be replayed without a reward.

| Mission | What completes it on the server | Reward |
|---|---|---|
| 1 Welcome | Client says so | none |
| 2 Visit home | Client says so | none |
| 3 Understand career | Quiz answered | small, once |
| 4 Explore companies | Client says so | none |
| 5 Prepare application | A CV with the required parts exists | small, once |
| 6 Apply | An application was submitted | small, once |
| 7 First assessment | A scored attempt exists | none |
| 8 Interview | An interview stage was completed | none |
| 9 First offer | An offer was answered, either way | none |
| 10 First working day | Onboarding finished | small, once |

Every mission stayed closed, with the reason, until its phase was delivered; since Phase 4 all ten are open.

## 3D

| Need | Solution |
|---|---|
| Offices | Existing rooms first. A company is a tenant: logo wall, colours by archetype, own people. Three companies at launch, one building each |
| More companies | New layouts through the existing pipeline (`company_interior.py`), in the business area |
| Starter home | One new room set made by a repository Blender script, entered like the Backend offices (`features/interiors`): the city is hidden meanwhile, so it costs no frame time outside |
| Everyone's home | Same address, own state: the city has one player at a time, so nobody can collide over a flat |
| Furniture | Slots in the room plan; one instanced kit; bought items replace the starter ones |
| Name and level | One sprite above the player, drawn once, hidden in first-person views and photos |

Budgets: home at most 600 kB of rooms plus 1.2 MB of furniture, loaded at its door only; first visit to the city grows by at most 150 kB; the worst frame at a door
stays within today's range. Third-party models only through the licence gate and with approval for each download.

## Security

Every query is scoped to the session's user; another person's application, contract or ticket answers 404. Keys, hidden checks and scoring rules never appear in a
response; a test scans the responses for them. Submissions have size limits, use the per-user run slot and a rate limit. Text by players is shown as text.

## When the sandbox is off

Production has no sandbox today. Then a code stage answers `503 RUNNER_UNAVAILABLE`, the application waits without losing anything, and HTML and CSS tasks and quizzes go on
working. **The career path for JavaScript cannot be finished in production until an isolated runner is approved.** This is a release blocker for Phase 3, not for Phase 1 or 2.
