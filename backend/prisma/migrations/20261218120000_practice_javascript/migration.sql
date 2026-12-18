-- JavaScript practice: additive only. Existing lessons, challenges and submissions are unchanged.

-- AlterEnum (the new value is not used in this migration, so it is safe inside its transaction)
ALTER TYPE "PracticeTrack" ADD VALUE 'JAVASCRIPT';

-- AlterTable
ALTER TABLE "practice_challenges" ADD COLUMN     "starter_js" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "practice_submissions" ADD COLUMN     "js" TEXT NOT NULL DEFAULT '';

-- ─── Integrity rules the Prisma schema cannot express ─────────────────────

ALTER TABLE "practice_submissions" ADD CONSTRAINT "practice_submissions_js_size" CHECK (char_length("js") <= 20000);
