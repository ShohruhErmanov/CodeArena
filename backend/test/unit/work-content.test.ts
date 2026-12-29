import { describe, expect, it } from "vitest";
import { COMPANIES } from "../../prisma/seed-data/companies/index.js";
import { CATEGORIES } from "../../prisma/seed-data/skills.js";
import { PROBATION_SPRINTS, SPRINT_TICKETS } from "../../src/config/employment.js";
import { HINTS, WORK_LIMITS } from "../../src/config/work.js";
import { dayOf } from "../../src/modules/employment/content/index.js";
import { parseChecks } from "../../src/modules/practice/domain/checks.js";
import { gradedCode, gradedFile, PROJECTS, publicCriteria, publicFile, publicTicket, QA, REVIEW, TICKETS, ticketsFor } from "../../src/modules/work/content/index.js";
import type { WorkFile } from "../../src/modules/work/content/types.js";
import { gradeExpressLocally } from "./express-local-runner.js";
import { gradeLocally } from "./js-local-runner.js";
import { WORK_SOLUTIONS } from "./work-solutions.js";

const skillCodes = new Set(CATEGORIES.flatMap((c) => c.skills.map((s) => s.code)));
const files = TICKETS.flatMap((ticket) => ticket.files.map((file, index) => [`${ticket.code}: ${file.file}`, ticket, file, index] as const));

async function failed(file: WorkFile, code: string): Promise<string[]> {
  const { checks, starterHtml } = gradedFile(file);
  const whole = gradedCode(file, code);
  const results = await (file.environment === "EXPRESS" ? gradeExpressLocally(checks, whole) : gradeLocally(checks, { code: whole, html: starterHtml || null }));
  return results.filter((r) => !r.passed).map((r) => r.id);
}

function texts(value: unknown, path = ""): [string, Record<string, string>][] {
  if (typeof value !== "object" || value === null) return [];
  if ("en" in value) return [[path, value as Record<string, string>]];
  return Object.entries(value).flatMap(([key, inner]) => texts(inner, `${path}/${key}`));
}

describe("the pools of tickets", () => {
  it("are eight for a Junior, three for a Junior+ and three for a Middle at each company, with people it has and enough for every position it hires", () => {
    expect(Object.keys(PROJECTS).sort()).toEqual(COMPANIES.map((c) => c.code).sort());
    expect(new Set(TICKETS.map((t) => t.code)).size).toBe(42);
    for (const { code, people, vacancies } of COMPANIES) {
      const { tickets, reviewer, qa } = PROJECTS[code]!;
      expect(["JUNIOR", "JUNIOR_PLUS", "MIDDLE"].map((level) => tickets.filter((t) => t.level === level).length), code).toEqual([8, 3, 3]);
      for (const person of [reviewer, qa]) expect(people.map((p) => p.code), code).toContain(person);
      expect(qa).not.toBe(reviewer);
      for (const { role, kind, level } of vacancies) expect(ticketsFor(code, role, level).length, `${code} ${role}`).toBeGreaterThanOrEqual(PROBATION_SPRINTS[kind] * SPRINT_TICKETS);
    }
  });

  it("begin with the ticket of the first day, in the same words", () => {
    for (const { code, vacancies } of COMPANIES) for (const { role } of vacancies) {
      const [first] = ticketsFor(code, role, "JUNIOR");
      expect(first!.title).toEqual(dayOf(code).tasks[role]!.title);
      expect(first!.needs).toEqual([]);
    }
  });

  it("depend only on earlier tickets that the same people get", () => {
    for (const { tickets } of Object.values(PROJECTS)) tickets.forEach((ticket, i) => {
      for (const need of ticket.needs) {
        const before = tickets.slice(0, i).find((t) => t.code === need);
        expect(before, `${ticket.code} needs ${need}`).toBeDefined();
        // Whoever is suggested this ticket first must be able to begin with it.
        expect(before!.level, ticket.code).toBe(ticket.level);
        for (const role of ticket.roles) expect(before!.roles, `${ticket.code} for ${role}`).toContain(role);
      }
    });
    expect(TICKETS.some((t) => t.needs.length > 0)).toBe(true);
  });

  it("name known skills, three hints and checks that can be told apart", () => {
    for (const ticket of TICKETS) {
      expect(ticket.code).toMatch(/^[a-z]+-[a-z0-9-]{3,40}$/);
      expect(ticket.hints).toHaveLength(HINTS);
      for (const skill of ticket.skills) expect(skillCodes, ticket.code).toContain(skill);
      for (const file of ticket.files) {
        const { checks } = gradedFile(file);
        expect(parseChecks(JSON.parse(JSON.stringify(checks.map((c) => ({ ...c, hint: "x" })))))).toHaveLength(checks.length);
        expect(new Set(checks.map((c) => c.id)).size).toBe(checks.length);
        expect(file.review.length).toBeGreaterThan(1);
        expect(file.qa.length).toBeGreaterThan(0);
        expect(file.starter.length).toBeLessThan(WORK_LIMITS.code / 4);
      }
    }
  });
});

describe("levels", () => {
  it("give the tickets of one's own level first, then those below, never those above", () => {
    for (const company of Object.keys(PROJECTS)) {
      const [role] = PROJECTS[company]!.tickets.at(-1)!.roles;
      const levels = (level: "JUNIOR" | "JUNIOR_PLUS" | "MIDDLE") => ticketsFor(company, role!, level).map((t) => t.level);
      expect(new Set(levels("JUNIOR"))).toEqual(new Set(["JUNIOR"]));
      expect(levels("JUNIOR_PLUS").slice(0, 4)).toEqual(["JUNIOR_PLUS", "JUNIOR_PLUS", "JUNIOR_PLUS", "JUNIOR"]);
      expect(levels("MIDDLE").slice(0, 7)).toEqual(["MIDDLE", "MIDDLE", "MIDDLE", "JUNIOR_PLUS", "JUNIOR_PLUS", "JUNIOR_PLUS", "JUNIOR"]);
    }
  });
});

describe("texts", () => {
  it("are there in three languages with the Uzbek letters of the platform", () => {
    const all = texts(PROJECTS);
    expect(all.length).toBeGreaterThan(350);
    for (const [path, text] of all) {
      for (const locale of ["en", "uz", "ru"]) expect(text[locale]?.trim(), `${path} ${locale}`).toBeTruthy();
      // The search ticket lists the signs people mix up, and quotes the word written with them.
      if (!path.includes("/tickets/3/") && !path.includes("/tickets/5/")) expect(text.uz, `${path}: ${text.uz}`).not.toMatch(/[a-zA-Z]['`‘]|[ogOG]’/);
      expect(text.ru, path).toMatch(/[а-яё]/i);
    }
  });
});

describe("solutions", () => {
  it("exist for every file", () => {
    expect(Object.keys(WORK_SOLUTIONS).sort()).toEqual(TICKETS.map((t) => t.code).sort());
    for (const ticket of TICKETS) expect(WORK_SOLUTIONS[ticket.code]!.files).toHaveLength(ticket.files.length);
  });

  it.concurrent.each(files)("%s: the right one passes everything, the start does not pass the review", async (_name, ticket, file, index) => {
    expect(await failed(file, WORK_SOLUTIONS[ticket.code]!.files[index]!)).toEqual([]);
    expect((await failed(file, file.starter)).some((id) => id.startsWith(REVIEW))).toBe(true);
  }, 30_000);

  it.concurrent.each(files)("%s: a careless one passes the review and is caught by QA, each odd case by at least one", async (_name, ticket, file, index) => {
    const { files: right, careless } = WORK_SOLUTIONS[ticket.code]!;
    const caught = new Set<string>();
    for (const [at, from, to] of careless) {
      if (at !== index) continue;
      expect(right[index]!.split(from), `${ticket.code}: “${from}”`).toHaveLength(2);
      let code = right[index]!.replace(from, () => to);
      if (code.includes("function careless(")) code = code.replaceAll("inTashkent(receipt", "careless(receipt");
      const ids = await failed(file, code);
      expect(ids.filter((id) => !id.startsWith(QA)), `${ticket.code}: “${to}”`).toEqual([]);
      expect(ids.length, `${ticket.code}: “${to}” is not caught`).toBeGreaterThan(0);
      ids.forEach((id) => caught.add(id.slice(QA.length)));
    }
    expect([...caught].sort()).toEqual(file.qa.map((c) => c.id).sort());
  }, 60_000);
});

describe("what the page gives", () => {
  it("is there when the code is only loaded, on the first line, and gives way to what a check sets", () => {
    for (const [name, , file] of files.filter(([, , f]) => f.environment === "DOM")) {
      const code = gradedCode(file, "mine();\nsecond();");
      expect(code.split("\n"), name).toHaveLength(2);
      expect(code, name).toMatch(/window\.\w+ \?\?= /);
      expect(code, name).not.toMatch(/window\.\w+ = /);
      // An element with this id would answer to the same name.
      for (const [, given] of code.matchAll(/window\.(\w+)/g)) expect(file.page, name).not.toContain(`id="${given}"`);
    }
  });
});

describe("what leaves the server", () => {
  it("holds no check, no solution and no comment that was not earned", () => {
    for (const ticket of TICKETS) {
      const sent = JSON.stringify([publicTicket(ticket, "en"), publicCriteria(ticket, "en"), ticket.files.map((f) => publicFile(f, "en"))]);
      for (const word of ['"cases"', '"expect"', '"run"', '"comment"', '"qa"', '"hints"']) expect(sent, ticket.code).not.toContain(word);
      for (const hint of ticket.hints) expect(sent).not.toContain(hint.en);
    }
  });
});
