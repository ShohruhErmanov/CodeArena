-- Career simulator, phase 4: offers, employment contracts and the first working day. Additive only: no existing table changes and
-- no row is written.

-- CreateEnum
CREATE TYPE "OfferState" AS ENUM ('OPEN', 'ACCEPTED', 'DECLINED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ContractState" AS ENUM ('PROBATION', 'ACTIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "ContractEnd" AS ENUM ('RESIGNED');

-- AlterEnum
-- (the new values are not used in this migration, so it is safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'OFFER_NEGOTIATED';
ALTER TYPE "AuditAction" ADD VALUE 'OFFER_DECLINED';
ALTER TYPE "AuditAction" ADD VALUE 'OFFER_EXPIRED';
ALTER TYPE "AuditAction" ADD VALUE 'EMPLOYMENT_STARTED';
ALTER TYPE "AuditAction" ADD VALUE 'EMPLOYMENT_ENDED';
ALTER TYPE "AuditAction" ADD VALUE 'ONBOARDING_COMPLETED';

-- CreateTable
CREATE TABLE "job_offers" (
    "application_id" UUID NOT NULL,
    "vacancy_code" VARCHAR(60) NOT NULL,
    "state" "OfferState" NOT NULL DEFAULT 'OPEN',
    "terms" JSONB NOT NULL,
    "pay" INTEGER NOT NULL,
    "ticket_bonus" INTEGER NOT NULL,
    "negotiation" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "decided_at" TIMESTAMPTZ(3),

    CONSTRAINT "job_offers_pkey" PRIMARY KEY ("application_id")
);

-- CreateTable
CREATE TABLE "employment_contracts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "company_code" VARCHAR(40) NOT NULL,
    "application_id" UUID NOT NULL,
    "kind" "VacancyKind" NOT NULL,
    "level" "EmploymentLevel" NOT NULL,
    "pay" INTEGER NOT NULL,
    "ticket_bonus" INTEGER NOT NULL,
    "probation_sprints" INTEGER NOT NULL,
    "mentor_code" VARCHAR(40) NOT NULL,
    "state" "ContractState" NOT NULL DEFAULT 'PROBATION',
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "onboarded_at" TIMESTAMPTZ(3),
    "ended_at" TIMESTAMPTZ(3),
    "end_reason" "ContractEnd",

    CONSTRAINT "employment_contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_progress" (
    "contract_id" UUID NOT NULL,
    "step" VARCHAR(40) NOT NULL,
    "completed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "onboarding_progress_pkey" PRIMARY KEY ("contract_id","step")
);

-- CreateIndex
CREATE UNIQUE INDEX "employment_contracts_application_id_key" ON "employment_contracts"("application_id");

-- CreateIndex
CREATE INDEX "employment_contracts_user_id_started_at_idx" ON "employment_contracts"("user_id", "started_at");

-- AddForeignKey
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_vacancy_code_fkey" FOREIGN KEY ("vacancy_code") REFERENCES "vacancies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employment_contracts" ADD CONSTRAINT "employment_contracts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employment_contracts" ADD CONSTRAINT "employment_contracts_company_code_fkey" FOREIGN KEY ("company_code") REFERENCES "companies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employment_contracts" ADD CONSTRAINT "employment_contracts_company_code_mentor_code_fkey" FOREIGN KEY ("company_code", "mentor_code") REFERENCES "company_people"("company_code", "code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employment_contracts" ADD CONSTRAINT "employment_contracts_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_offers"("application_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_progress" ADD CONSTRAINT "onboarding_progress_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "employment_contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- One job at a time, whatever arrives together. Ended contracts stay as history.
CREATE UNIQUE INDEX "employment_contracts_one_running" ON "employment_contracts"("user_id") WHERE "state" <> 'ENDED';

ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_pay_check" CHECK ("pay" > 0 AND "ticket_bonus" >= 0);
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_decided_check" CHECK (("state" = 'OPEN') = ("decided_at" IS NULL));
ALTER TABLE "employment_contracts" ADD CONSTRAINT "employment_contracts_pay_check" CHECK ("pay" > 0 AND "ticket_bonus" >= 0 AND "probation_sprints" >= 0);
ALTER TABLE "employment_contracts" ADD CONSTRAINT "employment_contracts_ended_check" CHECK (("state" = 'ENDED') = ("ended_at" IS NOT NULL AND "end_reason" IS NOT NULL));
