-- React practice: additive only. Existing lessons, challenges, submissions and progress are unchanged.

-- AlterEnum (the new value is not used in this migration, so it is safe inside its transaction)
ALTER TYPE "PracticeTrack" ADD VALUE 'REACT';

-- AlterTable: the presentation a lesson was written from. Internal reference, not sent to clients.
ALTER TABLE "practice_lessons" ADD COLUMN     "material_url" VARCHAR(300);

-- ─── Integrity rules the Prisma schema cannot express ─────────────────────

ALTER TABLE "practice_lessons" ADD CONSTRAINT "practice_lessons_material_url_https" CHECK ("material_url" IS NULL OR "material_url" LIKE 'https://%');
