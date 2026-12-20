import { describe, expect, it } from "vitest";
import { PRACTICE_CHALLENGES, PRACTICE_LESSONS } from "../../prisma/seed-data/practice/index.js";
import { JS_RUNS_CHECK_ID, parseChecks } from "../../src/modules/practice/domain/checks.js";
import { REACT_SOLUTIONS } from "./practice-react-solutions.js";
import { gradeReactLocally } from "./react-local-runner.js";

const lessons = PRACTICE_LESSONS.filter((lesson) => lesson.track === "REACT");
const challenges = PRACTICE_CHALLENGES.filter((challenge) => lessons.some((lesson) => lesson.number === challenge.lesson));

describe("React curriculum", () => {
  it("has twenty active lessons after the JavaScript ones, each with its presentation", () => {
    expect(lessons.map((l) => l.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 42));
    for (const lesson of lessons) {
      expect(lesson.status).toBe("ACTIVE");
      expect(lesson.materialUrl).toMatch(/^https:\/\/canva\.link\/[a-z0-9]+$/);
    }
    // The two Task Manager lessons share one presentation; every other lesson has its own.
    expect(lessons[13]!.materialUrl).toBe(lessons[14]!.materialUrl);
    expect(new Set(lessons.map((l) => l.materialUrl)).size).toBe(19);
  });

  it("has at least two challenges per lesson, and three or four in the project lessons", () => {
    for (const lesson of lessons) {
      const count = challenges.filter((c) => c.lesson === lesson.number).length;
      expect(count, `lesson ${lesson.number}`).toBeGreaterThanOrEqual(lesson.number >= 55 ? 3 : 2);
      expect(count, `lesson ${lesson.number}`).toBeLessThanOrEqual(4);
    }
  });

  it("uses react- codes and repeats no title or instructions", () => {
    expect(challenges.every((c) => c.code.startsWith("react-"))).toBe(true);
    expect(new Set(challenges.map((c) => c.title)).size).toBe(challenges.length);
    expect(new Set(challenges.map((c) => c.instructions)).size).toBe(challenges.length);
  });

  it("has a reference solution for every challenge", () => {
    expect(Object.keys(REACT_SOLUTIONS).sort()).toEqual(challenges.map((c) => c.code).sort());
  });

  describe.concurrent.each(challenges.map((c) => [c.code, c] as const))("%s", (_code, challenge) => {
    const checks = parseChecks(challenge.checks);
    const html = challenge.starterHtml;

    it("accepts the reference solution", async ({ expect }) => {
      const results = await gradeReactLocally(checks, { code: REACT_SOLUTIONS[challenge.code]!, html });
      expect(results.filter((r) => !r.passed)).toEqual([]);
    }, 60_000);

    it("rejects the starter code, which runs without errors, with a message for every failure", async ({ expect }) => {
      const results = await gradeReactLocally(checks, { code: challenge.starterJs!, html });
      const failed = results.filter((r) => !r.passed);
      expect(failed.length).toBeGreaterThan(0);
      expect(failed.map((r) => r.id)).not.toContain(JS_RUNS_CHECK_ID);
      for (const result of failed) expect(result.message?.length ?? 0).toBeGreaterThan(0);
    }, 60_000);
  });
});
