import { describe, expect, it } from "vitest";
import { COMPANIES } from "../../prisma/seed-data/companies/index.js";
import { NEGOTIATION, ONBOARDING_STEPS } from "../../src/config/employment.js";
import { ContractState } from "../../src/generated/prisma/enums.js";
import * as common from "../../src/modules/employment/content/common.js";
import { DAYS, dayOf, questionsOf } from "../../src/modules/employment/content/index.js";
import { canMove, RUNNING } from "../../src/modules/employment/domain/contract.js";
import { answerTo, argumentsFor, canAsk, carried } from "../../src/modules/employment/domain/offer.js";
import { currentStep } from "../../src/modules/employment/domain/onboarding.js";
import { isAnswerTo, pointsFor } from "../../src/modules/recruitment/domain/scoring.js";
import type { Question } from "../../src/modules/recruitment/content/types.js";

const rightAnswer = ({ ask }: Question) => (ask.type === "choose" || ask.type === "order" ? ask.answer : -1);

const args = (...shown: boolean[]) => NEGOTIATION.arguments.map((code, i) => ({ code, shown: shown[i] ?? false }));

describe("a contract", () => {
  // Written out a second time on purpose: a change of the table must be a decision, not a slip.
  const LEGAL = ["PROBATION>ACTIVE", "PROBATION>ENDED", "ACTIVE>ENDED"];
  const STATES = Object.values(ContractState);
  it.each(STATES.flatMap((from) => STATES.map((to) => [from, to] as const)))("%s → %s", (from, to) => {
    expect(canMove(from, to)).toBe(LEGAL.includes(`${from}>${to}`));
  });
  it("runs until it has ended", () => {
    expect(RUNNING).toEqual(["PROBATION", "ACTIVE"]);
  });
});

describe("asking for more pay", () => {
  it("counts records only", () => {
    const shown = (...input: Parameters<typeof argumentsFor>) => argumentsFor(...input).filter((a) => a.shown).map((a) => a.code);
    expect(shown(84, [{ proof: null }], 0)).toEqual([]);
    expect(shown(85, [{ proof: "VERIFIED" }], 1)).toEqual(["RESULT", "SKILLS", "PROJECT"]);
    expect(shown(100, [{ proof: "VERIFIED" }, { proof: null }], 0)).toEqual(["RESULT"]);
    expect(shown(0, [], 0)).toEqual([]);
  });
  it("carries a third of the band for each argument, and all of it for three", () => {
    expect([args(), args(true), args(true, true), args(true, true, true)].map((a) => carried(1000, 1600, a))).toEqual([1000, 1200, 1400, 1600]);
    expect(carried(1000, 1620, args(true, true, true))).toBe(1620);
  });
  it("answers with what was asked, or with half of what the arguments carry, and never with less than was offered", () => {
    expect(answerTo(1200, 1000, 1600, args(true))).toBe(1200);
    expect(answerTo(1250, 1000, 1600, args(true))).toBe(1100);
    expect(answerTo(1600, 1000, 1600, args())).toBe(1000);
    for (const { vacancies } of COMPANIES) for (const { pay: [payMin, payMax] } of vacancies) for (const a of [args(), args(true), args(true, true), args(true, true, true)]) {
      for (let asked = payMin + NEGOTIATION.step; asked <= payMax; asked += NEGOTIATION.step) {
        const pay = answerTo(asked, payMin, payMax, a);
        expect(pay).toBeGreaterThanOrEqual(payMin);
        expect(pay).toBeLessThanOrEqual(asked);
      }
    }
  });
  it("takes figures of the band only", () => {
    expect([1000, 1050, 1049, 1600, 1620, 1650, 1050.5, NaN].map((n) => canAsk(n, 1000, 1620))).toEqual([false, true, false, true, true, false, false, false]);
  });
});

describe("the first day", () => {
  it("goes through its ten steps in order", () => {
    expect(ONBOARDING_STEPS).toHaveLength(10);
    const done = new Set<string>();
    for (const step of ONBOARDING_STEPS) {
      expect(currentStep(done)).toBe(step);
      done.add(step);
    }
    expect(currentStep(done)).toBeNull();
  });

  it("is written for every company, with people it has and a task for every role it hires", () => {
    expect(Object.keys(DAYS).sort()).toEqual(COMPANIES.map((c) => c.code).sort());
    expect(() => dayOf("nowhere")).toThrow();
    for (const { code, people, vacancies } of COMPANIES) {
      const day = dayOf(code);
      const codes = people.map((p) => p.code);
      const met = [day.mentor, ...day.colleagues.map((c) => c.person), ...["recruiter", "team-lead"].map((staffId) => people.find((p) => p.staffId === staffId)!.code)];
      expect(new Set(met).size, code).toBe(5);
      for (const person of met) expect(codes, code).toContain(person);
      for (const { role } of vacancies) expect(day.tasks[role]?.done.length, `${code} ${role}`).toBeGreaterThan(1);
    }
  });

  it("asks at four steps, with one full answer each that fits", () => {
    for (const day of Object.values(DAYS)) {
      expect(ONBOARDING_STEPS.filter((s) => questionsOf(s, day).length > 0)).toEqual(["company-rules", "tools", "documentation", "workflow"]);
      const all = ONBOARDING_STEPS.flatMap((s) => questionsOf(s, day));
      expect(new Set(all.map((q) => q.code)).size).toBe(all.length);
      for (const q of all) {
        expect(isAnswerTo(q, rightAnswer(q)), q.code).toBe(true);
        expect(pointsFor(q, rightAnswer(q)), q.code).toBe(1);
        if (q.ask.type === "choose") expect(q.ask.options).toHaveLength(3);
      }
      const places = all.flatMap((q) => (q.ask.type === "choose" ? [q.ask.answer] : []));
      expect(new Set(places).size).toBe(3);
    }
  });

  it("speaks three languages with the Uzbek letters of the platform", () => {
    const texts = (value: unknown, path = ""): [string, Record<string, string>][] =>
      typeof value !== "object" || value === null ? [] : "en" in value ? [[path, value as Record<string, string>]] : Object.entries(value).flatMap(([key, inner]) => texts(inner, `${path}/${key}`));
    const all = texts([DAYS, { ...common }]);
    expect(all.length).toBeGreaterThan(150);
    for (const [path, text] of all) {
      for (const locale of ["en", "uz", "ru"]) expect(text[locale]?.trim(), `${path} ${locale}`).toBeTruthy();
      expect(text.uz, `${path}: ${text.uz}`).not.toMatch(/[a-zA-Z]['`‘]|[ogOG]’/);
      if (text.en !== text.ru && !/^[a-z]+$/.test(text.en!)) expect(text.ru === text.en || /[а-яё]/i.test(text.ru!) || text.en === "Pull request", path).toBe(true);
    }
  });
});
