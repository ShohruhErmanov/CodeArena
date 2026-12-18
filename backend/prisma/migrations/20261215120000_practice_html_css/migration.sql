-- Phase 3: HTML/CSS practice challenges and the append-only XP ledger.
-- Additive only: new enums, tables, constraints and triggers; one new audit action.

-- CreateEnum
CREATE TYPE "XpSource" AS ENUM ('PRACTICE_CHALLENGE');

-- CreateEnum
CREATE TYPE "PracticeTrack" AS ENUM ('HTML', 'CSS', 'GIT');

-- CreateEnum
CREATE TYPE "PracticeLessonStatus" AS ENUM ('ACTIVE', 'PLACEHOLDER', 'UNSUPPORTED');

-- CreateEnum
CREATE TYPE "ChallengeDifficulty" AS ENUM ('BEGINNER', 'EASY', 'INTERMEDIATE', 'ADVANCED');

-- AlterEnum
ALTER TYPE "AuditAction" ADD VALUE 'PRACTICE_CHALLENGE_COMPLETED';

-- CreateTable
CREATE TABLE "xp_ledger" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "source" "XpSource" NOT NULL,
    "source_id" VARCHAR(64) NOT NULL,
    "idempotency_key" VARCHAR(160) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "xp_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "practice_lessons" (
    "id" SERIAL NOT NULL,
    "number" INTEGER NOT NULL,
    "track" "PracticeTrack",
    "title" VARCHAR(120),
    "summary" VARCHAR(500) NOT NULL,
    "status" "PracticeLessonStatus" NOT NULL,
    "note" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "practice_lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "practice_challenges" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "lesson_id" INTEGER NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "difficulty" "ChallengeDifficulty" NOT NULL,
    "learning_objective" VARCHAR(500) NOT NULL,
    "instructions" VARCHAR(6000) NOT NULL,
    "starter_html" TEXT NOT NULL,
    "starter_css" TEXT NOT NULL,
    "checks" JSONB NOT NULL,
    "xp_reward" INTEGER NOT NULL,
    "estimated_minutes" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "practice_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "practice_challenge_prerequisites" (
    "challenge_id" INTEGER NOT NULL,
    "required_challenge_id" INTEGER NOT NULL,

    CONSTRAINT "practice_challenge_prerequisites_pkey" PRIMARY KEY ("challenge_id","required_challenge_id")
);

-- CreateTable
CREATE TABLE "practice_submissions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "challenge_id" INTEGER NOT NULL,
    "html" TEXT NOT NULL,
    "css" TEXT NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "passed_count" INTEGER NOT NULL,
    "total_count" INTEGER NOT NULL,
    "results" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "practice_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "practice_completions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "challenge_id" INTEGER NOT NULL,
    "submission_id" UUID NOT NULL,
    "xp_awarded" INTEGER NOT NULL,
    "completed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "practice_completions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "xp_ledger_idempotency_key_key" ON "xp_ledger"("idempotency_key");

-- CreateIndex
CREATE INDEX "xp_ledger_user_id_created_at_idx" ON "xp_ledger"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "xp_ledger_user_id_source_source_id_key" ON "xp_ledger"("user_id", "source", "source_id");

-- CreateIndex
CREATE UNIQUE INDEX "practice_lessons_number_key" ON "practice_lessons"("number");

-- CreateIndex
CREATE UNIQUE INDEX "practice_challenges_code_key" ON "practice_challenges"("code");

-- CreateIndex
CREATE INDEX "practice_challenges_lesson_id_sort_order_idx" ON "practice_challenges"("lesson_id", "sort_order");

-- CreateIndex
CREATE INDEX "practice_challenge_prerequisites_required_challenge_id_idx" ON "practice_challenge_prerequisites"("required_challenge_id");

-- CreateIndex
CREATE INDEX "practice_submissions_user_id_challenge_id_created_at_idx" ON "practice_submissions"("user_id", "challenge_id", "created_at");

-- CreateIndex
CREATE INDEX "practice_submissions_challenge_id_idx" ON "practice_submissions"("challenge_id");

-- CreateIndex
CREATE UNIQUE INDEX "practice_completions_submission_id_key" ON "practice_completions"("submission_id");

-- CreateIndex
CREATE INDEX "practice_completions_challenge_id_idx" ON "practice_completions"("challenge_id");

-- CreateIndex
CREATE UNIQUE INDEX "practice_completions_user_id_challenge_id_key" ON "practice_completions"("user_id", "challenge_id");

-- AddForeignKey
ALTER TABLE "xp_ledger" ADD CONSTRAINT "xp_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_challenges" ADD CONSTRAINT "practice_challenges_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "practice_lessons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_challenge_prerequisites" ADD CONSTRAINT "practice_challenge_prerequisites_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "practice_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_challenge_prerequisites" ADD CONSTRAINT "practice_challenge_prerequisites_required_challenge_id_fkey" FOREIGN KEY ("required_challenge_id") REFERENCES "practice_challenges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_submissions" ADD CONSTRAINT "practice_submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_submissions" ADD CONSTRAINT "practice_submissions_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "practice_challenges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_completions" ADD CONSTRAINT "practice_completions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_completions" ADD CONSTRAINT "practice_completions_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "practice_challenges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_completions" ADD CONSTRAINT "practice_completions_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "practice_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ─── Integrity rules the Prisma schema cannot express ─────────────────────

ALTER TABLE "xp_ledger" ADD CONSTRAINT "xp_ledger_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "practice_challenges" ADD CONSTRAINT "practice_challenges_reward_positive" CHECK ("xp_reward" > 0 AND "estimated_minutes" > 0);
ALTER TABLE "practice_challenge_prerequisites" ADD CONSTRAINT "practice_challenge_prerequisites_not_self" CHECK ("challenge_id" <> "required_challenge_id");
ALTER TABLE "practice_submissions" ADD CONSTRAINT "practice_submissions_size" CHECK (char_length("html") <= 20000 AND char_length("css") <= 20000);
ALTER TABLE "practice_submissions" ADD CONSTRAINT "practice_submissions_counts" CHECK (
  "total_count" >= 1 AND "passed_count" >= 0 AND "passed_count" <= "total_count" AND "passed" = ("passed_count" = "total_count")
);
ALTER TABLE "practice_completions" ADD CONSTRAINT "practice_completions_xp_non_negative" CHECK ("xp_awarded" >= 0);

-- Submissions, completions and XP grants are history: append-only (function from the Slice 2 migration).
CREATE TRIGGER "xp_ledger_append_only" BEFORE UPDATE OR DELETE ON "xp_ledger"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
CREATE TRIGGER "practice_submissions_append_only" BEFORE UPDATE OR DELETE ON "practice_submissions"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
CREATE TRIGGER "practice_completions_append_only" BEFORE UPDATE OR DELETE ON "practice_completions"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();

-- A completion must point at a passing submission of the same user and challenge.
CREATE FUNCTION "guard_practice_completion"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "practice_submissions" s
    WHERE s."id" = NEW."submission_id" AND s."user_id" = NEW."user_id" AND s."challenge_id" = NEW."challenge_id" AND s."passed"
  ) THEN
    RAISE EXCEPTION 'a practice completion needs a passing submission of the same user and challenge' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "practice_completions_guard" BEFORE INSERT ON "practice_completions"
FOR EACH ROW EXECUTE FUNCTION "guard_practice_completion"();
