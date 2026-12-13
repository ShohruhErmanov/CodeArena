-- Phase 3, Slice 3.1: projects, submissions, mentor reviews and project history.
-- Additive only: new enums, new AuditAction values, new tables. Existing tables are untouched.

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ProjectVisibility" AS ENUM ('PRIVATE', 'PUBLIC');

-- CreateEnum
CREATE TYPE "ProjectCategory" AS ENUM ('WEB_APP', 'MOBILE_APP', 'BACKEND_API', 'LIBRARY', 'CLI_TOOL', 'GAME', 'DATA_AI', 'DEVOPS', 'OTHER');

-- CreateEnum
CREATE TYPE "ProjectSubmissionStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "ProjectReviewDecision" AS ENUM ('APPROVED', 'CHANGES_REQUESTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ProjectEventType" AS ENUM ('CREATED', 'UPDATED', 'PUBLISHED', 'RESTORED', 'ARCHIVED', 'SUBMITTED', 'WITHDRAWN', 'REVIEWED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_PUBLISHED';
ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_ARCHIVED';
ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_SUBMITTED';
ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_SUBMISSION_WITHDRAWN';
ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_REVIEW_DECIDED';

-- CreateTable
CREATE TABLE "technologies" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(48) NOT NULL,
    "name" VARCHAR(64) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "technologies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "short_description" VARCHAR(200) NOT NULL,
    "description" VARCHAR(5000) NOT NULL,
    "category" "ProjectCategory",
    "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "ProjectVisibility" NOT NULL DEFAULT 'PRIVATE',
    "repository_url" VARCHAR(500),
    "demo_url" VARCHAR(500),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "published_at" TIMESTAMPTZ(3),
    "archived_at" TIMESTAMPTZ(3),

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_technologies" (
    "project_id" UUID NOT NULL,
    "technology_id" INTEGER NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_technologies_pkey" PRIMARY KEY ("project_id","technology_id")
);

-- CreateTable
CREATE TABLE "project_skills" (
    "project_id" UUID NOT NULL,
    "skill_id" INTEGER NOT NULL,

    CONSTRAINT "project_skills_pkey" PRIMARY KEY ("project_id","skill_id")
);

-- CreateTable
CREATE TABLE "project_submissions" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "submitted_by_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "revision" INTEGER NOT NULL,
    "status" "ProjectSubmissionStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "snapshot" JSONB NOT NULL,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decided_at" TIMESTAMPTZ(3),

    CONSTRAINT "project_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_reviews" (
    "id" UUID NOT NULL,
    "submission_id" UUID NOT NULL,
    "reviewer_id" UUID NOT NULL,
    "decision" "ProjectReviewDecision" NOT NULL,
    "feedback" VARCHAR(4000) NOT NULL,
    "criteria" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_events" (
    "id" BIGSERIAL NOT NULL,
    "project_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "event_type" "ProjectEventType" NOT NULL,
    "submission_id" UUID,
    "note" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "technologies_code_key" ON "technologies"("code");

-- CreateIndex
CREATE INDEX "projects_owner_id_status_updated_at_idx" ON "projects"("owner_id", "status", "updated_at");

-- CreateIndex
CREATE INDEX "projects_owner_id_visibility_status_published_at_idx" ON "projects"("owner_id", "visibility", "status", "published_at");

-- CreateIndex
CREATE INDEX "project_technologies_technology_id_idx" ON "project_technologies"("technology_id");

-- CreateIndex
CREATE INDEX "project_skills_skill_id_idx" ON "project_skills"("skill_id");

-- CreateIndex
CREATE INDEX "project_submissions_status_submitted_at_idx" ON "project_submissions"("status", "submitted_at");

-- CreateIndex
CREATE INDEX "project_submissions_submitted_by_id_idx" ON "project_submissions"("submitted_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_submissions_project_id_number_key" ON "project_submissions"("project_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "project_reviews_submission_id_key" ON "project_reviews"("submission_id");

-- CreateIndex
CREATE INDEX "project_reviews_reviewer_id_created_at_idx" ON "project_reviews"("reviewer_id", "created_at");

-- CreateIndex
CREATE INDEX "project_events_project_id_created_at_idx" ON "project_events"("project_id", "created_at");

-- CreateIndex
CREATE INDEX "project_events_actor_user_id_idx" ON "project_events"("actor_user_id");

-- CreateIndex
CREATE INDEX "project_events_submission_id_idx" ON "project_events"("submission_id");

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_technologies" ADD CONSTRAINT "project_technologies_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_technologies" ADD CONSTRAINT "project_technologies_technology_id_fkey" FOREIGN KEY ("technology_id") REFERENCES "technologies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_skills" ADD CONSTRAINT "project_skills_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_skills" ADD CONSTRAINT "project_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_submissions" ADD CONSTRAINT "project_submissions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_submissions" ADD CONSTRAINT "project_submissions_submitted_by_id_fkey" FOREIGN KEY ("submitted_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_reviews" ADD CONSTRAINT "project_reviews_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "project_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_reviews" ADD CONSTRAINT "project_reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_events" ADD CONSTRAINT "project_events_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_events" ADD CONSTRAINT "project_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_events" ADD CONSTRAINT "project_events_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "project_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─── Integrity rules the Prisma schema cannot express ─────────────────────

ALTER TABLE "projects" ADD CONSTRAINT "projects_revision_positive" CHECK ("revision" >= 1);
ALTER TABLE "projects" ADD CONSTRAINT "projects_lifecycle_dates" CHECK (
  ("status" <> 'PUBLISHED' OR "published_at" IS NOT NULL) AND ("status" <> 'ARCHIVED' OR "archived_at" IS NOT NULL)
);
ALTER TABLE "project_submissions" ADD CONSTRAINT "project_submissions_number_positive" CHECK ("number" >= 1 AND "revision" >= 1);
ALTER TABLE "project_submissions" ADD CONSTRAINT "project_submissions_decided_consistent" CHECK (("status" = 'PENDING_REVIEW') = ("decided_at" IS NULL));
ALTER TABLE "project_reviews" ADD CONSTRAINT "project_reviews_feedback_required" CHECK ("decision" = 'APPROVED' OR char_length(btrim("feedback")) >= 10);

-- At most one submission per project waits for review.
CREATE UNIQUE INDEX "project_submissions_one_pending" ON "project_submissions" ("project_id") WHERE "status" = 'PENDING_REVIEW';

-- Mentor reviews and project history are append-only (function from the Slice 2 migration).
CREATE TRIGGER "project_reviews_append_only" BEFORE UPDATE OR DELETE ON "project_reviews"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
CREATE TRIGGER "project_events_append_only" BEFORE UPDATE OR DELETE ON "project_events"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();

-- A submission's snapshot never changes, a decided submission is final, and none is ever deleted.
-- Only a pending submission may change, and only its status and decided_at.
CREATE FUNCTION "guard_project_submission"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'project_submissions rows cannot be deleted' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD."status" <> 'PENDING_REVIEW' THEN
    RAISE EXCEPTION 'a decided project submission is final' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW."project_id" IS DISTINCT FROM OLD."project_id"
     OR NEW."submitted_by_id" IS DISTINCT FROM OLD."submitted_by_id"
     OR NEW."number" IS DISTINCT FROM OLD."number"
     OR NEW."revision" IS DISTINCT FROM OLD."revision"
     OR NEW."snapshot" IS DISTINCT FROM OLD."snapshot"
     OR NEW."submitted_at" IS DISTINCT FROM OLD."submitted_at" THEN
    RAISE EXCEPTION 'a project submission snapshot is immutable' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "project_submissions_guard" BEFORE UPDATE OR DELETE ON "project_submissions"
FOR EACH ROW EXECUTE FUNCTION "guard_project_submission"();
