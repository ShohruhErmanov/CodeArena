-- Backend (Node.js) practice: additive only. Existing lessons, challenges, submissions and progress are unchanged.

-- AlterEnum (the new value is not used in this migration, so it is safe inside its transaction)
ALTER TYPE "PracticeTrack" ADD VALUE 'BACKEND';

-- CreateEnum
CREATE TYPE "PracticeMaterialKind" AS ENUM ('OVERVIEW', 'TEACHER_GUIDE', 'STUDENT_CHECKLIST');

-- AlterTable: lesson material per locale (null for lessons without it)
ALTER TABLE "practice_lessons" ADD COLUMN     "content" JSONB;

-- AlterTable: uz/ru text of a challenge (null: English only)
ALTER TABLE "practice_challenges" ADD COLUMN     "translations" JSONB;

-- AlterTable: the answers of a quiz submission (null for code submissions)
ALTER TABLE "practice_submissions" ADD COLUMN     "answers" JSONB;

-- CreateTable
CREATE TABLE "practice_materials" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "track" "PracticeTrack" NOT NULL,
    "kind" "PracticeMaterialKind" NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "content" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "practice_materials_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "practice_materials_code_key" ON "practice_materials"("code");

-- CreateIndex
CREATE UNIQUE INDEX "practice_materials_track_kind_key" ON "practice_materials"("track", "kind");

-- ─── Integrity rules the Prisma schema cannot express ─────────────────────

ALTER TABLE "practice_lessons" ADD CONSTRAINT "practice_lessons_content_object" CHECK ("content" IS NULL OR jsonb_typeof("content") = 'object');
ALTER TABLE "practice_challenges" ADD CONSTRAINT "practice_challenges_translations_object" CHECK ("translations" IS NULL OR jsonb_typeof("translations") = 'object');
ALTER TABLE "practice_materials" ADD CONSTRAINT "practice_materials_content_object" CHECK (jsonb_typeof("content") = 'object');
-- Answers are a flat object of short strings, bounded like the code columns (20 000 characters).
ALTER TABLE "practice_submissions" ADD CONSTRAINT "practice_submissions_answers_size" CHECK (
  "answers" IS NULL OR (jsonb_typeof("answers") = 'object' AND char_length("answers"::text) <= 30000)
);
