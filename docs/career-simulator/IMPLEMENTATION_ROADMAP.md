# Implementation roadmap

Proposal of 2026-12-26. One phase at a time, each after the owner's approval, from a clean tree. This roadmap replaces slices 3.3 to 3.8 of
[PHASE_3_ROADMAP.md](../phase-3/PHASE_3_ROADMAP.md) if approved; slice 3.2 (REP and project quality) moves into Phase 8.

## Decisions needed

| | Question | Recommendation | Needed before |
|---|---|---|---|
| D1 | Junior from the start, or platform rank Intern? | Both: employment level Junior, rank unchanged | Phase 1 |
| D2 | May the database hold fictional companies? | Yes, labelled; change the rule in CLAUDE.md | Phase 2 |
| D3 | Limit side jobs to 8,000 coins a day | Yes. Approved 2026-12-29 | Phase 6 |
| D4 | A code sandbox for production | Separate project; without it coding stages stay local. AWS Lambda chosen 2026-12-29, written, trial in AWS open: [JUDGE_ON_AWS.md](../phase-3/JUDGE_ON_AWS.md) | Releasing Phase 3 |
| D5 | First roles | Frontend, backend, full-stack; cybersecurity later | Phase 3 |

Each phase with a migration needs its own approval of schema and API, and a backup of the development database first.

## Phases

### 1 New player and tutorial
**Done 2026-12-26:** [PHASE_1_NEW_PLAYER.md](PHASE_1_NEW_PLAYER.md). D1 decided as recommended.
- **Backend:** `career_identities`, `tutorial_progress`, `notifications`, `home_ownerships`; registration creates identity and starter home in its transaction; older accounts get
  both, without coins, at their next session.
- **City:** starter home (Blender script, source and GLB), entrance in the residential area, name and level above the player, guide, markers through navigation.
- **Pages:** tutorial tracker, notification list, tutorial in settings. Missions 1 to 4 work; the rest are shown as coming.
- **Done when:** two registrations at once give one identity, one home, one balance; progress survives a reload and another browser; skipping works; three languages; the first
  visit grows by at most 150 kB.

### 2 Companies
**Done 2026-12-27 for the first three companies:** [PHASE_2_COMPANIES.md](PHASE_2_COMPANIES.md). D2 decided as recommended. The other seven are a second delivery.
- Migration for companies, departments, people, vacancies; seed of three complete companies (e-commerce, SaaS, FinTech), the other seven as a second delivery.
- Reception, HR and team lead in existing rooms; company page, vacancy page, map.
- **Done when:** every company shown has real pages behind it, all texts exist in three languages, and nothing carries a real company's name.

### 3 Recruitment
**Done 2026-12-27, not releasable before D4:** [PHASE_3_RECRUITMENT.md](PHASE_3_RECRUITMENT.md). D5 decided as recommended.
- CV from real records, application machine, screening, assessment, pairing, interview, decision, feedback, reapplying.
- `CodeGrader` extracted from Practice first, as a change of its own with all practice tests green.
- **Content:** for each of three roles 2 assessments, 1 pairing task, 30 questions, all with reference answers.
- **Done when:** every legal and illegal transition is tested, both an accepted and a rejected path run through the API, and no response contains a key.

### 4 Employment and onboarding
**Done 2026-12-28, not releasable before D4:** [PHASE_4_EMPLOYMENT.md](PHASE_4_EMPLOYMENT.md).
- Offer, contract, probation, ten onboarding steps, mentor, resignation.
- **Done when:** a second active contract is impossible even with two requests at once, and declining costs nothing.

### 5 Projects and daily work
**Done 2026-12-29, not releasable before D4:** [PHASE_5_WORK.md](PHASE_5_WORK.md).
- Board, workspace, simulated pull request, review, QA, CI, sprint. One project per company with 8 tickets, 24 in all.
- **Done when:** a wrong solution gets a useful comment, a right one is completed once, and dependencies hold.

### 6 Salary
**Done 2026-12-29, not releasable before D4:** [PHASE_6_SALARY.md](PHASE_6_SALARY.md). The test for upkeep came with homes in Phase 7.
- Payroll, bonuses, payslips, D3.
- **Done when:** the tests in [ECONOMY_DESIGN.md](ECONOMY_DESIGN.md) pass.

### 7 Homes
**Done 2026-12-29:** [PHASE_7_HOMES.md](PHASE_7_HOMES.md). Upkeep only shows where payslips exist, so in practice after D4.
- Three more homes, furniture, equipment, upkeep. Existing cars unchanged.

### 8 Progression and people
**Done 2026-12-29, not releasable before D4:** [PHASE_8_PROGRESSION.md](PHASE_8_PROGRESSION.md). New companies, and Senior and above, are left for later.
- Junior+, Middle and above, REP ledger, promotion reviews, transfers, daily life of the staff, remaining companies and tickets.

### 9 Integration and audit
**Done 2026-12-29:** [FINAL_ACCEPTANCE_REPORT.md](FINAL_ACCEPTANCE_REPORT.md). The simulator is not releasable before D4.
- The 23-step journey in a real browser against the real backend, performance compared with the baseline, accessibility, security review, final report.

## Checks after every phase

`typecheck`, `lint`, frontend tests, `build`, `api:typecheck`, backend unit and integration tests, a run in the browser, `perf:play` against the baseline. Results are reported as
they are; what was not run is named.

## Migration plan

1. Additive migrations only: new tables, new enum values, one optional column. Nothing is renamed or dropped.
2. New enum values get a migration of their own, because PostgreSQL cannot use a value in the transaction that adds it.
3. Order: backup, `codearena_test`, integration tests, development database, count users, coins and submissions before and after.
4. Seeds are idempotent and per domain, like `db:seed:vehicles`.
5. Going back means the old application on the new schema; new tables are simply unused.

## Risks

| Risk | Effect | Answer |
|---|---|---|
| **Content**: tickets, tasks and questions need hidden checks, solutions and three languages | Largest part of the work; thin content makes a hollow game | Fixed numbers per phase, automatic test of every reference solution |
| No sandbox in production | The JavaScript path stops at the assessment | D4; HTML, CSS and quizzes go on |
| Size of the whole | Unfinished systems side by side | A closed door is shown as closed; every phase is usable alone |
| Two ladders confuse players | "Am I an intern or a junior?" | One is called "CodeArena rank", the other is the job; test with a person |
| Side jobs beat a salary | A career has no sense | D3 |
| Review by rules feels mechanical | Little learning | Comments with reasons and lines; real mentors can come later through the existing review pages |
| 3D costs frame time | Stutter | Rooms hidden from the city, loaded at the door, measured before and after |
| Answers spread between players | Tests lose value | Question pools, variants, explanation of own code |
| Coins without limit | Inflation | Every ticket pays once |
| Parallel work by a second developer on `main` | Conflicts in schema and registry | Small phases, migration names agreed, merge often |
| Weak development computer (about 2 GB free memory) | Tests time out | Two workers for the backend, four for the frontend |

## Not planned

Multiplayer offices, real GitHub pushes, real employers, payments, LLM reviewers, voice.
