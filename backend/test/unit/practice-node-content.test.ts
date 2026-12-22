import { describe, expect, it } from "vitest";
import { BACKEND_CHALLENGE_SOURCES, BACKEND_LESSON_SOURCES, BACKEND_MATERIALS } from "../../prisma/seed-data/practice/backend/index.js";
import { PRACTICE_CHALLENGES, PRACTICE_LESSONS } from "../../prisma/seed-data/practice/index.js";
import { isQuiz, JS_RUNS_CHECK_ID, parseChecks } from "../../src/modules/practice/domain/checks.js";
import { gradeQuiz } from "../../src/modules/practice/domain/quiz.js";
import { gradeNodeLocally } from "./node-local-runner.js";
import { NODE_SOLUTIONS, QUIZ_ANSWERS } from "./practice-node-solutions.js";

const lessons = PRACTICE_LESSONS.filter((lesson) => lesson.track === "BACKEND");
const challenges = PRACTICE_CHALLENGES.filter((challenge) => lessons.some((lesson) => lesson.number === challenge.lesson));
const quizzes = challenges.filter((c) => isQuiz(parseChecks(c.checks)));
const programs = challenges.filter((c) => !quizzes.includes(c));

describe("Backend (Node.js) curriculum", () => {
  it("has the twelve lessons of month 1, in order, each with challenges and study content", () => {
    expect(lessons.map((l) => l.number)).toEqual([62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73]);
    for (const lesson of lessons) {
      expect(challenges.some((c) => c.lesson === lesson.number)).toBe(true);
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
        const l = value as { en: unknown; uz: unknown; ru: unknown };
        for (const text of [l.en, l.uz, l.ru]) expect(typeof text === "string" && text.trim() !== "").toBe(true);
        texts.push(String(l.uz));
        return;
      }
      if (value && typeof value === "object") Object.values(value).forEach(visit);
    };
    visit(BACKEND_LESSON_SOURCES);
    visit(BACKEND_CHALLENGE_SOURCES.map(({ starterJs: _s, ...rest }) => rest));
    visit(BACKEND_MATERIALS);
    expect(texts.length).toBeGreaterThan(300);
    // o‘/g‘ written with a straight or typographic quote instead of ʻ.
    for (const text of texts) expect(text).not.toMatch(/[og][‘'`]/);
  });

  it("covers every challenge kind and keeps three study materials apart from the challenges", () => {
    expect(new Set(BACKEND_CHALLENGE_SOURCES.map((c) => c.kind))).toEqual(new Set(["QUIZ", "CODE", "DEBUG", "PROJECT", "TERMINAL"]));
    expect(BACKEND_MATERIALS.map((m) => m.kind).sort()).toEqual(["OVERVIEW", "STUDENT_CHECKLIST", "TEACHER_GUIDE"].sort());
  });

  it("unlocks lesson by lesson, starting without any frontend prerequisite", () => {
    const first = challenges[0]!;
    expect(first.lesson).toBe(62);
    expect(first.prerequisites).toEqual([]);
    for (const challenge of challenges.slice(1)) expect(challenge.prerequisites.length).toBeGreaterThan(0);
  });

  it("has a reference answer for every challenge", () => {
    expect(Object.keys(QUIZ_ANSWERS).sort()).toEqual(quizzes.map((c) => c.code).sort());
    expect(Object.keys(NODE_SOLUTIONS).sort()).toEqual(programs.map((c) => c.code).sort());
  });

  describe.each(quizzes.map((c) => [c.code, c] as const))("quiz %s", (code, challenge) => {
    const checks = parseChecks(challenge.checks);
    it("accepts the right answers and explains every wrong one", () => {
      expect(gradeQuiz(checks, QUIZ_ANSWERS[code]!).filter((r) => !r.passed)).toEqual([]);
      const wrong = gradeQuiz(checks, {});
      expect(wrong.every((r) => !r.passed && (r.message?.length ?? 0) > 0)).toBe(true);
    });
  });

  describe.concurrent.each(programs.map((c) => [c.code, c] as const))("%s", (code, challenge) => {
    const checks = parseChecks(challenge.checks);

    it("accepts the reference solution", async ({ expect }) => {
      const results = await gradeNodeLocally(checks, NODE_SOLUTIONS[code]!);
      expect(results.filter((r) => !r.passed)).toEqual([]);
    }, 30_000);

    it("rejects the starter code with a message for every failure", async ({ expect }) => {
      const results = await gradeNodeLocally(checks, challenge.starterJs!);
      const failed = results.filter((r) => !r.passed);
      expect(failed.length).toBeGreaterThan(0);
      // Only a debugging task may hand out code that crashes: finding the crash is the task.
      if (challenge.translations?.kind !== "DEBUG") expect(failed.map((r) => r.id)).not.toContain(JS_RUNS_CHECK_ID);
      for (const result of failed) expect(result.message?.length ?? 0).toBeGreaterThan(0);
    }, 30_000);
  });
});
