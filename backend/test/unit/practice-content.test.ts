import { describe, expect, it } from "vitest";
import { PRACTICE_CHALLENGES, PRACTICE_LESSONS, validatePracticeContent, XP_BY_DIFFICULTY } from "../../prisma/seed-data/practice/index.js";
import { parseChecks, STANDARD_CHECKS } from "../../src/modules/practice/domain/checks.js";
import { evaluateSolution } from "../../src/modules/practice/domain/validator.js";
import { SOLUTIONS } from "./practice-solutions.js";

const TRACK_OF = new Map(PRACTICE_LESSONS.map((lesson) => [lesson.number, lesson.track]));
/** Five independent subjects: HTML and CSS (with Git), JavaScript, React, Backend (Node.js) and Express.js. */
const SUBJECTS = ["MARKUP", "JAVASCRIPT", "REACT", "BACKEND", "EXPRESS"] as const;
const subjectOf = (lesson: number): (typeof SUBJECTS)[number] => {
  const track = TRACK_OF.get(lesson);
  return track === "JAVASCRIPT" || track === "REACT" || track === "BACKEND" || track === "EXPRESS" ? track : "MARKUP";
};
/** The others need a sandbox harness or are quizzes: practice-js-, practice-react-, practice-node- and practice-express-content.test.ts. */
const MARKUP_CHALLENGES = PRACTICE_CHALLENGES.filter((c) => subjectOf(c.lesson) === "MARKUP");
const STANDARD_IDS = new Set(STANDARD_CHECKS.map((c) => c.id));

describe("practice curriculum content", () => {
  // Parses every challenge: several seconds on a busy machine.
  it("passes content validation (codes, lessons, prerequisites, checks, selectors, sizes)", { timeout: 30_000 }, () => {
    expect(() => validatePracticeContent()).not.toThrow();
  });

  it("covers lessons 1–85 in order, with documented placeholders for 12, 13, 22 and 23", () => {
    expect(PRACTICE_LESSONS.map((l) => l.number)).toEqual(Array.from({ length: 85 }, (_, i) => i + 1));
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

  it("keeps the eighteen JavaScript lessons together, after the HTML, CSS and Git ones", () => {
    const scripted = PRACTICE_LESSONS.filter((l) => l.track === "JAVASCRIPT");
    expect(scripted.map((l) => l.number)).toEqual(Array.from({ length: 18 }, (_, i) => i + 24));
    expect(scripted.every((l) => l.status === "ACTIVE")).toBe(true);
  });

  it("has two to four challenges in every active lesson, and seven in the backend's first", () => {
    for (const lesson of PRACTICE_LESSONS.filter((l) => l.status === "ACTIVE")) {
      const count = PRACTICE_CHALLENGES.filter((c) => c.lesson === lesson.number).length;
      // Lesson 62 starts the backend track with five small beginner tasks before its two regular ones.
      if (lesson.number === 62) {
        expect(count).toBe(7);
        continue;
      }
      expect(count, `lesson ${lesson.number}`).toBeGreaterThanOrEqual(2);
      expect(count, `lesson ${lesson.number}`).toBeLessThanOrEqual(4);
    }
  });

  it("raises difficulty gradually: lessons never get easier than the lesson before's easiest level", () => {
    const rank = { BEGINNER: 1, EASY: 2, INTERMEDIATE: 3, ADVANCED: 4 } as const;
    const byLesson = new Map<number, number[]>();
    for (const c of PRACTICE_CHALLENGES) byLesson.set(c.lesson, [...(byLesson.get(c.lesson) ?? []), rank[c.difficulty]]);
    // JavaScript, React, Backend and Express are new subjects: their own scales start again at BEGINNER.
    for (const subject of SUBJECTS) {
      const lessons = [...byLesson.keys()].filter((number) => subjectOf(number) === subject).sort((a, b) => a - b);
      for (let i = 1; i < lessons.length; i++) {
        expect(Math.min(...byLesson.get(lessons[i]!)!), `lesson ${lessons[i]}`).toBeGreaterThanOrEqual(Math.min(...byLesson.get(lessons[i - 1]!)!));
      }
    }
    expect(PRACTICE_CHALLENGES.filter((c) => c.lesson <= 2).every((c) => c.difficulty === "BEGINNER")).toBe(true);
  });

  it("only depends on challenges of the same or earlier lessons, and starts with one open challenge per path", () => {
    const lessonOf = new Map(PRACTICE_CHALLENGES.map((c) => [c.code, c.lesson]));
    for (const c of PRACTICE_CHALLENGES) {
      for (const required of c.prerequisites) expect(lessonOf.get(required)!).toBeLessThanOrEqual(c.lesson);
    }
    expect(PRACTICE_CHALLENGES.filter((c) => c.prerequisites.length === 0).map((c) => c.code)).toEqual(["html-first-document", "js-first-output", "react-first-component", "node-hello-print", "express-first-server"]);
  });

  it("keeps HTML/CSS, JavaScript, React, Backend and Express independent of each other", () => {
    const subjects = new Map(PRACTICE_CHALLENGES.map((c) => [c.code, subjectOf(c.lesson)]));
    for (const c of PRACTICE_CHALLENGES) for (const required of c.prerequisites) expect(subjects.get(required), `${c.code} requires ${required}`).toBe(subjects.get(c.code));
  });

  it("can be completed from its five open challenges, one unlock at a time", () => {
    const done = new Set<string>();
    for (let opened = true; opened; ) {
      const next = PRACTICE_CHALLENGES.filter((c) => !done.has(c.code) && c.prerequisites.every((p) => done.has(p)));
      next.forEach((c) => done.add(c.code));
      opened = next.length > 0;
    }
    expect(done.size).toBe(PRACTICE_CHALLENGES.length);
  });

  it("rewards XP by difficulty with positive integers", () => {
    for (const value of Object.values(XP_BY_DIFFICULTY)) expect(Number.isInteger(value) && value > 0).toBe(true);
    expect(XP_BY_DIFFICULTY.BEGINNER).toBeLessThan(XP_BY_DIFFICULTY.EASY);
    expect(XP_BY_DIFFICULTY.EASY).toBeLessThan(XP_BY_DIFFICULTY.INTERMEDIATE);
    expect(XP_BY_DIFFICULTY.INTERMEDIATE).toBeLessThan(XP_BY_DIFFICULTY.ADVANCED);
  });

  it("has a reference solution for every challenge", () => {
    expect(Object.keys(SOLUTIONS).sort()).toEqual(MARKUP_CHALLENGES.map((c) => c.code).sort());
  });

  describe.each(MARKUP_CHALLENGES.map((c) => [c.code, c] as const))("%s", (_code, challenge) => {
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
