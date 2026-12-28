-- Career simulator, phase 3: the CV and applications for a job. Additive only: no existing table changes and no row is written.
-- Questions, tasks and their keys are content of the server (src/modules/recruitment/content), not of the database.

-- CreateEnum
CREATE TYPE "ApplicationState" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ASSESSMENT_REQUIRED', 'ASSESSMENT_IN_PROGRESS', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'OFFER_PENDING', 'OFFER_ACCEPTED', 'OFFER_DECLINED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "StageState" AS ENUM ('WAITING', 'IN_PROGRESS', 'COMPLETED');

-- AlterEnum
-- (the new values are not used in this migration, so it is safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'APPLICATION_SUBMITTED';
ALTER TYPE "AuditAction" ADD VALUE 'APPLICATION_STAGE_COMPLETED';
ALTER TYPE "AuditAction" ADD VALUE 'APPLICATION_DECIDED';
ALTER TYPE "AuditAction" ADD VALUE 'APPLICATION_WITHDRAWN';

-- CreateTable
CREATE TABLE "resumes" (
    "user_id" UUID NOT NULL,
    "content" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "resumes_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "job_applications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vacancy_code" VARCHAR(60) NOT NULL,
    "state" "ApplicationState" NOT NULL DEFAULT 'DRAFT',
    "attempt" INTEGER NOT NULL,
    "letter" VARCHAR(1500) NOT NULL DEFAULT '',
    "resume" JSONB,
    "outcome" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_at" TIMESTAMPTZ(3),
    "decided_at" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_stages" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" "HiringStage" NOT NULL,
    "state" "StageState" NOT NULL DEFAULT 'WAITING',
    "score" INTEGER,
    "evidence" JSONB,
    "rule_version" INTEGER NOT NULL,
    "started_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),

    CONSTRAINT "application_stages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_applications_user_id_vacancy_code_attempt_key" ON "job_applications"("user_id", "vacancy_code", "attempt");

-- CreateIndex
CREATE UNIQUE INDEX "application_stages_application_id_position_key" ON "application_stages"("application_id", "position");

-- AddForeignKey
ALTER TABLE "resumes" ADD CONSTRAINT "resumes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_vacancy_code_fkey" FOREIGN KEY ("vacancy_code") REFERENCES "vacancies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_stages" ADD CONSTRAINT "application_stages_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- One open application per user and vacancy; ended ones stay as history.
CREATE UNIQUE INDEX "job_applications_one_open" ON "job_applications"("user_id", "vacancy_code") WHERE "state" NOT IN ('OFFER_ACCEPTED', 'OFFER_DECLINED', 'REJECTED', 'WITHDRAWN');

ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_attempt_check" CHECK ("attempt" >= 1);
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_sent_check" CHECK ("state" IN ('DRAFT', 'WITHDRAWN') OR ("submitted_at" IS NOT NULL AND "resume" IS NOT NULL));
ALTER TABLE "application_stages" ADD CONSTRAINT "application_stages_score_check" CHECK ("score" BETWEEN 0 AND 100);
ALTER TABLE "application_stages" ADD CONSTRAINT "application_stages_completed_check" CHECK (("state" = 'COMPLETED') = ("score" IS NOT NULL AND "completed_at" IS NOT NULL));
