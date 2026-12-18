import { describe, expect, it } from "vitest";
import { PRACTICE_CHALLENGES, PRACTICE_LESSONS, validatePracticeContent, XP_BY_DIFFICULTY } from "../../prisma/seed-data/practice/index.js";
import { parseChecks, STANDARD_CHECKS } from "../../src/modules/practice/domain/checks.js";
import { evaluateSolution } from "../../src/modules/practice/domain/validator.js";
import { SOLUTIONS } from "./practice-solutions.js";

const STANDARD_IDS = new Set(STANDARD_CHECKS.map((c) => c.id));

describe("practice curriculum content", () => {
  it("passes content validation (codes, lessons, prerequisites, checks, selectors, sizes)", () => {
    expect(() => validatePracticeContent()).not.toThrow();
  });

  it("covers lessons 1–23 in order, with documented placeholders for 12, 13, 22 and 23", () => {
    expect(PRACTICE_LESSONS.map((l) => l.number)).toEqual(Array.from({ length: 23 }, (_, i) => i + 1));
    const inactive = PRACTICE_LESSONS.filter((l) => l.status !== "ACTIVE");
    expect(inactive.map((l) => [l.number, l.status])).toEqual([
      [12, "UNSUPPORTED"],
      [13, "PLACEHOLDER"],
      [22, "UNSUPPORTED"],
      [23, "UNSUPPORTED"],
    ]);
    const lesson13 = PRACTICE_LESSONS.find((l) => l.number === 13)!;
    expect(lesson13.title).toBeNull();
    expect(lesson13.track).toBeNull();
    for (const lesson of inactive) expect(PRACTICE_CHALLENGES.some((c) => c.lesson === lesson.number)).toBe(false);
  });

  it("has two to four challenges in every active lesson", () => {
    for (const lesson of PRACTICE_LESSONS.filter((l) => l.status === "ACTIVE")) {
      const count = PRACTICE_CHALLENGES.filter((c) => c.lesson === lesson.number).length;
      expect(count, `lesson ${lesson.number}`).toBeGreaterThanOrEqual(2);
      expect(count, `lesson ${lesson.number}`).toBeLessThanOrEqual(4);
    }
  });

  it("raises difficulty gradually: lessons never get easier than the lesson before's easiest level", () => {
    const rank = { BEGINNER: 1, EASY: 2, INTERMEDIATE: 3, ADVANCED: 4 } as const;
    const byLesson = new Map<number, number[]>();
    for (const c of PRACTICE_CHALLENGES) byLesson.set(c.lesson, [...(byLesson.get(c.lesson) ?? []), rank[c.difficulty]]);
    const lessons = [...byLesson.keys()].sort((a, b) => a - b);
    for (let i = 1; i < lessons.length; i++) {
      expect(Math.min(...byLesson.get(lessons[i]!)!), `lesson ${lessons[i]}`).toBeGreaterThanOrEqual(Math.min(...byLesson.get(lessons[i - 1]!)!));
    }
    expect(PRACTICE_CHALLENGES.filter((c) => c.lesson <= 2).every((c) => c.difficulty === "BEGINNER")).toBe(true);
  });

  it("only depends on challenges of the same or earlier lessons, and only the first challenge has no prerequisites", () => {
    const lessonOf = new Map(PRACTICE_CHALLENGES.map((c) => [c.code, c.lesson]));
    for (const c of PRACTICE_CHALLENGES) {
      for (const required of c.prerequisites) expect(lessonOf.get(required)!).toBeLessThanOrEqual(c.lesson);
    }
    expect(PRACTICE_CHALLENGES.filter((c) => c.prerequisites.length === 0).map((c) => c.code)).toEqual(["html-first-document"]);
  });

  it("rewards XP by difficulty with positive integers", () => {
    for (const value of Object.values(XP_BY_DIFFICULTY)) expect(Number.isInteger(value) && value > 0).toBe(true);
    expect(XP_BY_DIFFICULTY.BEGINNER).toBeLessThan(XP_BY_DIFFICULTY.EASY);
    expect(XP_BY_DIFFICULTY.EASY).toBeLessThan(XP_BY_DIFFICULTY.INTERMEDIATE);
    expect(XP_BY_DIFFICULTY.INTERMEDIATE).toBeLessThan(XP_BY_DIFFICULTY.ADVANCED);
  });

  it("has a reference solution for every challenge", () => {
    expect(Object.keys(SOLUTIONS).sort()).toEqual(PRACTICE_CHALLENGES.map((c) => c.code).sort());
  });

  describe.each(PRACTICE_CHALLENGES.map((c) => [c.code, c] as const))("%s", (_code, challenge) => {
    const checks = parseChecks(challenge.checks);

    it("accepts the reference solution", () => {
      const results = evaluateSolution(checks, SOLUTIONS[challenge.code]!);
      expect(results.filter((r) => !r.passed)).toEqual([]);
    });

    it("rejects the untouched starter code, with a message for every failed requirement", () => {
      const results = evaluateSolution(checks, { html: challenge.starterHtml, css: challenge.starterCss });
      const failedOwn = results.filter((r) => !r.passed && !STANDARD_IDS.has(r.id));
      expect(failedOwn.length).toBeGreaterThan(0);
      for (const r of results.filter((x) => !x.passed)) expect(r.message?.length ?? 0).toBeGreaterThan(0);
    });

    it("has starter code that is well-formed (the learner never starts from a broken file)", () => {
      const results = evaluateSolution(checks, { html: challenge.starterHtml, css: challenge.starterCss });
      expect(results.filter((r) => STANDARD_IDS.has(r.id) && !r.passed)).toEqual([]);
    });
  });
});
