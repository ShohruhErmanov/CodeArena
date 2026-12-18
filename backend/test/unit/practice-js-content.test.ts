import { describe, expect, it } from "vitest";
import { PRACTICE_CHALLENGES, PRACTICE_LESSONS } from "../../prisma/seed-data/practice/index.js";
import { JS_RUNS_CHECK_ID, parseChecks } from "../../src/modules/practice/domain/checks.js";
import { gradeLocally } from "./js-local-runner.js";
import { JS_SOLUTIONS } from "./practice-js-solutions.js";

const lessons = PRACTICE_LESSONS.filter((lesson) => lesson.track === "JAVASCRIPT");
const challenges = PRACTICE_CHALLENGES.filter((challenge) => lessons.some((lesson) => lesson.number === challenge.lesson));

describe("JavaScript curriculum", () => {
  it("has a reference solution for every challenge", () => {
    expect(Object.keys(JS_SOLUTIONS).sort()).toEqual(challenges.map((c) => c.code).sort());
  });

  describe.concurrent.each(challenges.map((c) => [c.code, c] as const))("%s", (_code, challenge) => {
    const checks = parseChecks(challenge.checks);
    const html = challenge.starterHtml === "" ? null : challenge.starterHtml;

    it("accepts the reference solution", async ({ expect }) => {
      const results = await gradeLocally(checks, { code: JS_SOLUTIONS[challenge.code]!, html });
      expect(results.filter((r) => !r.passed)).toEqual([]);
    }, 30_000);

    it("rejects the starter code, which runs without errors, with a message for every failure", async ({ expect }) => {
      const results = await gradeLocally(checks, { code: challenge.starterJs!, html });
      const failed = results.filter((r) => !r.passed);
      expect(failed.length).toBeGreaterThan(0);
      expect(failed.map((r) => r.id)).not.toContain(JS_RUNS_CHECK_ID);
      for (const result of failed) expect(result.message?.length ?? 0).toBeGreaterThan(0);
    }, 30_000);
  });
});
