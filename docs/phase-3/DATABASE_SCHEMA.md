# Database Schema (Slices 1–2)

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
| `assessment_questions` | Multiple-choice questions | `correct_option_ids` never leaves the server; CHECK points > 0 |
| `assessment_attempts` | One attempt (UUID) | CHECK score 0–100; CHECK SCORED ⇔ score, passed and submitted_at set; **partial unique: one IN_PROGRESS per user and assessment** |
| `developer_skills` | A developer's verified level per skill | `(user_id, skill_id)` unique; written only by `SkillProgressService.grantLevel` |
| `skill_verification_requests` | Requests for mentor review | `attempt_id` unique (an attempt is used once); **partial unique: one PENDING_REVIEW per user, skill and level** |
| `skill_reviews` | Mentor decisions with feedback | **append-only trigger** |
| `skill_progress_events` | Complete progression history | BIGINT identity; **append-only trigger** |

The enum `audit_action` gains nine values (see SKILLS_ASSESSMENTS.md).

## Planned tables (later slices, not created yet)

Company, CompanyPosition, CompanyMember, JobApplication, EmploymentContract (3) · Project, ProjectRequirement, ProjectApplication, ProjectSubmission, ProjectReview (4) · Wallet, WalletTransaction, RewardPolicy, SalaryPayment, ReputationTransaction (5) · ShopItem, ShopPurchase, UserInventory, UserEquipment (6) · DeveloperOffice, OfficeItem (7).
