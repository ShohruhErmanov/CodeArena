-- Career simulator, phase 2: fictional companies with departments, people and vacancies. Additive only: no existing table changes.
-- Rows come from the seed (npm run db:seed:companies) or an administrator; players only read them.

-- CreateEnum
CREATE TYPE "CompanyIndustry" AS ENUM ('ECOMMERCE', 'SAAS', 'FINTECH');

-- CreateEnum
CREATE TYPE "HiringStage" AS ENUM ('SCREENING', 'ASSESSMENT', 'PAIRING', 'TECHNICAL_INTERVIEW', 'FINAL_INTERVIEW');

-- CreateEnum
CREATE TYPE "VacancyRole" AS ENUM ('FRONTEND', 'BACKEND', 'FULLSTACK');

-- CreateEnum
CREATE TYPE "VacancyKind" AS ENUM ('JOB', 'INTERNSHIP');

-- CreateEnum
CREATE TYPE "WorkFormat" AS ENUM ('OFFICE', 'HYBRID', 'REMOTE');

-- CreateTable
CREATE TABLE "companies" (
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "industry" "CompanyIndustry" NOT NULL,
    "building_id" VARCHAR(40) NOT NULL,
    "technologies" VARCHAR(40)[],
    "hiring_stages" "HiringStage"[],
    "content" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "company_departments" (
    "company_code" VARCHAR(40) NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "content" JSONB NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "company_departments_pkey" PRIMARY KEY ("company_code","code")
);

-- CreateTable
CREATE TABLE "company_people" (
    "company_code" VARCHAR(40) NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "department_code" VARCHAR(40) NOT NULL,
    "staff_id" VARCHAR(40),
    "content" JSONB NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "company_people_pkey" PRIMARY KEY ("company_code","code")
);

-- CreateTable
CREATE TABLE "vacancies" (
    "code" VARCHAR(60) NOT NULL,
    "company_code" VARCHAR(40) NOT NULL,
    "department_code" VARCHAR(40) NOT NULL,
    "role" "VacancyRole" NOT NULL,
    "kind" "VacancyKind" NOT NULL,
    "level" "EmploymentLevel" NOT NULL,
    "format" "WorkFormat" NOT NULL,
    "pay_min" INTEGER NOT NULL,
    "pay_max" INTEGER NOT NULL,
    "ticket_bonus" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "is_open" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "vacancies_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "vacancy_skills" (
    "vacancy_code" VARCHAR(60) NOT NULL,
    "skill_id" INTEGER NOT NULL,
    "level" "SkillLevel" NOT NULL,
    "is_required" BOOLEAN NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "vacancy_skills_pkey" PRIMARY KEY ("vacancy_code","skill_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "companies_name_key" ON "companies"("name");

-- CreateIndex
CREATE UNIQUE INDEX "companies_building_id_key" ON "companies"("building_id");

-- CreateIndex
CREATE UNIQUE INDEX "company_people_company_code_staff_id_key" ON "company_people"("company_code", "staff_id");

-- CreateIndex
CREATE INDEX "vacancies_company_code_idx" ON "vacancies"("company_code");

-- AddForeignKey
ALTER TABLE "company_departments" ADD CONSTRAINT "company_departments_company_code_fkey" FOREIGN KEY ("company_code") REFERENCES "companies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_people" ADD CONSTRAINT "company_people_company_code_fkey" FOREIGN KEY ("company_code") REFERENCES "companies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_people" ADD CONSTRAINT "company_people_company_code_department_code_fkey" FOREIGN KEY ("company_code", "department_code") REFERENCES "company_departments"("company_code", "code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vacancies" ADD CONSTRAINT "vacancies_company_code_fkey" FOREIGN KEY ("company_code") REFERENCES "companies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vacancies" ADD CONSTRAINT "vacancies_company_code_department_code_fkey" FOREIGN KEY ("company_code", "department_code") REFERENCES "company_departments"("company_code", "code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vacancy_skills" ADD CONSTRAINT "vacancy_skills_vacancy_code_fkey" FOREIGN KEY ("vacancy_code") REFERENCES "vacancies"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vacancy_skills" ADD CONSTRAINT "vacancy_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Rules Prisma cannot express
ALTER TABLE "vacancies" ADD CONSTRAINT "vacancies_pay_band" CHECK ("pay_min" > 0 AND "pay_min" <= "pay_max");
ALTER TABLE "vacancies" ADD CONSTRAINT "vacancies_ticket_bonus_not_negative" CHECK ("ticket_bonus" >= 0);
