-- Career simulator, phase 8: reviews, promotions and talks after sprints, and the ledger of REP. Additive only: no existing row changes.

-- CreateEnum
CREATE TYPE "RepSource" AS ENUM ('WORK_TICKET', 'PROJECT');

-- CreateEnum
CREATE TYPE "EmploymentEventType" AS ENUM ('REVIEWED', 'TAKEN_ON', 'PROMOTED', 'RAISED', 'TRANSFERRED', 'RETROSPECTIVE');

-- AlterEnum (the new values are not used in this migration, so they are safe inside its transaction)

ALTER TYPE "AuditAction" ADD VALUE 'EMPLOYMENT_REVIEWED';
ALTER TYPE "AuditAction" ADD VALUE 'EMPLOYMENT_PROMOTED';
ALTER TYPE "AuditAction" ADD VALUE 'EMPLOYMENT_RAISED';

-- AlterEnum (the new values are not used in this migration, so they are safe inside its transaction)
ALTER TYPE "ContractEnd" ADD VALUE 'TRANSFERRED';

-- AlterEnum (the new values are not used in this migration, so they are safe inside its transaction)
ALTER TYPE "XpSource" ADD VALUE 'WORK_TICKET';

-- CreateTable
CREATE TABLE "rep_ledger" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "source" "RepSource" NOT NULL,
    "source_id" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rep_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employment_events" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "contract_id" UUID NOT NULL,
    "type" "EmploymentEventType" NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "evidence" JSONB NOT NULL,
    "sprint_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "employment_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "rep_ledger_user_id_created_at_idx" ON "rep_ledger"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "rep_ledger_user_id_source_source_id_key" ON "rep_ledger"("user_id", "source", "source_id");

-- CreateIndex
CREATE UNIQUE INDEX "employment_events_sprint_id_key" ON "employment_events"("sprint_id");

-- CreateIndex
CREATE INDEX "employment_events_contract_id_created_at_idx" ON "employment_events"("contract_id", "created_at");

-- CreateIndex
CREATE INDEX "employment_events_user_id_created_at_idx" ON "employment_events"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "rep_ledger" ADD CONSTRAINT "rep_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employment_events" ADD CONSTRAINT "employment_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employment_events" ADD CONSTRAINT "employment_events_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "employment_contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employment_events" ADD CONSTRAINT "employment_events_sprint_id_fkey" FOREIGN KEY ("sprint_id") REFERENCES "sprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "rep_ledger" ADD CONSTRAINT "rep_ledger_amount_positive" CHECK ("amount" > 0);
-- A talk belongs to a sprint, a review does not.
ALTER TABLE "employment_events" ADD CONSTRAINT "employment_events_sprint_check" CHECK (("type" = 'RETROSPECTIVE') = ("sprint_id" IS NOT NULL));
-- Whoever is promoted, raised, taken on or moves has terms before and after; nothing else has.
ALTER TABLE "employment_events" ADD CONSTRAINT "employment_events_terms_check" CHECK (
  ("type" IN ('TAKEN_ON', 'PROMOTED', 'RAISED', 'TRANSFERRED')) = ("before" IS NOT NULL AND "after" IS NOT NULL)
  AND ("before" IS NULL) = ("after" IS NULL)
);

CREATE TRIGGER "rep_ledger_append_only" BEFORE UPDATE OR DELETE ON "rep_ledger"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
CREATE TRIGGER "employment_events_append_only" BEFORE UPDATE OR DELETE ON "employment_events"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
