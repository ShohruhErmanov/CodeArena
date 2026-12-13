# Skills & Assessments (Slice 2)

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

## Assessments

| Kind | Seeded | Scoring |
|---|---|---|
| Multiple choice | 12 Beginner assessments (5 questions each, 10 min, pass at 80%) and the Junior rank technical assessment (8 questions, 20 min, pass at 75%) | Exact-set match per question, weighted by points, no partial credit: `floor(earned × 100 / total)` |
| Practical code (JavaScript) | 3 Intermediate tasks (`groupBy`, `isBalanced`, `twoSum`; 30 min, pass at 80%) | Share of visible and hidden tests passed |

Engine rules (`assessments.service.ts`):

- **Start:** the server checks eligibility (skill active, previous level verified, prerequisites met, no pending review, a daily attempt limit (default 3 per 24 h) and an available runner) and answers 422 `NOT_ELIGIBLE` with the reasons. Starting again resumes the open attempt. A partial unique index allows one in-progress attempt per developer and assessment, so concurrent starts share one attempt.
- **View:** questions are sent **without** answer keys. Coding tasks show visible examples and the number of hidden tests only.
- **Time limit:** `expires_at` is set on start. A submission more than 5 s after it is refused (409 `ATTEMPT_EXPIRED`). The countdown in the UI is only a display.
- **Submit:** the body may contain only `answers` or `code`; a client `score`, `passed` or `status` is rejected with 400. The server scores the attempt, then in one transaction moves it IN_PROGRESS → SCORED with a conditional update. Of N concurrent submissions exactly one is scored, and the rest get 409. The same transaction writes an `ASSESSMENT_SUBMITTED` audit entry and a progress event, and verifies Beginner automatically on a pass.
- **Results:** per-question correct/incorrect (the correct options are not revealed, so the bank stays reusable); per-test results for coding, with hidden tests reporting pass/fail only.

### Code sandbox

Practical submissions run in a throwaway Docker container (`backend/src/modules/assessments/runner/`):

```
docker run --rm -i --pull never --network none --read-only --cap-drop ALL
  --security-opt no-new-privileges --pids-limit 64 --memory 128m --memory-swap 128m
  --cpus 0.5 --ulimit nofile=64:64 --user node node:22-alpine@sha256:2dcba0c1…
```

- The harness gets the code and the **inputs only**. Expected outputs never enter the container. The backend compares canonical JSON of the outputs, so code that escapes the per-call `vm` timeout cannot forge "passed" results.
- Each call has a 1 s time limit inside a `vm` context without `require`, `process` or `fetch`. The container has a 15 s wall clock (`docker kill` on timeout), output is capped at 64 KB, and at most 2 runs execute at once.
- `CODE_RUNNER=docker` (the default in development and test) or `disabled` (the default in production until a dedicated runner host exists). While disabled, practical assessments are hidden and starting one answers 503 `RUNNER_UNAVAILABLE`.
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
- `passedTechnicalAssessment`: whether there is a passed attempt of an active `RANK_TECHNICAL` assessment targeting the next rank. This is read inside the promotion's serializable transaction.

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
