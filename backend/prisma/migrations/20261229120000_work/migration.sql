-- Career simulator, phase 5: sprints, tickets and simulated pull requests. Additive only: no existing table changes and no row
-- is written.

-- CreateEnum
CREATE TYPE "SprintState" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "TicketState" AS ENUM ('ASSIGNED', 'IN_PROGRESS', 'CHANGES_REQUESTED', 'QA_FAILED', 'APPROVED', 'COMPLETED', 'BACKLOG', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TicketReviewKind" AS ENUM ('CODE', 'QA');

-- AlterEnum
-- (the new values are not used in this migration, so it is safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'SPRINT_PLANNED';
ALTER TYPE "AuditAction" ADD VALUE 'SPRINT_CLOSED';
ALTER TYPE "AuditAction" ADD VALUE 'TICKET_COMPLETED';
ALTER TYPE "AuditAction" ADD VALUE 'PROBATION_PASSED';

-- CreateTable
CREATE TABLE "sprints" (
    "id" UUID NOT NULL,
    "contract_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "state" "SprintState" NOT NULL DEFAULT 'OPEN',
    "planned" JSONB NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),

    CONSTRAINT "sprints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_assignments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "ticket_code" VARCHAR(60) NOT NULL,
    "sprint_id" UUID NOT NULL,
    "state" "TicketState" NOT NULL DEFAULT 'ASSIGNED',
    "hints" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ticket_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_submissions" (
    "id" UUID NOT NULL,
    "assignment_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "files" JSONB NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ticket_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_reviews" (
    "submission_id" UUID NOT NULL,
    "kind" "TicketReviewKind" NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "remarks" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ticket_reviews_pkey" PRIMARY KEY ("submission_id","kind")
);

-- CreateIndex
CREATE UNIQUE INDEX "sprints_contract_id_number_key" ON "sprints"("contract_id", "number");

-- CreateIndex
CREATE INDEX "ticket_assignments_sprint_id_idx" ON "ticket_assignments"("sprint_id");

-- CreateIndex
CREATE UNIQUE INDEX "ticket_assignments_user_id_ticket_code_key" ON "ticket_assignments"("user_id", "ticket_code");

-- CreateIndex
CREATE UNIQUE INDEX "ticket_submissions_assignment_id_number_key" ON "ticket_submissions"("assignment_id", "number");

-- AddForeignKey
ALTER TABLE "sprints" ADD CONSTRAINT "sprints_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "employment_contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_assignments" ADD CONSTRAINT "ticket_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_assignments" ADD CONSTRAINT "ticket_assignments_sprint_id_fkey" FOREIGN KEY ("sprint_id") REFERENCES "sprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_submissions" ADD CONSTRAINT "ticket_submissions_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "ticket_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_reviews" ADD CONSTRAINT "ticket_reviews_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "ticket_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- One open sprint for each contract, whatever arrives together.
CREATE UNIQUE INDEX "sprints_one_open" ON "sprints"("contract_id") WHERE "state" = 'OPEN';

ALTER TABLE "sprints" ADD CONSTRAINT "sprints_number_check" CHECK ("number" >= 1);
ALTER TABLE "sprints" ADD CONSTRAINT "sprints_closed_check" CHECK (("state" = 'CLOSED') = ("closed_at" IS NOT NULL));
ALTER TABLE "ticket_assignments" ADD CONSTRAINT "ticket_assignments_completed_check" CHECK (("state" = 'COMPLETED') = ("completed_at" IS NOT NULL));
ALTER TABLE "ticket_assignments" ADD CONSTRAINT "ticket_assignments_hints_check" CHECK ("hints" >= 0);
ALTER TABLE "ticket_submissions" ADD CONSTRAINT "ticket_submissions_number_check" CHECK ("number" >= 1 AND "duration_ms" >= 0);

-- What was handed in and what was answered stays as it was (function from the Slice 2 migration).
CREATE TRIGGER "ticket_submissions_append_only" BEFORE UPDATE OR DELETE ON "ticket_submissions"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
CREATE TRIGGER "ticket_reviews_append_only" BEFORE UPDATE OR DELETE ON "ticket_reviews"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
