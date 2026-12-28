import { SPRINT_PAY } from "../src/config/economy.js";
import type { PrismaClient } from "../src/generated/prisma/client.js";
import { COMPANIES } from "./seed-data/companies/index.js";

/**
 * Writes the fictional companies with their departments, people and vacancies: texts and terms follow the seed. Never deletes, and
 * leaves alone what an administrator decided or added: a company or vacancy that was closed stays closed.
 */
export async function writeCompanies(prisma: PrismaClient): Promise<void> {
  const skills = new Map((await prisma.skill.findMany({ select: { id: true, code: true } })).map((s) => [s.code, s.id]));
  for (const [sortOrder, company] of COMPANIES.entries()) {
    const { code, name, industry, buildingId, technologies, hiringStages, departments, people, vacancies, tagline, about, product, culture, aiRule } = company;
    const data = { name, industry, buildingId, technologies, hiringStages, content: { tagline, about, product, culture, aiRule }, sortOrder };
    await prisma.$transaction(async (tx) => {
      await tx.company.upsert({ where: { code }, update: data, create: { code, ...data } });
      for (const [i, d] of departments.entries()) {
        const row = { content: { name: d.name, about: d.about }, sortOrder: i };
        await tx.companyDepartment.upsert({ where: { companyCode_code: { companyCode: code, code: d.code } }, update: row, create: { companyCode: code, code: d.code, ...row } });
      }
      for (const [i, p] of people.entries()) {
        const row = { departmentCode: p.department, staffId: p.staffId ?? null, content: { name: p.name, title: p.title, says: p.says }, sortOrder: i };
        await tx.companyPerson.upsert({ where: { companyCode_code: { companyCode: code, code: p.code } }, update: row, create: { companyCode: code, code: p.code, ...row } });
      }
      for (const [i, v] of vacancies.entries()) {
        const row = {
          companyCode: code, departmentCode: v.department, role: v.role, kind: v.kind, level: v.level, format: v.format, sortOrder: i,
          payMin: v.pay[0], payMax: v.pay[1], ticketBonus: SPRINT_PAY[v.kind === "INTERNSHIP" ? "INTERNSHIP" : v.level].ticket,
          content: { title: v.title, summary: v.summary, duties: v.duties, expectations: v.expectations },
        };
        await tx.vacancy.upsert({ where: { code: v.code }, update: row, create: { code: v.code, ...row } });
        const wanted = v.skills.map((s, order) => {
          const skillId = skills.get(s.code);
          if (skillId === undefined) throw new Error(`${v.code}: unknown skill ${s.code}`);
          return { vacancyCode: v.code, skillId, level: s.level, isRequired: s.required, sortOrder: order };
        });
        await tx.vacancySkill.deleteMany({ where: { vacancyCode: v.code } });
        await tx.vacancySkill.createMany({ data: wanted });
      }
    });
  }
  console.log(`Companies: ${COMPANIES.length} with ${COMPANIES.reduce((sum, c) => sum + c.vacancies.length, 0)} vacancies.`);
}
