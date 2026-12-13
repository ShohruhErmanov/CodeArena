CREATE TYPE "AssessmentStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
ALTER TYPE "AuditAction" ADD VALUE 'ASSESSMENT_DRAFT_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'ASSESSMENT_DRAFT_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'ASSESSMENT_PUBLISHED';
ALTER TYPE "AuditAction" ADD VALUE 'ASSESSMENT_ARCHIVED';

ALTER TABLE assessments
  ADD COLUMN series VARCHAR(80),
  ADD COLUMN version INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN revision INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN status "AssessmentStatus" NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN author_id UUID REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD COLUMN publisher_id UUID REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD COLUMN published_at TIMESTAMPTZ(3),
  ADD COLUMN archived_at TIMESTAMPTZ(3),
  ALTER COLUMN is_active SET DEFAULT false;

-- Adopt existing rows in place. Their question IDs and all attempt FKs stay unchanged.
UPDATE assessments SET series = code, published_at = created_at,
  status = CASE WHEN is_active THEN 'PUBLISHED' ELSE 'ARCHIVED' END::"AssessmentStatus",
  archived_at = CASE WHEN NOT is_active THEN updated_at END;

ALTER TABLE assessments
  ALTER COLUMN series SET NOT NULL,
  ADD CONSTRAINT assessment_revision_positive CHECK (version > 0 AND revision > 0),
  ADD CONSTRAINT assessment_visibility CHECK (
    is_active = (status = 'PUBLISHED') AND
    (published_at IS NULL) = (status = 'DRAFT') AND
    (archived_at IS NOT NULL) = (status = 'ARCHIVED')
  );
CREATE UNIQUE INDEX assessments_series_version_key ON assessments(series, version);
CREATE INDEX assessments_status_updated_at_idx ON assessments(status, updated_at);
CREATE INDEX assessments_author_id_idx ON assessments(author_id);
CREATE INDEX assessments_publisher_id_idx ON assessments(publisher_id);
ALTER TABLE assessment_questions ADD COLUMN explanation VARCHAR(2000), ADD COLUMN difficulty "SkillLevel";

-- Published rows can only be retired. Editing starts a separate draft.
CREATE FUNCTION protect_assessment_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR OLD.status = 'ARCHIVED' THEN
    RAISE EXCEPTION 'Assessment versions are retained';
  END IF;
  IF NEW.series <> OLD.series OR NEW.version <> OLD.version OR NEW.code <> OLD.code
    OR (OLD.status = 'DRAFT' AND NEW.status = 'ARCHIVED')
    OR (OLD.status = 'PUBLISHED' AND (NEW.status <> 'ARCHIVED' OR
      (to_jsonb(NEW) - ARRAY['status','is_active','archived_at','updated_at','revision'])
      IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['status','is_active','archived_at','updated_at','revision']))) THEN
    RAISE EXCEPTION 'Invalid assessment transition or immutable version';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_assessment BEFORE UPDATE OR DELETE ON assessments
  FOR EACH ROW EXECUTE FUNCTION protect_assessment_version();

CREATE FUNCTION protect_assessment_question() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.assessment_id <> OLD.assessment_id THEN
    RAISE EXCEPTION 'Cannot move questions across versions';
  END IF;
  IF (SELECT status FROM assessments WHERE id = COALESCE(NEW.assessment_id, OLD.assessment_id) FOR UPDATE) <> 'DRAFT' THEN
    RAISE EXCEPTION 'Only draft questions can change';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_questions BEFORE INSERT OR UPDATE OR DELETE ON assessment_questions
  FOR EACH ROW EXECUTE FUNCTION protect_assessment_question();
