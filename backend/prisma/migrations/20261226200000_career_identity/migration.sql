-- Career simulator, phase 1: who the player is at work, the home, the tutorial and notifications. Additive only: accounts,
-- ranks, XP and coins are unchanged. Existing accounts get their identity and home from the server the first time these are
-- needed (CareerIdentityService.open), once each and without coins.

-- AlterEnum (the new values are not used in this migration, so it is safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'CAREER_IDENTITY_OPENED';
ALTER TYPE "AuditAction" ADD VALUE 'TUTORIAL_MISSION_COMPLETED';

-- CreateEnum
CREATE TYPE "EmploymentLevel" AS ENUM ('JUNIOR', 'JUNIOR_PLUS', 'MIDDLE', 'SENIOR', 'LEAD', 'ENGINEERING_MANAGER', 'TECHNICAL_DIRECTOR');
CREATE TYPE "EmploymentStatus" AS ENUM ('UNEMPLOYED', 'EMPLOYED');
CREATE TYPE "TutorialMissionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'SKIPPED');

-- CreateTable
CREATE TABLE "career_identities" (
    "user_id" UUID NOT NULL,
    "level" "EmploymentLevel" NOT NULL DEFAULT 'JUNIOR',
    "status" "EmploymentStatus" NOT NULL DEFAULT 'UNEMPLOYED',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "career_identities_pkey" PRIMARY KEY ("user_id")
);
CREATE TABLE "home_ownerships" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "home_code" VARCHAR(40) NOT NULL,
    "price_paid" INTEGER NOT NULL,
    "is_current" BOOLEAN NOT NULL,
    "acquired_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "home_ownerships_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "tutorial_progress" (
    "user_id" UUID NOT NULL,
    "mission" VARCHAR(40) NOT NULL,
    "status" "TutorialMissionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "step" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "completed_at" TIMESTAMPTZ(3),

    CONSTRAINT "tutorial_progress_pkey" PRIMARY KEY ("user_id", "mission")
);
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" VARCHAR(40) NOT NULL,
    "params" JSONB NOT NULL,
    "dedupe_key" VARCHAR(120) NOT NULL,
    "read_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "home_ownerships_user_id_home_code_key" ON "home_ownerships"("user_id", "home_code");
CREATE UNIQUE INDEX "notifications_user_id_dedupe_key_key" ON "notifications"("user_id", "dedupe_key");
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "career_identities" ADD CONSTRAINT "career_identities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "home_ownerships" ADD CONSTRAINT "home_ownerships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tutorial_progress" ADD CONSTRAINT "tutorial_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rules Prisma cannot express
ALTER TABLE "home_ownerships" ADD CONSTRAINT "home_ownerships_price_not_negative" CHECK ("price_paid" >= 0);
ALTER TABLE "tutorial_progress" ADD CONSTRAINT "tutorial_progress_step_not_negative" CHECK ("step" >= 0);
ALTER TABLE "tutorial_progress" ADD CONSTRAINT "tutorial_progress_completed_has_date" CHECK ("status" <> 'COMPLETED' OR "completed_at" IS NOT NULL);
-- One lives in one home at a time.
CREATE UNIQUE INDEX "home_ownerships_one_current" ON "home_ownerships"("user_id") WHERE "is_current";
