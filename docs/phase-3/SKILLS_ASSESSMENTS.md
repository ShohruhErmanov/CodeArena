# Skills & Assessments (Slices 2–2.2)

How developers prove what they can do. Every level is earned through a server-scored assessment, and levels above Beginner also need a mentor's review. No endpoint sets a skill level directly, and a developer cannot edit their own levels.

## Catalogue

- **Categories** (`skill_categories`), seeded: Frontend Development, Backend Development, Database Engineering, DevOps, Cybersecurity, Algorithms & Problem Solving. Admins create, rename, reorder and deactivate them.
- **Skills** (`skills`): name, description, category, learning objectives, prerequisites (`skill_prerequisites`: another skill at a minimum level) and an active flag. 12 skills are seeded, two per category. Four have a Beginner prerequisite: REST API Design needs Node.js, Data Modeling needs SQL Fundamentals, Secure Authentication needs Web Security Fundamentals, and Problem Solving needs Data Structures.
- **Levels:** Beginner (1), Intermediate (2), Advanced (3), Expert (4). Each skill has one `skill_level_requirements` row per level, saying whether it needs an assessment, project evidence or a mentor review.

| Level | Seeded rule | How it is verified |
|---|---|---|
| Beginner | assessment | Automatically, in the same transaction that scores a passing attempt |
| Intermediate | assessment + mentor review | The developer submits the passed attempt; a mentor approves it |
| Advanced | assessment + https project evidence + mentor review | Same, with a project link |
| Expert | assessment + https project evidence + mentor review | Same |

The seed (`backend/prisma/seed-data/skills.ts`) is **create-only**. It adds missing categories, skills, level rules and assessments, and never updates an existing row, so an administrator's edits survive every re-run. It validates every question and coding task before writing.

## Authoring and publication

Open **Author** in the navigation as ADMIN or SUPER_ADMIN. The management list at `/admin/assessments` has search, filters and paging. Use `/new` under that route to select a skill and level or a technical rank. Enter the scoring rules and content. Use Save draft while the document is incomplete. Preview and Validate save changes before checking them.

- `/:id/edit` manages a draft as one ordered document. Adding, removing or reordering questions, changing single or multiple keys and editing example or hidden cases are atomic on save.
- `/:id/preview` shows the candidate projection without grading, consuming an attempt or running a solution.
- Publish validates persisted content again. Only one assessment per target can be live. A different series must be explicitly archived before replacement. Use **New version** on the latest version to keep the target and copy its content. Publishing that copy archives its predecessor in the same transaction.
- `/:id/history` shows versions and recent audit events. Use the returned revision counter for writes. A concurrent change returns a conflict. Draft history records actions, not a restorable snapshot of every keystroke.
- The lifecycle is DRAFT → PUBLISHED → ARCHIVED. Earlier attempts remain readable and submittable by their owners until their original deadlines. Only published rows accept new starts. The rolling daily count spans versions for a skill and level or rank. Existing rank passes continue to count.
- Admin validation checks structure, answer references, signature, source and response budgets, unique inputs and visible/hidden cases. It cannot establish semantic correctness of arbitrary authored content. Review the expected results before publication.

## Seed coverage

| Skill | Beginner | Intermediate | Advanced | Expert |
|---|---|---|---|---|
| HTML & CSS | Quiz | Checkout layout and controls | Responsive layout | Rendering and accessibility |
| JavaScript | Quiz | Code | Event snapshots (code) | Template dependencies (code) |
| Node.js | Quiz | Startup configuration (code) | Streams | Shutdown and overload |
| REST API Design | Quiz | Shipment resources | Reliable updates | Pagination and caching |
| SQL Fundamentals | Quiz | Monthly sales report | Query and index design | Transaction consistency |
| Data Modeling | Quiz | Inventory constraints | Changing relationships | Temporal projections |
| Git Workflow | Quiz | Focused pull request | Release repair | Divergent branches |
| Containers | Quiz | Compose troubleshooting | Builds and operations | Rollout safety |
| Web Security Fundamentals | Quiz | Release privacy | Data boundaries | Shared infrastructure |
| Secure Authentication | Quiz | Account settings | Recovery and sessions | Identity lifecycle |
| Data Structures | Quiz | Code | LRU eviction (code) | Build ordering (code) |
| Problem Solving | Quiz | Code | Peak bookings (code) | Weighted scheduling (code) |

The 24 upper-level assessments are in `backend/prisma/seed-data/upper.ts`. The 18 quizzes use three scenario questions each, with one best answer, an administrator explanation and a 75% threshold. Six JavaScript problems include weighted examples and hidden cases. The combined seed defines 48 skill assessments and one Junior technical assessment.

### Intermediate coverage (Slice 2.2)

The nine additions in `backend/prisma/seed-data/intermediate.ts` use the existing versioned seed workflow. Eight quizzes each present four engineering decisions with three choices per decision. Each question is worth one point, with a private rationale in the authoring document. A learner needs three correct answers within 15 minutes. The Node.js task takes an ordinary object of string settings and tests defaults, conversion and whole-value validation. It uses the existing JavaScript runner, two examples and eight private cases. It never reads host settings. The threshold is eight of ten points within 30 minutes. All nine allow three starts per rolling 24 hours.

Every skill requires its verified Beginner level before Intermediate. REST API Design also requires Node.js Beginner, Data Modeling requires SQL Fundamentals Beginner, Secure Authentication requires Web Security Fundamentals Beginner, and Problem Solving requires Data Structures Beginner. A passing Intermediate attempt needs mentor approval to unlock Advanced. Advanced and Expert each require a passing attempt, HTTPS project evidence and mentor approval. Only a verified skill counts toward the Junior skills check, once per skill regardless of subsequent levels.

The four Intermediate coding tasks depend on Docker availability. With the runner disabled, their content remains published but learners cannot start those practical assessments. The security scenarios draw on OWASP guidance for [session renewal](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [reauthentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) and [logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

## Assessments

| Kind | Seeded | Scoring |
|---|---|---|
| Multiple choice | 8 Intermediate quizzes, 18 upper-level quizzes, 12 Beginner assessments (5 questions each, 10 min, pass at 80%) and the Junior rank technical assessment (8 questions, 20 min, pass at 75%) | Exact-set match per question, weighted by points, no partial credit: `floor(earned × 100 / total)` |
| Practical code (JavaScript) | 6 upper-level tasks and 4 Intermediate tasks (`readConfig`, `groupBy`, `isBalanced`, `twoSum`, 30 min, pass at 80%) | Percentage of test points earned, defaulting to one point per legacy case |

Engine rules (`assessments.service.ts`):

- **Start:** the server checks eligibility (skill active, previous level verified, prerequisites met, no pending review, a daily attempt limit (default 3 per 24 h) and an available runner) and answers 422 `NOT_ELIGIBLE` with the reasons. Starting again resumes the open attempt. A partial unique index allows one in-progress attempt per developer and assessment, so concurrent starts share one attempt.
- **View:** questions are sent **without** answer keys. Coding tasks show visible examples and the number of hidden tests only.
- **Time limit:** `expires_at` is set on start. A submission more than 5 s after it is refused (409 `ATTEMPT_EXPIRED`). The countdown in the UI is only a display.
- **Submit:** the body may contain only `answers` or `code`; a client `score`, `passed` or `status` is rejected with 400. The server scores the attempt, then in one transaction moves it IN_PROGRESS → SCORED with a conditional update. Of N concurrent submissions exactly one is scored, and the rest get 409. The same transaction writes an `ASSESSMENT_SUBMITTED` audit entry and a progress event, and verifies Beginner automatically on a pass.
- **Results:** per-question correct/incorrect (the correct options are not revealed, so the bank stays reusable); per-test results for coding, with hidden tests reporting pass/fail only.

### Languages

The database, scoring, notes and audit log hold English. The controllers put the words of the request's `Accept-Language` into the answer (`assessments/assessment-i18n.ts`): titles, instructions, tasks, questions and options, for players and for the mentor's review. Ids stay, so answers and scores mean the same in every language.

- The texts are in `backend/prisma/seed-data/assessment-i18n/{uz,ru}.ts`, by the code of the assessment, in the order of the seed's questions and options. Options that are code are left out. Titles such as "JavaScript: Beginner assessment" are composed by the page (`assessmentTitle` in `src/i18n/content.ts`).
- A text is found by its English words. A question whose prompt or options an administrator changed or wrote is shown whole in English, never beside a translation of something else.
- A new or changed question in the seed needs both languages: `backend/test/unit/assessment-i18n.test.ts` fails without them, and when a number or a name in code gets lost.
- The explanations of the authoring page are not translated; players never receive them. No native speaker has read the Russian.

### Code sandbox

Practical submissions run in a throwaway Docker container (`backend/src/modules/assessments/runner/`):

```
docker run --rm -i --init --pull never --network none --read-only --cap-drop ALL
  --security-opt no-new-privileges --pids-limit 64 --memory 128m --memory-swap 128m
  --cpus 0.5 --ulimit nofile=64:64 --user node node:22-alpine@sha256:2dcba0c1…
  timeout -s KILL 20 node --input-type=module -e <harness>
```

- The harness gets the code and the **inputs only**. Expected outputs never enter the container. The backend compares canonical JSON of the outputs, so code that escapes the per-call `vm` timeout cannot forge "passed" results.
- Each call has a 1 s time limit inside a `vm` context without `require`, `process` or `fetch`. The container has a 15 s wall clock (`docker kill` on timeout), output is capped at 64 KB, and at most 2 runs execute at once.
- Crash safety (after the 2.3 acceptance audit): inside the container, `timeout -s KILL 20` ends the harness even if the API dies and never sends `docker kill`. `--init` is required for this, because a process running as PID 1 ignores that signal. A slot stays taken until its container has exited, or 10 s after the kill if docker never reports the exit. On startup the API kills leftover `codearena-judge-*` containers older than 50 s.
- Admission (Slice 2.3, `runner/run-slots.ts`): at most 8 runs wait behind the 2 running ones, and each user holds one place, running or waiting. Anything beyond that answers 503 `RUNNER_BUSY` without running. Before a run, the submission claims its attempt (`scoring_started_at`), so parallel submissions of one attempt start one container; the others get 409 `SUBMISSION_IN_PROGRESS`. If the run is refused or fails, or the score cannot be recorded, the request releases its own claim; it never clears a newer claim taken by another request. A claim older than 120 s (a crashed request) can be taken over. Only `code`, `functionName`, `inputs` and `timeoutMs` enter the container.
- Development and test can use Docker or disable judging. Production forces the local runner off even if Docker is requested. While disabled, practical assessments are hidden and starting one answers 503 `RUNNER_UNAVAILABLE`.
- `CODE_RUNNER_IMAGE` overrides the image and must be a valid image reference. The default is pinned by digest. `--pull never` means the image must be pulled in advance: `docker pull node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498`.

## Verification and mentor review

1. The developer passes an Intermediate+ assessment and calls `POST /developer/skill-verifications` with `{ attemptId, evidenceUrl?, evidenceNotes? }`. The skill and level are taken from the attempt, never from the request. The attempt must be their own, scored, passed and not used before. Evidence must be an `https://` URL when the level requires it; the server stores it and never fetches it. There is one pending request per developer, skill and level.
2. Mentors (MENTOR, ADMIN, SUPER_ADMIN) see the queue (`/mentor/reviews`). It never contains their own requests, and opening or deciding one's own request answers 403 `SELF_REVIEW_FORBIDDEN` for every role.
3. A decision (`APPROVED` or `REJECTED`, with 10–2000 characters of feedback) is accepted once, through a conditional status update; any later decision answers 409 `ALREADY_DECIDED`. In the same transaction:
   - a `skill_reviews` row is written,
   - approval grants the level (exactly one level up, with a conditional update),
   - rejection writes a `VERIFICATION_REJECTED` event,
   - a `SKILL_REVIEW_DECIDED` audit entry is written.
4. The developer can withdraw a pending request.

## History and audit

- `skill_progress_events` records `ASSESSMENT_PASSED`, `ASSESSMENT_FAILED`, `VERIFICATION_REQUESTED`, `VERIFICATION_WITHDRAWN`, `VERIFICATION_REJECTED` and `LEVEL_VERIFIED`, with the actor. It is shown at `/skills/history`.
- `skill_progress_events` and `skill_reviews` are **append-only**: database triggers reject UPDATE and DELETE.
- `audit_logs` adds `SKILL_CATEGORY_CREATED/UPDATED`, `SKILL_CREATED/UPDATED`, `ASSESSMENT_SUBMITTED`, `SKILL_VERIFICATION_REQUESTED/WITHDRAWN`, `SKILL_REVIEW_DECIDED` and `SKILL_LEVEL_VERIFIED`.

## Career integration

`CareerMetricsService` now reads:
- `verifiedSkillLevels` from `developer_skills`, as levels 1–4;
- `passedTechnicalAssessment`: whether there is a passed attempt of a `RANK_TECHNICAL` assessment targeting the next rank. This is read inside the promotion's serializable transaction.

`VERIFIED_SKILLS` and `TECHNICAL_ASSESSMENT` are therefore real checks. Projects, code quality, active weeks and mentor approval of promotions stay pending (Slice 4+), so the seeded requirements still cannot all be met. The integration test relaxes JUNIOR temporarily, promotes a developer using only verified data, and restores the seeded values afterwards. Skill levels never change XP, REP or coins; those stay separate.

The level scale was 1–5 in Slice 1. Migration `20261213093541_slice2_skills_assessments` clamped every `VERIFIED_SKILLS.minLevel` above 4 to 4, writing a `RANK_REQUIREMENT_UPDATED` audit row for each change. It reworded only descriptions that an administrator had never edited.

## Pages

| Route | Who | What |
|---|---|---|
| `/skills` | everyone (progress when signed in) | Skills Dashboard: verified skills, category filter, the skill tree with a four-node level track per skill |
| `/skills/:code` | everyone | Skill Detail: objectives, prerequisites, each level's rule, status and reasons it is locked, plus "Start assessment" |
| `/assessments/attempts/:id` | owner | Assessment interface (timer, choices or code editor), then results and the mentor-review request form |
| `/skills/history` | signed in | Progress events and attempts, paginated |
| `/mentor/reviews` | MENTOR, ADMIN | Review queue, evidence, submitted code, review history, and approve or return with feedback |
| `/developer` | signed in | The promotion checklist links to `/skills` and starts the next rank's technical assessment |
