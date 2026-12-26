-- The introduction for new players. Additive only: one new table, nothing existing changes.
-- Accounts that exist already get no row: they are not new players.

-- CreateEnum
CREATE TYPE "OnboardingStatus" AS ENUM ('NOT_STARTED', 'INTRO_SHOWN', 'DETAILS_VIEWED', 'DESTINATION_SELECTED', 'NAVIGATION_ACTIVE', 'COMPLETED', 'SKIPPED');
CREATE TYPE "OnboardingDirection" AS ENUM ('FRONTEND', 'BACKEND');

-- CreateTable
CREATE TABLE "player_onboarding" (
    "user_id" UUID NOT NULL,
    "status" "OnboardingStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "direction" "OnboardingDirection",
    "intro_shown_at" TIMESTAMPTZ(3),
    "details_viewed_at" TIMESTAMPTZ(3),
    "accepted_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "player_onboarding_pkey" PRIMARY KEY ("user_id"),
    -- On the way or there: then it is known where to.
    CONSTRAINT "player_onboarding_direction_known" CHECK ("status" NOT IN ('DESTINATION_SELECTED', 'NAVIGATION_ACTIVE', 'COMPLETED') OR "direction" IS NOT NULL)
);

-- AddForeignKey
ALTER TABLE "player_onboarding" ADD CONSTRAINT "player_onboarding_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
