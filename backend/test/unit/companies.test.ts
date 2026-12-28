import { describe, expect, it } from "vitest";
import { COMPANIES } from "../../prisma/seed-data/companies/index.js";
import { ASSESSMENTS } from "../../prisma/seed-data/skills.js";
import { TECHNOLOGIES } from "../../prisma/seed-data/technologies.js";
import { SPRINT_PAY } from "../../src/config/economy.js";
import { inLocale } from "../../src/modules/companies/text.js";

/** Every { en, uz, ru } of a value, with the way to it. */
function texts(value: unknown, path = ""): [string, Record<string, string>][] {
  if (typeof value !== "object" || value === null) return [];
  if ("en" in value) return [[path, value as Record<string, string>]];
  return Object.entries(value).flatMap(([key, inner]) => texts(inner, `${path}/${key}`));
}

const vacancies = COMPANIES.flatMap((company) => company.vacancies.map((vacancy) => ({ company, vacancy })));

describe("the fictional companies", () => {
  it("say everything in three languages, with the Uzbek letters of the platform", () => {
    for (const [path, text] of texts(COMPANIES)) {
      for (const locale of ["en", "uz", "ru"]) expect(text[locale]?.trim(), `${path} ${locale}`).toBeTruthy();
      expect(text.uz, path).not.toMatch(/[a-zA-Z]['`‘]|[ogOG]’/);
      expect(text.ru, path).toMatch(/[а-яё]/i);
    }
  });

  it("have unique codes, names, buildings and staff, and every department exists", () => {
    const all = (values: string[]) => expect(new Set(values).size, values.join()).toBe(values.length);
    all(COMPANIES.map((c) => c.code));
    all(COMPANIES.map((c) => c.name));
    all(COMPANIES.map((c) => c.buildingId));
    all(vacancies.map((v) => v.vacancy.code));
    const known = new Set(TECHNOLOGIES.map((t) => t.code));
    for (const c of COMPANIES) {
      all(c.people.map((p) => p.code));
      all(c.people.flatMap((p) => p.staffId ?? []));
      const departments = c.departments.map((d) => d.code);
      all(departments);
      for (const d of [...c.people, ...c.vacancies].map((x) => x.department)) expect(departments, `${c.code}/${d}`).toContain(d);
      for (const t of c.technologies) expect(known.has(t), `${c.code}: ${t}`).toBe(true);
      expect(new Set(c.hiringStages).size).toBe(c.hiringStages.length);
    }
  });

  it("each have somebody for applications and somebody who leads the developers", () => {
    for (const c of COMPANIES) expect(c.people.map((p) => p.staffId), c.code).toEqual(expect.arrayContaining(["receptionist", "recruiter", "team-lead"]));
  });
});

describe("the vacancies", () => {
  it("offer all three roles to a beginner", () => {
    expect(new Set(vacancies.filter((v) => v.vacancy.kind === "JOB" && v.vacancy.level === "JUNIOR").map((v) => v.vacancy.role))).toEqual(new Set(["FRONTEND", "BACKEND", "FULLSTACK"]));
  });

  it("pay inside the band of their level", () => {
    for (const { vacancy: v } of vacancies) {
      const { base } = SPRINT_PAY[v.kind === "INTERNSHIP" ? "INTERNSHIP" : v.level];
      const [min, max] = v.pay;
      expect(Number.isInteger(min) && Number.isInteger(max) && min <= max, v.code).toBe(true);
      expect(min, v.code).toBeGreaterThanOrEqual((base * (100 - SPRINT_PAY.bandPercent)) / 100);
      expect(max, v.code).toBeLessThanOrEqual((base * (100 + SPRINT_PAY.bandPercent)) / 100);
    }
  });

  it("ask only for skills the platform can verify, and of a beginner only the first level", () => {
    const verifiable = new Set(ASSESSMENTS.flatMap((a) => ("skill" in a.target ? [`${a.target.skill}/${a.target.level}`] : [])));
    for (const { vacancy: v } of vacancies) {
      expect(new Set(v.skills.map((s) => s.code)).size, v.code).toBe(v.skills.length);
      expect(v.skills.some((s) => s.required), v.code).toBe(true);
      for (const s of v.skills) {
        expect(verifiable.has(`${s.code}/${s.level}`), `${v.code}: ${s.code}/${s.level}`).toBe(true);
        if (v.level === "JUNIOR") expect(s.level, v.code).toBe("BEGINNER");
      }
    }
  });

  it("never expect architecture or leadership from a junior", () => {
    for (const { vacancy: v } of vacancies.filter((x) => x.vacancy.level === "JUNIOR")) {
      expect(JSON.stringify([v.summary, v.duties, v.expectations]), v.code).not.toMatch(/architect|system design|mentor others|lead (the|a) team/i);
    }
  });
});

describe("inLocale", () => {
  it("picks one language in nested values and leaves the rest alone", () => {
    const value = { name: { en: "Hello", uz: "Salom", ru: "Привет" }, list: [{ en: "a", uz: "", ru: "в" }], count: 3, none: null };
    expect(inLocale(value, "uz")).toEqual({ name: "Salom", list: ["a"], count: 3, none: null });
    expect(inLocale(value, "ru").list).toEqual(["в"]);
  });
});
