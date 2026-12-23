-- Express.js practice: additive only. Existing lessons, challenges, submissions and progress are unchanged.

-- AlterEnum (the new value is not used in this migration, so it is safe inside its transaction)
ALTER TYPE "PracticeTrack" ADD VALUE 'EXPRESS';

-- CreateTable: checklist items a student ticked (no XP, no effect on unlocking)
CREATE TABLE "practice_checklist_marks" (
    "user_id" UUID NOT NULL,
    "item_code" VARCHAR(80) NOT NULL,
    "marked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "practice_checklist_marks_pkey" PRIMARY KEY ("user_id","item_code")
);

-- AddForeignKey
ALTER TABLE "practice_checklist_marks" ADD CONSTRAINT "practice_checklist_marks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
