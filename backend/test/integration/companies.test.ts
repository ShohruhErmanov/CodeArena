import { describe, expect, inject, it } from "vitest";
import { COMPANIES } from "../../prisma/seed-data/companies/index.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";

const baseUrl = inject("baseUrl");

interface Vacancy { code: string; title: string; role: string; isOpen: boolean; pay: { min: number; max: number; ticketBonus: number }; company: { code: string }; skills: { code: string; required: boolean }[]; duties?: string[]; aiRule?: string }
interface Company { fictional: boolean; applicationsOpen: boolean; code: string; name: string; buildingId: string; tagline: string; technologies: string[]; hiringStages: string[]; departments: { code: string }[]; people: { code: string; department: string; staffId: string | null; title: string }[]; vacancies: Vacancy[] }

const seeded = COMPANIES.map((c) => c.code);
const get = async (path: string, language = "en") => {
  const response = await fetch(`${baseUrl}${path}`, { headers: { "Accept-Language": language } });
  return { status: response.status, body: (await response.json()) as { data?: unknown; error?: { code: string; message: string } } };
};

describe("companies", () => {
  it("are listed for visitors and marked as fictional", async () => {
    const { status, body } = await get("/companies");
    expect(status).toBe(200);
    const data = body.data as { fictional: boolean; companies: { code: string; buildingId: string; openVacancies: number; technologies: string[] }[] };
    expect(data.fictional).toBe(true);
    const listed = data.companies.filter((c) => seeded.includes(c.code));
    expect(listed.map((c) => c.code)).toEqual(seeded);
    expect(listed.every((c) => c.openVacancies === 5)).toBe(true);
    expect(listed[0]!.technologies).toContain("PostgreSQL");
  });

  it("show their departments, people, selection steps and vacancies", async () => {
    for (const code of seeded) {
      const { status, body } = await get(`/companies/${code}`);
      expect(status).toBe(200);
      const company = body.data as Company;
      expect(company).toMatchObject({ fictional: true, applicationsOpen: true, code });
      const departments = company.departments.map((d) => d.code);
      expect(departments).toHaveLength(5);
      expect(company.people.every((p) => departments.includes(p.department))).toBe(true);
      expect(company.people.map((p) => p.staffId)).toContain("recruiter");
      expect(company.vacancies).toHaveLength(5);
    }
  });

  it("answer in the reader's language", async () => {
    const taglines = await Promise.all(["en", "uz", "ru"].map(async (l) => ((await get("/companies/karvonsoy", l)).body.data as Company).tagline));
    expect(taglines).toEqual([COMPANIES[0]!.tagline.en, COMPANIES[0]!.tagline.uz, COMPANIES[0]!.tagline.ru]);
  });

  it("answer 404 for what does not exist, in the reader's language", async () => {
    expect(await get("/companies/nobody")).toMatchObject({ status: 404, body: { error: { code: "NOT_FOUND", message: "Company not found" } } });
    expect((await get("/vacancies/nothing", "uz")).body.error?.message).toBe("Vakansiya topilmadi");
  });
});

describe("vacancies", () => {
  it("are listed with pay and skills, and each has its page", async () => {
    const { vacancies } = (await get("/vacancies")).body.data as { vacancies: Vacancy[] };
    const ours = vacancies.filter((v) => seeded.includes(v.company.code));
    expect(ours).toHaveLength(15);
    for (const v of ours) {
      const page = (await get(`/vacancies/${v.code}`)).body.data as Vacancy;
      expect(page).toMatchObject({ code: v.code, pay: v.pay });
      expect(page.duties!.length).toBeGreaterThan(0);
      expect(page.aiRule).toBeTruthy();
      expect(page.skills.some((s) => s.required)).toBe(true);
    }
  });

  it("cannot be written to, by a player either", async () => {
    const { client } = await registeredClient(baseUrl, "firm");
    for (const response of [await client.post("/companies", { name: "Mine" }), await client.post("/vacancies/karvonsoy-frontend-junior", { payMax: 1 })]) expect(response.status).toBe(404);
    expect((await new ApiClient(baseUrl).post("/companies", {})).status).toBe(404);
  });

  it("are kept sound by the database: no reversed pay band, no unknown department, no two companies in one building", async () => {
    await expect(sql("UPDATE vacancies SET pay_min = pay_max + 1 WHERE code = 'karvonsoy-frontend-junior'")).rejects.toThrow(/vacancies_pay_band/);
    await expect(sql("UPDATE vacancies SET department_code = 'nowhere' WHERE code = 'karvonsoy-frontend-junior'")).rejects.toThrow(/foreign key/);
    await expect(sql("UPDATE companies SET building_id = 'company-hq' WHERE code = 'tangachi'")).rejects.toThrow(/unique/);
  });
});
