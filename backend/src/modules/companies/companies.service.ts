import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import type { Locale } from "../../common/i18n/locale.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { inLocale, type Text } from "./text.js";

/** The JSON columns, as the seed writes them (prisma/seed-data/companies/types.ts). */
interface CompanyContent { tagline: Text; about: Text; product: Text; culture: Text[]; aiRule: Text }
interface VacancyContent { title: Text; summary: Text; duties: Text[]; expectations: Text[] }

/** Applications come with phase 3 of the career simulator. Until then every vacancy can be read, not applied for. */
const APPLICATIONS_OPEN = false;

const VACANCY = {
  company: { select: { code: true, name: true, industry: true, buildingId: true } },
  skills: { orderBy: { sortOrder: "asc" }, select: { level: true, isRequired: true, skill: { select: { code: true, name: true } } } },
} satisfies Prisma.VacancyInclude;
type VacancyRow = Prisma.VacancyGetPayload<{ include: typeof VACANCY }>;

/** Fictional companies and what they offer. Read-only: records come from the seed or an administrator. */
@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(locale: Locale) {
    const [companies, names] = await Promise.all([
      this.prisma.company.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { _count: { select: { vacancies: { where: { isOpen: true } } } } } }),
      this.technologyNames(),
    ]);
    return {
      fictional: true,
      companies: companies.map((c) => ({
        code: c.code, name: c.name, industry: c.industry, buildingId: c.buildingId,
        tagline: inLocale(c.content as unknown as CompanyContent, locale).tagline,
        technologies: c.technologies.map((code) => names.get(code) ?? code),
        openVacancies: c._count.vacancies,
      })),
    };
  }

  async one(code: string, locale: Locale) {
    const [company, names] = await Promise.all([
      this.prisma.company.findFirst({
        where: { code, isActive: true },
        include: { departments: { orderBy: { sortOrder: "asc" } }, people: { orderBy: { sortOrder: "asc" } }, vacancies: { orderBy: [{ isOpen: "desc" }, { sortOrder: "asc" }], include: VACANCY } },
      }),
      this.technologyNames(),
    ]);
    if (!company) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Company not found");
    return {
      fictional: true,
      applicationsOpen: APPLICATIONS_OPEN,
      code: company.code, name: company.name, industry: company.industry, buildingId: company.buildingId,
      ...inLocale(company.content as unknown as CompanyContent, locale),
      technologies: company.technologies.map((t) => names.get(t) ?? t),
      hiringStages: company.hiringStages,
      departments: company.departments.map((d) => ({ code: d.code, ...inLocale(d.content as unknown as { name: Text; about: Text }, locale) })),
      people: company.people.map((p) => ({ code: p.code, department: p.departmentCode, staffId: p.staffId, ...inLocale(p.content as unknown as { name: Text; title: Text; says: Text }, locale) })),
      vacancies: company.vacancies.map((v) => this.summary(v, locale)),
    };
  }

  async vacancies(locale: Locale) {
    const rows = await this.prisma.vacancy.findMany({ where: { company: { isActive: true } }, include: VACANCY, orderBy: [{ isOpen: "desc" }, { company: { sortOrder: "asc" } }, { sortOrder: "asc" }] });
    return { fictional: true, applicationsOpen: APPLICATIONS_OPEN, vacancies: rows.map((v) => this.summary(v, locale)) };
  }

  async vacancy(code: string, locale: Locale) {
    const row = await this.prisma.vacancy.findFirst({ where: { code, company: { isActive: true } }, include: { ...VACANCY, department: true, company: true } });
    if (!row) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Vacancy not found");
    const { duties, expectations } = inLocale(row.content as unknown as VacancyContent, locale);
    const { tagline, aiRule } = inLocale(row.company.content as unknown as CompanyContent, locale);
    return {
      fictional: true,
      applicationsOpen: APPLICATIONS_OPEN,
      ...this.summary(row, locale),
      duties, expectations,
      department: inLocale(row.department.content as unknown as { name: Text }, locale).name,
      tagline, aiRule,
      hiringStages: row.company.hiringStages,
    };
  }

  private summary(v: VacancyRow, locale: Locale) {
    const { title, summary } = inLocale(v.content as unknown as VacancyContent, locale);
    const { code, name, industry, buildingId } = v.company;
    return {
      code: v.code, title, summary, role: v.role, kind: v.kind, level: v.level, format: v.format, isOpen: v.isOpen,
      pay: { min: v.payMin, max: v.payMax, ticketBonus: v.ticketBonus },
      company: { code, name, industry, buildingId },
      skills: v.skills.map((s) => ({ code: s.skill.code, name: s.skill.name, level: s.level, required: s.isRequired })),
    };
  }

  private async technologyNames(): Promise<Map<string, string>> {
    const rows = await this.prisma.technology.findMany({ select: { code: true, name: true } });
    return new Map(rows.map((t) => [t.code, t.name]));
  }
}
