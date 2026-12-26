# Database Schema (Slices 1–3.1)

PostgreSQL 17, Prisma ORM 7.10.1 (`backend/prisma/schema.prisma`). Migrations are in `backend/prisma/migrations`. Databases: `codearena` (development) and `codearena_test` (integration tests only). Neither is ever reset by tooling in this repository; tests create uniquely named rows instead.

## Migration `20261212191306_slice1_identity_career`

| Table | Purpose | Key constraints |
|---|---|---|
| `users` | The single authentication table | `email` unique and lower-case (CHECK); `role` enum (STUDENT, MENTOR, COMPANY_OWNER, ADMIN, SUPER_ADMIN); `status` (ACTIVE, SUSPENDED); `token_version` for session revocation |
| `developer_profiles` | One per user | `user_id` unique FK (cascade); `display_name_key` unique (case-insensitive names); `rank_id` FK (restrict); `xp`/`rep` integers with CHECK ≥ 0; `avatar` JSON validated by the API |
| `developer_ranks` | The 7-level ladder | `code` unique enum; `level` unique, CHECK 1–7 |
| `rank_requirements` | Configurable requirements to enter a rank | `(rank_id, kind)` unique; `params` JSON validated per kind in code; `updated_by_id` FK (set null) |
| `career_history` | Joined / promoted / adjusted events | FKs to profile (cascade), from/to rank (restrict), actor (set null); index `(profile_id, created_at)` |
| `audit_logs` | Security and administration trail | BIGINT identity; actor FK (restrict); indexes on actor+time, entity, action+time; **append-only trigger** |

All timestamps are `timestamptz(3)`. All ids are UUIDs except rank and requirement ids (small integers) and audit ids (bigint, ordered).

## Integrity enforced by PostgreSQL (not just the app)

```sql
CHECK ("xp" >= 0), CHECK ("rep" >= 0)                    -- developer_profiles
CHECK (length(btrim("display_name")) >= 3)
CHECK ("level" BETWEEN 1 AND 7)                          -- developer_ranks
CHECK ("email" = lower("email"))                         -- users
BEFORE UPDATE OR DELETE ON audit_logs → RAISE EXCEPTION   -- append-only
```

Integration tests prove the trigger and the XP check against the real database.

## Deletion behaviour

- Deleting a user cascades to the profile and its career history.
- Audit rows **restrict** deletion of their actor. Accounts are meant to be suspended, not deleted, so the trail stays complete.
- Ranks referenced by profiles or history cannot be deleted.

## Migration `20261213093541_slice2_skills_assessments`

Additive only: no existing table or column changed. One data step clamps `VERIFIED_SKILLS.minLevel` from the old 1–5 scale to 1–4, with an audit row per change.

| Table | Purpose | Key constraints |
|---|---|---|
| `skill_categories` | Admin-managed categories | `code` unique; `is_active`; `updated_by_id` FK (set null) |
| `skills` | Skill definitions | `code` unique; category FK (restrict); `learning_objectives` JSON |
| `skill_prerequisites` | Skill → required skill at a level | PK `(skill_id, required_skill_id)`; CHECK not self |
| `skill_level_requirements` | 4 rows per skill: what each level needs | `(skill_id, level)` unique |
| `assessments` | Skill-level or rank technical assessments | `code` unique; CHECKs: target matches purpose, passing score 0–100, positive time limit and attempts, `practical` present exactly for PRACTICAL_CODE; partial unique: one active per skill+level and per rank |
| `assessment_questions` | Multiple-choice questions | `correct_option_ids` is restricted to authorized authoring responses; CHECK points > 0 |
| `assessment_attempts` | One attempt (UUID) | CHECK score 0–100; CHECK SCORED ⇔ score, passed and submitted_at set; **partial unique: one IN_PROGRESS per user and assessment** |
| `developer_skills` | A developer's verified level per skill | `(user_id, skill_id)` unique; written only by `SkillProgressService.grantLevel` |
| `skill_verification_requests` | Requests for mentor review | `attempt_id` unique (an attempt is used once); **partial unique: one PENDING_REVIEW per user, skill and level** |
| `skill_reviews` | Mentor decisions with feedback | **append-only trigger** |
| `skill_progress_events` | Complete progression history | BIGINT identity; **append-only trigger** |

The enum `audit_action` gains nine values (see SKILLS_ASSESSMENTS.md).

## Migration `20261213152000_slice21_authoring`

Applies in place to the existing schema. No new table or attempt reassignment is required.

- `AssessmentStatus` has DRAFT, PUBLISHED and ARCHIVED. Active legacy rows become published v1. Other legacy rows become archived v1. Legacy publication timestamps use creation time as an approximation. System seed authors are nullable.
- `assessments.series` groups versions. The original code is the legacy series identifier. Authored documents use generated codes. Unique `(series, version)` prevents competing successors. Positive `revision` is the optimistic concurrency counter for writes within a version.
- Author and publisher UUIDs reference users with restricted deletion. Status/update time and both user references are indexed. Publication and retirement times are checked against status. The old active flag equals PUBLISHED, retaining the existing partial uniqueness constraints per target.
- Database triggers protect frozen assessment rows, prevent removal, disallow moving questions across versions and guard question writes with the assessment row lock. Only drafts have editable questions. Their optional explanation and difficulty are stored on `assessment_questions`. Practical source limits, signature, description and per-case weights use the existing JSON column.
- `assessment_attempts.assessment_id` is the permanent version reference. Revision copies receive new question IDs. Publication uses a serializable transaction and conditional updates. Starts take a short shared row lock to coordinate with retirement. A score and its history continue to use the original assessment.
- The audit enum adds ASSESSMENT_DRAFT_CREATED, ASSESSMENT_DRAFT_UPDATED, ASSESSMENT_PUBLISHED and ASSESSMENT_ARCHIVED. Events contain series, version and revision metadata, without keys, source or test fixtures.

## Migration `20261213190000_slice23_scoring_claim`

Additive: one nullable column, `assessment_attempts.scoring_started_at`. A practical submission sets it with a conditional update (`status = IN_PROGRESS` and the column is NULL or older than 120 s) before the sandbox runs, so only one request per attempt reaches the runner. A refused or failed run resets it to NULL. Existing rows keep NULL. The `SCORED ⇔ score, passed, submitted_at` CHECK is unaffected.

## Migration `20261213210000_slice31_projects`

Additive: six enums, seven tables and seven `AuditAction` values. No existing table or row changes. It was applied to `codearena_test` by the integration setup and to `codearena` after a verified backup (see [PROJECTS_TEST_REPORT.md](PROJECTS_TEST_REPORT.md#migration-and-data-safety)).

| Table | Purpose | Keys and references |
|---|---|---|
| `technologies` | Curated catalogue (62 seeded, create-only) | unique `code`; `is_active` retires an entry without deleting it |
| `projects` | A developer's project: content, `status` (DRAFT/PUBLISHED/ARCHIVED), `visibility`, `revision`, publish and archive dates | owner → `users` (CASCADE); indexes `(owner_id, status, updated_at)` for the dashboard and `(owner_id, visibility, status, published_at)` for the portfolio |
| `project_technologies` | Ordered tags | PK `(project_id, technology_id)`; technology RESTRICT |
| `project_skills` | Claimed skills (never a verification) | PK `(project_id, skill_id)`; skill RESTRICT |
| `project_submissions` | One request for verification, with the JSON `snapshot` of the project at `revision` | unique `(project_id, number)`; project and submitter RESTRICT |
| `project_reviews` | The mentor's decision, feedback and JSON `criteria` (six ratings) | unique `submission_id`; reviewer RESTRICT |
| `project_events` | Project history (BIGINT id) | project, actor and submission RESTRICT |

**Integrity enforced by PostgreSQL:**
- CHECK `projects_revision_positive`.
- CHECK `projects_lifecycle_dates`: PUBLISHED needs `published_at`, ARCHIVED needs `archived_at`.
- CHECK `project_submissions_number_positive` on the number and revision.
- CHECK `project_submissions_decided_consistent`: `decided_at` is NULL exactly while PENDING_REVIEW.
- CHECK `project_reviews_feedback_required`: at least 10 non-blank characters unless APPROVED.
- Partial unique index `project_submissions_one_pending`: at most one PENDING_REVIEW submission per project.
- Triggers `project_reviews_append_only` and `project_events_append_only` reuse `reject_history_mutation()` from Slice 2.
- Trigger `project_submissions_guard` (function `guard_project_submission()`) refuses:
  - DELETE;
  - any update once the submission is decided;
  - any change to `project_id`, `submitted_by_id`, `number`, `revision`, `snapshot` or `submitted_at`.

  The only allowed update is the status move out of PENDING_REVIEW, together with `decided_at`.

**Deletion:** every project has at least a CREATED event, and events RESTRICT the project. So a user who has created any project cannot be hard-deleted, and project history never disappears with an account; suspension is the way to remove access. The API has no delete endpoint for projects; archiving hides one.

## Migration `20261225120000_economy`

Additive; described with its rules in `ECONOMY.md`. New tables: `wallets` (one per user, balance checked to add up and never negative),
`coin_transactions` (append-only ledger, unique `idempotency_key`), `product_purchases` (append-only), `job_shifts` (one active per user).
New columns: `vehicle_models.price_coins`, `owned_vehicles.paid_with` (`XP` for earlier purchases) and `owned_vehicles.paint`.
New enums: `CoinTransactionType`, `JobShiftStatus`, `Currency`; `AuditAction` has three more values. Existing rows keep their data.

## Planned tables (later slices, not created yet)

The slice order is in [PHASE_3_ROADMAP.md](PHASE_3_ROADMAP.md); each slice documents its tables here when built. Expected areas: project quality scores and an append-only XP/REP ledger with idempotency keys (3.2); activity, achievements and notifications (3.3); companies, departments and memberships (3.4); vacancies and applications (3.5); contracts and milestones (3.6); CA Coin ledger, shop, purchases and inventory (3.7); offices (3.8).

## Migration `20261226200000_player_onboarding`

Additive only: one new table. Existing accounts get no row, which is what marks them as not new (`ONBOARDING.md`).

| Table | Purpose | Key constraints |
|---|---|---|
| `player_onboarding` | How far a new player is with the introduction | `user_id` primary key and FK (cascade); `status`, `direction` enums; CHECK: a direction is known from the choice on |
