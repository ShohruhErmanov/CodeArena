-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('STUDENT', 'MENTOR', 'COMPANY_OWNER', 'ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "RankCode" AS ENUM ('INTERN', 'JUNIOR', 'MIDDLE', 'SENIOR', 'TECH_LEAD', 'PRINCIPAL', 'DISTINGUISHED');

-- CreateEnum
CREATE TYPE "RankRequirementKind" AS ENUM ('MIN_XP', 'MIN_REP', 'VERIFIED_SKILLS', 'VERIFIED_PROJECTS', 'MIN_AVERAGE_CODE_QUALITY', 'TECHNICAL_ASSESSMENT', 'ACTIVE_WEEKS', 'MENTOR_APPROVAL');

-- CreateEnum
CREATE TYPE "CareerEventType" AS ENUM ('JOINED', 'PROMOTED', 'RANK_ADJUSTED');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('USER_REGISTERED', 'USER_LOGGED_IN', 'USER_LOGIN_FAILED', 'USER_LOGGED_OUT', 'PROFILE_UPDATED', 'PROMOTION_GRANTED', 'PROMOTION_DENIED', 'RANK_REQUIREMENT_UPDATED', 'ROLE_CHANGED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "token_version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "developer_ranks" (
    "id" SERIAL NOT NULL,
    "code" "RankCode" NOT NULL,
    "level" INTEGER NOT NULL,
    "title" VARCHAR(64) NOT NULL,
    "description" VARCHAR(500) NOT NULL,

    CONSTRAINT "developer_ranks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rank_requirements" (
    "id" SERIAL NOT NULL,
    "rank_id" INTEGER NOT NULL,
    "kind" "RankRequirementKind" NOT NULL,
    "params" JSONB NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_by_id" UUID,

    CONSTRAINT "rank_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "developer_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "display_name" VARCHAR(32) NOT NULL,
    "display_name_key" VARCHAR(32) NOT NULL,
    "headline" VARCHAR(120),
    "avatar" JSONB NOT NULL,
    "rank_id" INTEGER NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "rep" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "developer_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_history" (
    "id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "event_type" "CareerEventType" NOT NULL,
    "from_rank_id" INTEGER,
    "to_rank_id" INTEGER,
    "note" VARCHAR(500),
    "evaluation" JSONB,
    "actor_user_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "career_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" BIGSERIAL NOT NULL,
    "actor_user_id" UUID,
    "action" "AuditAction" NOT NULL,
    "entity_type" VARCHAR(64) NOT NULL,
    "entity_id" VARCHAR(64) NOT NULL,
    "metadata" JSONB,
    "ip_address" VARCHAR(45),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "developer_ranks_code_key" ON "developer_ranks"("code");

-- CreateIndex
CREATE UNIQUE INDEX "developer_ranks_level_key" ON "developer_ranks"("level");

-- CreateIndex
CREATE INDEX "rank_requirements_updated_by_id_idx" ON "rank_requirements"("updated_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "rank_requirements_rank_id_kind_key" ON "rank_requirements"("rank_id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "developer_profiles_user_id_key" ON "developer_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "developer_profiles_display_name_key_key" ON "developer_profiles"("display_name_key");

-- CreateIndex
CREATE INDEX "developer_profiles_rank_id_idx" ON "developer_profiles"("rank_id");

-- CreateIndex
CREATE INDEX "career_history_profile_id_created_at_idx" ON "career_history"("profile_id", "created_at");

-- CreateIndex
CREATE INDEX "career_history_from_rank_id_idx" ON "career_history"("from_rank_id");

-- CreateIndex
CREATE INDEX "career_history_to_rank_id_idx" ON "career_history"("to_rank_id");

-- CreateIndex
CREATE INDEX "career_history_actor_user_id_idx" ON "career_history"("actor_user_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs"("action", "created_at");

-- AddForeignKey
ALTER TABLE "rank_requirements" ADD CONSTRAINT "rank_requirements_rank_id_fkey" FOREIGN KEY ("rank_id") REFERENCES "developer_ranks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rank_requirements" ADD CONSTRAINT "rank_requirements_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_rank_id_fkey" FOREIGN KEY ("rank_id") REFERENCES "developer_ranks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_history" ADD CONSTRAINT "career_history_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "developer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_history" ADD CONSTRAINT "career_history_from_rank_id_fkey" FOREIGN KEY ("from_rank_id") REFERENCES "developer_ranks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_history" ADD CONSTRAINT "career_history_to_rank_id_fkey" FOREIGN KEY ("to_rank_id") REFERENCES "developer_ranks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_history" ADD CONSTRAINT "career_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─── Integrity rules Prisma's schema language cannot express ───────────────

-- Progression values are never negative.
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_xp_nonnegative" CHECK ("xp" >= 0);
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_rep_nonnegative" CHECK ("rep" >= 0);
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_display_name_not_blank" CHECK (length(btrim("display_name")) >= 3);
ALTER TABLE "developer_ranks" ADD CONSTRAINT "developer_ranks_level_range" CHECK ("level" BETWEEN 1 AND 7);
ALTER TABLE "users" ADD CONSTRAINT "users_email_lowercase" CHECK ("email" = lower("email"));

-- Audit log is append-only: any UPDATE or DELETE is rejected at the database level.
CREATE FUNCTION "audit_logs_reject_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only (% rejected)', TG_OP USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER "audit_logs_append_only"
BEFORE UPDATE OR DELETE ON "audit_logs"
FOR EACH ROW EXECUTE FUNCTION "audit_logs_reject_mutation"();
