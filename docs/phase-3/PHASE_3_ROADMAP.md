# Phase 3 roadmap

This roadmap supersedes the "Slice status" numbering in [PHASE_3_IMPLEMENTATION.md](PHASE_3_IMPLEMENTATION.md) for unbuilt work. Each slice is proposed, not approved. Slices start one at a time, after explicit approval, from a clean tree. The evidence behind the ordering is in [PHASE_3_ARCHITECTURE_AUDIT.md](PHASE_3_ARCHITECTURE_AUDIT.md).

Every slice must leave these true:
- All existing gates pass: typecheck, lint, frontend tests, build, backend unit and integration tests.
- New tests cover the slice.
- Migrations are additive and verified on `codearena_test`.
- The seed stays idempotent.
- Documentation is updated.
- Nothing is committed or pushed without approval.

## Order and dependencies

```
2.3 Readiness ─► 3.1 Projects ─► 3.2 Project quality + XP/REP ledger ─► 3.3 Activity
                                                    │
                    3.4 Companies ─► 3.5 Recruitment ─► 3.6 Contracts ─► 3.7 Economy (coins, salary, shop)
                                                                              │
                                                     3.8 Office / world integration ◄┘ ─► 3.9 Release audit
```

Projects come before companies, because four of the six unmet promotion requirements need project, quality or activity data. Companies are independent of 3.1–3.3 apart from the shared ledger pattern. 3.4 may start after 3.2 if that is preferred.

## Slices

### 2.3 Deployment readiness: done

Done: S1, S2, S3, S10, T1–T3, DEPLOYMENT_GUIDE, SECURITY_REVIEW, TEST_REPORT. See the Slice 2.3 section of PHASE_3_IMPLEMENTATION.md.
Left open for a decision: D1, the optional CI workflow, and the branch merge.

The original scope, kept for reference:

Scope:
- Decide the merge of `feat/assessment-authoring` (user).
- With approval, apply migration `20261213152000_slice21_authoring` and the idempotent seed to the dev DB (`migrate deploy`, no reset). Verify counts before and after.
- Bound the code-runner queue (`RUNNER_BUSY`), claim an attempt before sandbox execution, and add a per-user in-flight limit (S2).
- Make Swagger configurable and off by default in production (S3). Make the bind address configurable (S10).
- Document a non-owner database role for production without TRUNCATE (S5).
- Propose the DISTINGUISHED skill-count fix (D1) as an audited requirement edit.
- Sync `CLAUDE.md` and `PHASE_3_IMPLEMENTATION.md` (T1, T2) and fix the Developer Tower copy (T3).
- Create `DEPLOYMENT_GUIDE.md` (env reference without values, migrate and seed procedure, `pg_dump` backup and tested restore into a scratch DB), plus `SECURITY_REVIEW.md` and `TEST_REPORT.md`.
- Optionally add a CI workflow running the existing gates.

Acceptance:
- The dev DB has 3/3 migrations, and the existing user and attempt counts are unchanged.
- New unit and integration tests cover the runner-busy and double-submit cases.
- A production config test proves the runner is disabled and Swagger is off.

Risk: it touches the dev DB. Take a backup first.

### 3.1 Project system: done

Built to the approved Slice 3.1 brief, which replaced the proposal that used to be here. See [PROJECTS_SYSTEM.md](PROJECTS_SYSTEM.md).
- Developer-owned projects, not admin-authored briefs. The lifecycle is `DRAFT → PUBLISHED → ARCHIVED` (with restore), and verification is a separate submission: `PENDING_REVIEW → APPROVED | CHANGES_REQUESTED | REJECTED`, or `WITHDRAWN`.
- Mentor review uses six criteria rated MEETS / PARTIALLY_MEETS / DOES_NOT_MEET / NOT_ASSESSED, not a 7-criterion integer rubric. Slice 3.2 needs a decision on how (or whether) these ratings become a quality score.
- Evidence links are https only, length-limited and never fetched. History is append-only, every change is audited, and there is a public portfolio.
- Tested: every transition including illegal ones, IDOR, self-review, double decision and double submission, URL validation, database-level history protection.
- Open: media uploads (no storage system), moderation of public content, and the admin-authored briefs if they are still wanted.

### 3.2 Project quality and career integration

**Done 2026-12-29** as part of the career simulator's [Phase 8](../career-simulator/PHASE_8_PROGRESSION.md): the REP ledger, approved projects and mentors' ratings. Verified skill levels grant nothing yet.

Scope:
- `CareerMetricsService` reads verified projects (`VERIFIED_PROJECTS`: a submission APPROVED for the project's current revision, or any approval, to be decided) and a quality score (`MIN_AVERAGE_CODE_QUALITY`) derived from the 3.1 criterion ratings or a new rubric.
- An append-only XP/REP ledger with a unique idempotency key per grant. `developer_profiles.xp/rep` become a cached sum updated in the same transaction.
- Grants for verified skill levels and approved projects.

Acceptance:
- Replaying an event grants nothing.
- Concurrent grants of one key yield one row.
- The ledger sum equals the profile value (consistency test).
- XP alone still never promotes.

Decision needed: grant amounts (a configurable reward-rule table is proposed).

### 3.3 Developer activity

Scope:
- Activity events derived from existing server events, ISO-week activity (`ACTIVE_WEEKS`), streaks and weekly goals.
- Achievement definitions and awards (idempotent).
- In-app notifications, stored in Postgres, with no websockets yet.

Acceptance:
- Week boundaries are tested across time zones (stored UTC).
- Clients cannot post activity directly.

### 3.4 Virtual companies

Scope:
- Companies, departments, memberships with company-scoped roles (Founder … Intern).
- A company-scoped authorization guard, profile, activity feed and company REP.

Acceptance:
- Cross-company IDOR tests on every endpoint.
- Role changes are audited.
- The last founder cannot leave.

### 3.5 Recruitment

Scope:
- Vacancies (skills, rank, experience).
- Server-side eligibility.
- Applications `DRAFT → SUBMITTED → REVIEWING → INTERVIEW → ACCEPTED | REJECTED | WITHDRAWN`.
- Interview simulation that reuses assessments.
- A recruiter dashboard scoped to the company.

Acceptance: ineligible applications are refused, self-review is impossible, and recruiters see only their own company.

### 3.6 Virtual contracts

Scope: contract templates, scope, milestones, deliverables, review and approval, completion history, all labelled as simulation.

Acceptance: legal and illegal transitions are tested, and every change is audited.

### 3.7 Virtual economy

Scope:
- A CA Coin ledger, separate from XP/REP but following the same pattern.
- A wallet view, reward rules, simulated salary from contracts, a cosmetic shop, inventory and purchase history.
- No transfers, gambling, loot boxes or real money.

Acceptance:
- Negative balances are impossible at the DB level.
- Duplicate purchases are blocked by idempotency keys.
- A concurrency test runs N parallel purchases.

Redis and BullMQ are added only if scheduled salary needs them.

### 3.8 Developer office and world integration

Scope:
- 3D panels link to the real routes (career, skills, projects, companies, jobs, shop).
- Personal and company offices are lazy-loaded.
- 2D navigation stays equivalent.

Acceptance:
- Frame budget, disposal and mobile checks per `docs/3d/PERFORMANCE_GUIDELINES.md`.
- A browser check on desktop and at 375 px.

### 3.9 Final integration and release audit

Scope:
- A Playwright E2E suite for the main journeys.
- Cross-module security review, performance and database audit.
- Deployment readiness sign-off.

## Open decisions for the user

1. Merge `feat/assessment-authoring` into `main` (and push) before Slice 2.3?
2. Approve applying the pending migration and seed to the dev database.
3. DISTINGUISHED: lower `VERIFIED_SKILLS` to 12, or plan more skills?
4. Order after 3.3: companies next (as above), or the economy first?
