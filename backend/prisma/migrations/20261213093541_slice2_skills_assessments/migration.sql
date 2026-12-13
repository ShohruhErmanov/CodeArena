-- CreateEnum
CREATE TYPE "SkillLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT');

-- CreateEnum
CREATE TYPE "AssessmentPurpose" AS ENUM ('SKILL_LEVEL', 'RANK_TECHNICAL');

-- CreateEnum
CREATE TYPE "AssessmentKind" AS ENUM ('MULTIPLE_CHOICE', 'PRACTICAL_CODE');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('IN_PROGRESS', 'SCORED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "ReviewDecision" AS ENUM ('APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "SkillEventType" AS ENUM ('ASSESSMENT_PASSED', 'ASSESSMENT_FAILED', 'VERIFICATION_REQUESTED', 'VERIFICATION_WITHDRAWN', 'VERIFICATION_REJECTED', 'LEVEL_VERIFIED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AuditAction" ADD VALUE 'SKILL_CATEGORY_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'SKILL_CATEGORY_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'SKILL_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'SKILL_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'ASSESSMENT_SUBMITTED';
ALTER TYPE "AuditAction" ADD VALUE 'SKILL_VERIFICATION_REQUESTED';
ALTER TYPE "AuditAction" ADD VALUE 'SKILL_VERIFICATION_WITHDRAWN';
ALTER TYPE "AuditAction" ADD VALUE 'SKILL_REVIEW_DECIDED';
ALTER TYPE "AuditAction" ADD VALUE 'SKILL_LEVEL_VERIFIED';

-- CreateTable
CREATE TABLE "skill_categories" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(48) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_by_id" UUID,

    CONSTRAINT "skill_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skills" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "category_id" INTEGER NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(1000) NOT NULL,
    "learning_objectives" JSONB NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_by_id" UUID,

    CONSTRAINT "skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill_prerequisites" (
    "skill_id" INTEGER NOT NULL,
    "required_skill_id" INTEGER NOT NULL,
    "required_level" "SkillLevel" NOT NULL,

    CONSTRAINT "skill_prerequisites_pkey" PRIMARY KEY ("skill_id","required_skill_id")
);

-- CreateTable
CREATE TABLE "skill_level_requirements" (
    "id" SERIAL NOT NULL,
    "skill_id" INTEGER NOT NULL,
    "level" "SkillLevel" NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "requires_assessment" BOOLEAN NOT NULL DEFAULT true,
    "requires_evidence" BOOLEAN NOT NULL DEFAULT false,
    "requires_mentor_review" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_by_id" UUID,

    CONSTRAINT "skill_level_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessments" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "purpose" "AssessmentPurpose" NOT NULL,
    "skill_id" INTEGER,
    "level" "SkillLevel",
    "target_rank_id" INTEGER,
    "kind" "AssessmentKind" NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "instructions" VARCHAR(4000) NOT NULL,
    "time_limit_seconds" INTEGER,
    "passing_score" INTEGER NOT NULL,
    "max_attempts_per_day" INTEGER NOT NULL DEFAULT 3,
    "practical" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_questions" (
    "id" SERIAL NOT NULL,
    "assessment_id" INTEGER NOT NULL,
    "prompt" VARCHAR(1000) NOT NULL,
    "options" JSONB NOT NULL,
    "correct_option_ids" JSONB NOT NULL,
    "multiple" BOOLEAN NOT NULL DEFAULT false,
    "points" INTEGER NOT NULL DEFAULT 1,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "assessment_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "assessment_id" INTEGER NOT NULL,
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3),
    "submitted_at" TIMESTAMPTZ(3),
    "score" INTEGER,
    "passed" BOOLEAN,
    "submission" JSONB,
    "result" JSONB,

    CONSTRAINT "assessment_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "developer_skills" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "skill_id" INTEGER NOT NULL,
    "level" "SkillLevel" NOT NULL,
    "verified_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "developer_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill_verification_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "skill_id" INTEGER NOT NULL,
    "level" "SkillLevel" NOT NULL,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "attempt_id" UUID,
    "evidence_url" VARCHAR(500),
    "evidence_notes" VARCHAR(2000),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decided_at" TIMESTAMPTZ(3),

    CONSTRAINT "skill_verification_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill_reviews" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "reviewer_id" UUID NOT NULL,
    "decision" "ReviewDecision" NOT NULL,
    "feedback" VARCHAR(2000) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skill_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill_progress_events" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "skill_id" INTEGER,
    "level" "SkillLevel",
    "event_type" "SkillEventType" NOT NULL,
    "attempt_id" UUID,
    "request_id" UUID,
    "actor_user_id" UUID,
    "note" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skill_progress_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "skill_categories_code_key" ON "skill_categories"("code");

-- CreateIndex
CREATE INDEX "skill_categories_updated_by_id_idx" ON "skill_categories"("updated_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "skills_code_key" ON "skills"("code");

-- CreateIndex
CREATE INDEX "skills_category_id_idx" ON "skills"("category_id");

-- CreateIndex
CREATE INDEX "skills_updated_by_id_idx" ON "skills"("updated_by_id");

-- CreateIndex
CREATE INDEX "skill_prerequisites_required_skill_id_idx" ON "skill_prerequisites"("required_skill_id");

-- CreateIndex
CREATE INDEX "skill_level_requirements_updated_by_id_idx" ON "skill_level_requirements"("updated_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "skill_level_requirements_skill_id_level_key" ON "skill_level_requirements"("skill_id", "level");

-- CreateIndex
CREATE UNIQUE INDEX "assessments_code_key" ON "assessments"("code");

-- CreateIndex
CREATE INDEX "assessments_skill_id_level_idx" ON "assessments"("skill_id", "level");

-- CreateIndex
CREATE INDEX "assessments_target_rank_id_idx" ON "assessments"("target_rank_id");

-- CreateIndex
CREATE INDEX "assessment_questions_assessment_id_sort_order_idx" ON "assessment_questions"("assessment_id", "sort_order");

-- CreateIndex
CREATE INDEX "assessment_attempts_user_id_assessment_id_started_at_idx" ON "assessment_attempts"("user_id", "assessment_id", "started_at");

-- CreateIndex
CREATE INDEX "assessment_attempts_assessment_id_idx" ON "assessment_attempts"("assessment_id");

-- CreateIndex
CREATE INDEX "developer_skills_skill_id_idx" ON "developer_skills"("skill_id");

-- CreateIndex
CREATE UNIQUE INDEX "developer_skills_user_id_skill_id_key" ON "developer_skills"("user_id", "skill_id");

-- CreateIndex
CREATE UNIQUE INDEX "skill_verification_requests_attempt_id_key" ON "skill_verification_requests"("attempt_id");

-- CreateIndex
CREATE INDEX "skill_verification_requests_status_created_at_idx" ON "skill_verification_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "skill_verification_requests_user_id_idx" ON "skill_verification_requests"("user_id");

-- CreateIndex
CREATE INDEX "skill_verification_requests_skill_id_idx" ON "skill_verification_requests"("skill_id");

-- CreateIndex
CREATE INDEX "skill_reviews_request_id_idx" ON "skill_reviews"("request_id");

-- CreateIndex
CREATE INDEX "skill_reviews_reviewer_id_created_at_idx" ON "skill_reviews"("reviewer_id", "created_at");

-- CreateIndex
CREATE INDEX "skill_progress_events_user_id_created_at_idx" ON "skill_progress_events"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "skill_progress_events_skill_id_idx" ON "skill_progress_events"("skill_id");

-- CreateIndex
CREATE INDEX "skill_progress_events_actor_user_id_idx" ON "skill_progress_events"("actor_user_id");

-- AddForeignKey
ALTER TABLE "skill_categories" ADD CONSTRAINT "skill_categories_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skills" ADD CONSTRAINT "skills_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "skill_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skills" ADD CONSTRAINT "skills_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_prerequisites" ADD CONSTRAINT "skill_prerequisites_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_prerequisites" ADD CONSTRAINT "skill_prerequisites_required_skill_id_fkey" FOREIGN KEY ("required_skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_level_requirements" ADD CONSTRAINT "skill_level_requirements_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_level_requirements" ADD CONSTRAINT "skill_level_requirements_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_target_rank_id_fkey" FOREIGN KEY ("target_rank_id") REFERENCES "developer_ranks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_questions" ADD CONSTRAINT "assessment_questions_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_assessment_id_fkey" FOREIGN KEY ("assessment_id") REFERENCES "assessments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_skills" ADD CONSTRAINT "developer_skills_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_skills" ADD CONSTRAINT "developer_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_verification_requests" ADD CONSTRAINT "skill_verification_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_verification_requests" ADD CONSTRAINT "skill_verification_requests_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_verification_requests" ADD CONSTRAINT "skill_verification_requests_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "assessment_attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_reviews" ADD CONSTRAINT "skill_reviews_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "skill_verification_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_reviews" ADD CONSTRAINT "skill_reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_progress_events" ADD CONSTRAINT "skill_progress_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_progress_events" ADD CONSTRAINT "skill_progress_events_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_progress_events" ADD CONSTRAINT "skill_progress_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─── Integrity rules Prisma's schema language cannot express ───────────────

-- An assessment targets exactly one thing: a skill level, or a rank.
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_target_consistent" CHECK (
  ("purpose" = 'SKILL_LEVEL' AND "skill_id" IS NOT NULL AND "level" IS NOT NULL AND "target_rank_id" IS NULL)
  OR ("purpose" = 'RANK_TECHNICAL' AND "target_rank_id" IS NOT NULL AND "skill_id" IS NULL AND "level" IS NULL)
);
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_passing_score_range" CHECK ("passing_score" BETWEEN 0 AND 100);
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_time_limit_positive" CHECK ("time_limit_seconds" IS NULL OR "time_limit_seconds" > 0);
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_max_attempts_positive" CHECK ("max_attempts_per_day" > 0);
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_practical_payload" CHECK (("kind" = 'PRACTICAL_CODE') = ("practical" IS NOT NULL));
ALTER TABLE "assessment_questions" ADD CONSTRAINT "assessment_questions_points_positive" CHECK ("points" > 0);

-- At most one active assessment per skill level and per target rank.
CREATE UNIQUE INDEX "assessments_one_active_per_skill_level" ON "assessments" ("skill_id", "level") WHERE "is_active" AND "purpose" = 'SKILL_LEVEL';
CREATE UNIQUE INDEX "assessments_one_active_per_rank" ON "assessments" ("target_rank_id") WHERE "is_active" AND "purpose" = 'RANK_TECHNICAL';

-- Scores are server-computed, 0–100, and exist exactly when an attempt is scored.
ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_score_range" CHECK ("score" IS NULL OR "score" BETWEEN 0 AND 100);
ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_scored_consistent" CHECK (
  ("status" = 'SCORED') = ("score" IS NOT NULL AND "passed" IS NOT NULL AND "submitted_at" IS NOT NULL)
);
-- One attempt in progress per developer and assessment (concurrent starts cannot create two).
CREATE UNIQUE INDEX "assessment_attempts_one_in_progress" ON "assessment_attempts" ("user_id", "assessment_id") WHERE "status" = 'IN_PROGRESS';

-- One open verification request per developer, skill and level.
CREATE UNIQUE INDEX "skill_verification_requests_one_pending" ON "skill_verification_requests" ("user_id", "skill_id", "level") WHERE "status" = 'PENDING_REVIEW';

-- A skill cannot be its own prerequisite.
ALTER TABLE "skill_prerequisites" ADD CONSTRAINT "skill_prerequisites_not_self" CHECK ("skill_id" <> "required_skill_id");

-- Mentor reviews and skill progress history are append-only.
CREATE FUNCTION "reject_history_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only (% rejected)', TG_TABLE_NAME, TG_OP USING ERRCODE = 'insufficient_privilege';
END;
$$;
CREATE TRIGGER "skill_reviews_append_only" BEFORE UPDATE OR DELETE ON "skill_reviews"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
CREATE TRIGGER "skill_progress_events_append_only" BEFORE UPDATE OR DELETE ON "skill_progress_events"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();

-- ─── Data migration: rank requirements use the 4-level skill scale ─────────
-- Slice 1 allowed VERIFIED_SKILLS.minLevel 1–5; skills now have 4 levels
-- (Beginner–Expert). A minimum of 5 would make a rank unreachable, so it maps to
-- Expert (4). Each changed row is audited (actor: system migration).
INSERT INTO "audit_logs" ("actor_user_id", "action", "entity_type", "entity_id", "metadata", "created_at")
SELECT NULL, 'RANK_REQUIREMENT_UPDATED', 'RankRequirement', r."code"::text || ':VERIFIED_SKILLS',
       jsonb_build_object(
         'before', jsonb_build_object('params', q."params"),
         'after', jsonb_build_object('params', jsonb_set(q."params", '{minLevel}', '4')),
         'reason', 'Migration 20261213093541: skill levels are 1-4 (Beginner-Expert); minLevel 5 mapped to Expert'
       ),
       now()
FROM "rank_requirements" q
JOIN "developer_ranks" r ON r."id" = q."rank_id"
WHERE q."kind" = 'VERIFIED_SKILLS' AND (q."params"->>'minLevel')::int > 4;

UPDATE "rank_requirements"
SET "params" = jsonb_set("params", '{minLevel}', '4'), "updated_at" = now()
WHERE "kind" = 'VERIFIED_SKILLS' AND ("params"->>'minLevel')::int > 4;

-- Reword descriptions written by the seed only (never ones an administrator edited).
UPDATE "rank_requirements"
SET "description" = ("params"->>'count') || ' verified skills at ' ||
      CASE "params"->>'minLevel' WHEN '1' THEN 'Beginner' WHEN '2' THEN 'Intermediate' WHEN '3' THEN 'Advanced' ELSE 'Expert' END ||
      ' level or higher',
    "updated_at" = now()
WHERE "kind" = 'VERIFIED_SKILLS' AND "updated_by_id" IS NULL;
