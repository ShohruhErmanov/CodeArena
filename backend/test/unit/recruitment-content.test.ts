import { describe, expect, it } from "vitest";
import { VacancyRole } from "../../src/generated/prisma/enums.js";
import { CATEGORIES } from "../../prisma/seed-data/skills.js";
import { gradedPart, publicPart, publicQuestion, QUESTIONS, questionsFor, TASKS, tasksFor } from "../../src/modules/recruitment/content/index.js";
import { FINAL, SCREENING } from "../../src/modules/recruitment/content/talks.js";
import { isAnswerTo, pointsFor, type Answer } from "../../src/modules/recruitment/domain/scoring.js";
import type { Question } from "../../src/modules/recruitment/content/types.js";
import { parseChecks } from "../../src/modules/practice/domain/checks.js";
import { gradeExpressLocally } from "./express-local-runner.js";
import { gradeLocally } from "./js-local-runner.js";
import { RECRUITMENT_SOLUTIONS, solutionOf } from "./recruitment-solutions.js";

const ROLES = Object.values(VacancyRole);
const skillCodes = new Set(CATEGORIES.flatMap((c) => c.skills.map((s) => s.code)));

function texts(value: unknown, path = ""): [string, Record<string, string>][] {
  if (typeof value !== "object" || value === null) return [];
  if ("en" in value) return [[path, value as Record<string, string>]];
  return Object.entries(value).flatMap(([key, inner]) => texts(inner, `${path}/${key}`));
}

/** The best answer to a question. */
export function rightAnswer({ ask }: Question): Answer {
  if (ask.type === "say") return ask.options.findIndex((o) => o.points === 2);
  return ask.type === "line" ? ask.answer[0]! : ask.answer;
}

describe("questions", () => {
  it("are enough for each role: 30 technical ones, and 8 for each talk", () => {
    for (const role of ROLES) expect(questionsFor("TECHNICAL_INTERVIEW", role)).toHaveLength(30);
    expect([SCREENING.length, FINAL.length]).toEqual([8, 8]);
  });

  it("have unique codes, known skills and a full answer that fits", () => {
    expect(new Set(QUESTIONS.map((q) => q.code)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) {
      if (q.skill !== null) expect(skillCodes, q.code).toContain(q.skill);
      const right = rightAnswer(q);
      expect(isAnswerTo(q, right), q.code).toBe(true);
      expect(pointsFor(q, right), q.code).toBe(1);
      if (q.ask.type === "say") expect(q.ask.options.map((o) => o.points).sort(), q.code).toEqual([0, 1, 2]);
      if (q.ask.type === "choose") expect(new Set(q.ask.options.map((o) => o.en)).size, q.code).toBe(q.ask.options.length);
      if (q.ask.type === "order") expect(q.ask.answer, `${q.code} is shown in the right order already`).not.toEqual(q.ask.items.map((_, i) => i));
    }
  });

  it("do not keep the right option at one place, nor make it the longest too often", () => {
    const choices = QUESTIONS.flatMap((q) => (q.ask.type === "choose" ? [q.ask] : []));
    for (const place of [0, 1, 2, 3]) {
      const share = choices.filter((c) => c.answer === place).length / choices.length;
      expect(share, `place ${place}`).toBeGreaterThan(0.15);
      expect(share, `place ${place}`).toBeLessThan(0.35);
    }
    const talks = [...SCREENING, ...FINAL].map(rightAnswer);
    for (const place of [0, 1, 2]) expect(talks.filter((t) => t === place).length).toBeGreaterThan(2);
  });
});

describe("texts", () => {
  it("are there in three languages with the Uzbek letters of the platform", () => {
    for (const [path, text] of texts([QUESTIONS, TASKS])) {
      for (const locale of ["en", "uz", "ru"]) expect(text[locale]?.trim(), `${path} ${locale}`).toBeTruthy();
      expect(text.uz, `${path}: ${text.uz}`).not.toMatch(/[a-zA-Z]['`‘]|[ogOG]’/);
      if (text.en !== text.ru) expect(text.ru, path).toMatch(/[а-яё]/i);
    }
  });
});

describe("tasks", () => {
  it("are two assessments and a pairing session for each role, each with a reference solution", () => {
    for (const role of ROLES) {
      expect(tasksFor(role, "ASSESSMENT")).toHaveLength(2);
      expect(tasksFor(role, "PAIRING")).toHaveLength(1);
    }
    expect(Object.keys(RECRUITMENT_SOLUTIONS).sort()).toEqual(TASKS.map((t) => t.code).sort());
    for (const t of TASKS) {
      expect(skillCodes).toContain(t.skill);
      expect(t.explain).toHaveLength(t.kind === "ASSESSMENT" ? 2 : 0);
      if (t.kind === "PAIRING") expect(t.parts.every((p) => p.hint)).toBe(true);
    }
  });

  it.each(TASKS.flatMap((t) => t.parts.map((part, index) => [`${t.code} ${index + 1}`, t, part, index] as const)))("%s: the solution passes, the start does not", async (_name, task, part, index) => {
    const { checks, starterHtml, track } = gradedPart(part);
    expect(parseChecks(JSON.parse(JSON.stringify(checks.map((c) => ({ ...c, hint: "x" })))))).toHaveLength(checks.length);
    const grade = (code: string) => (track === "EXPRESS" ? gradeExpressLocally(checks, code) : gradeLocally(checks, { code, html: starterHtml || null }));
    const failed = (await grade(solutionOf(task.code, task.kind, index))).filter((r) => !r.passed);
    expect(failed).toEqual([]);
    // Payments: the solution of part 2 is written into part 1 already, so the first version is given here.
    const before = task.code === "be-pair-payments" && index === 1 ? 'function balance(p) { return p.reduce((s, x) => s + (x.type === "in" ? x.amount : -x.amount), 0); }' : task.kind === "PAIRING" && index > 0 ? solutionOf(task.code, task.kind, index - 1) : "";
    const start = (await grade(`${before}\n${part.starter}`)).filter((r) => checks.some((c) => c.id === r.id));
    expect(start.some((r) => !r.passed)).toBe(true);
  }, 30_000);
});

describe("what leaves the server", () => {
  it("holds no key", () => {
    const sent = JSON.stringify([QUESTIONS.map((q) => publicQuestion(q, "en")), TASKS.flatMap((t) => t.parts.map((p) => publicPart(p, "en")))]);
    for (const word of ['"answer"', '"points"', '"cases"', '"expect"', '"hint"', '"checks"']) expect(sent).not.toContain(word);
  });
  it("shows only the wording of an option, in the reader's language", () => {
    expect(publicQuestion(SCREENING[0]!, "uz")).toEqual({ code: "why-us", type: "say", text: "Nima uchun aynan bizga ariza topshirdingiz?", options: expect.arrayContaining([expect.any(String)]) });
  });
});
