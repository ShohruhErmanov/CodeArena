import { describe, expect, it } from "vitest";
import { EXPRESS_CHALLENGE_SOURCES, EXPRESS_LESSON_SOURCES, EXPRESS_MATERIALS } from "../../prisma/seed-data/practice/express/index.js";
import { PRACTICE_CHALLENGES, PRACTICE_LESSONS } from "../../prisma/seed-data/practice/index.js";
import { isQuiz, JS_RUNS_CHECK_ID, parseChecks } from "../../src/modules/practice/domain/checks.js";
import { gradeExpressLocally } from "./express-local-runner.js";
import { EXPRESS_SOLUTIONS } from "./practice-express-solutions.js";

const lessons = PRACTICE_LESSONS.filter((lesson) => lesson.track === "EXPRESS");
const challenges = PRACTICE_CHALLENGES.filter((challenge) => lessons.some((lesson) => lesson.number === challenge.lesson));

describe("Express.js curriculum", () => {
  it("has twelve lessons in order, each with content and two to four challenges", () => {
    expect(lessons.map((l) => l.number)).toEqual([74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85]);
    for (const lesson of lessons) {
      const count = challenges.filter((c) => c.lesson === lesson.number).length;
      expect(count).toBeGreaterThanOrEqual(2);
      expect(count).toBeLessThanOrEqual(4);
      for (const locale of ["en", "uz", "ru"] as const) {
        const content = lesson.content?.[locale];
        expect(content?.sections.length ?? 0).toBeGreaterThan(0);
        expect(content?.examples.length ?? 0).toBeGreaterThan(0);
        expect(content?.objectives.length ?? 0).toBeGreaterThan(0);
        expect(content?.recap.length ?? 0).toBeGreaterThan(0);
      }
    }
  });

  it("writes every text in English, Uzbek and Russian, with Uzbek apostrophes as U+02BB/U+02BC", () => {
    const texts: string[] = [];
    const visit = (value: unknown): void => {
      if (value && typeof value === "object" && "en" in value && "uz" in value && "ru" in value) {
        for (const text of [value.en, value.uz, value.ru]) expect(typeof text === "string" && text.trim() !== "").toBe(true);
        texts.push(String(value.uz));
        return;
      }
      if (value && typeof value === "object") Object.values(value).forEach(visit);
    };
    visit(EXPRESS_LESSON_SOURCES);
    visit(EXPRESS_CHALLENGE_SOURCES.map(({ starterJs: _s, ...rest }) => rest));
    visit(EXPRESS_MATERIALS);
    expect(texts.length).toBeGreaterThan(300);
    for (const text of texts) expect(text).not.toMatch(/[og][‘'`]/);
  });

  it("has only code challenges, and ends with a project in four stages", () => {
    expect(challenges.filter((c) => isQuiz(parseChecks(c.checks)))).toEqual([]);
    expect(EXPRESS_CHALLENGE_SOURCES.filter((c) => c.kind === "PROJECT").map((c) => c.lesson)).toEqual([85, 85, 85, 85]);
  });

  it("opens one after another, starting without a prerequisite", () => {
    expect(challenges[0]!.code).toBe("express-first-server");
    expect(challenges[0]!.prerequisites).toEqual([]);
    for (const challenge of challenges.slice(1)) expect(challenge.prerequisites.length).toBeGreaterThan(0);
  });

  it("keeps the study materials apart, with one checklist item per lesson", () => {
    expect(EXPRESS_MATERIALS.map((m) => m.kind)).toEqual(["OVERVIEW", "TEACHER_GUIDE", "STUDENT_CHECKLIST"]);
    const checklist = EXPRESS_MATERIALS.find((m) => m.kind === "STUDENT_CHECKLIST")!;
    for (const section of checklist.sections) expect(section.checks?.length).toBe(section.items.length);
    const checks = checklist.sections.flatMap((s) => s.checks ?? []);
    expect(checks.map((c) => c.lesson)).toEqual(lessons.map((l) => l.number));
    expect(new Set(checks.map((c) => c.code)).size).toBe(12);
  });

  it("has a reference solution for every challenge", () => {
    expect(Object.keys(EXPRESS_SOLUTIONS).sort()).toEqual(challenges.map((c) => c.code).sort());
  });

  describe.concurrent.each(challenges.map((c) => [c.code, c] as const))("%s", (code, challenge) => {
    const checks = parseChecks(challenge.checks);

    it("accepts the reference solution", async ({ expect }) => {
      const results = await gradeExpressLocally(checks, EXPRESS_SOLUTIONS[code]!);
      expect(results.filter((r) => !r.passed)).toEqual([]);
    }, 60_000);

    it("rejects the starter code with a message for every failure", async ({ expect }) => {
      const results = await gradeExpressLocally(checks, challenge.starterJs!);
      const failed = results.filter((r) => !r.passed);
      expect(failed.length).toBeGreaterThan(0);
      if (challenge.translations?.kind !== "DEBUG") expect(failed.map((r) => r.id)).not.toContain(JS_RUNS_CHECK_ID);
      for (const result of failed) expect(result.message?.length ?? 0).toBeGreaterThan(0);
    }, 60_000);
  });
});
