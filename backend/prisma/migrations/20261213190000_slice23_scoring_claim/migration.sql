-- Slice 2.3: claim marker for practical-assessment scoring. Additive and nullable;
-- existing rows keep NULL, which means "not being scored".
ALTER TABLE "assessment_attempts" ADD COLUMN "scoring_started_at" TIMESTAMPTZ(3);
