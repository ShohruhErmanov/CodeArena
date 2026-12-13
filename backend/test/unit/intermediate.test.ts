import { describe, expect, it } from "vitest";
import { CATEGORIES, ASSESSMENTS, LEVEL_RULES } from "../../prisma/seed-data/skills.js";
import { INTERMEDIATE_ADDITIONS } from "../../prisma/seed-data/intermediate.js";
import { scoreMultipleChoice, scorePractical } from "../../src/modules/skills/domain/scoring.js";
import { validatePractical, validateQuestion } from "../../src/modules/skills/domain/content.js";

const catalog = {
  frontend: ["html-css", "javascript"],
  backend: ["nodejs", "rest-api-design"],
  database: ["sql-fundamentals", "data-modeling"],
  devops: ["git-workflow", "containers"],
  cybersecurity: ["web-security-fundamentals", "secure-authentication"],
  algorithms: ["data-structures", "problem-solving"],
};

describe("Intermediate assessment coverage", () => {
  it("retains the original three challenges and adds the other nine targets once", () => {
    const oldSkills = ["javascript", "data-structures", "problem-solving"];
    const additions = Object.values(catalog).flat().filter((skill) => !oldSkills.includes(skill));
    expect(INTERMEDIATE_ADDITIONS.map((a) => a.code).sort()).toEqual(additions.map((s) => s + "-intermediate").sort());
    expect(ASSESSMENTS.filter((a) => "skill" in a.target && a.target.level === "INTERMEDIATE")).toHaveLength(12);
    expect(oldSkills.map((s) => ASSESSMENTS.find((a) => a.code === s + "-intermediate")?.practical?.functionName))
      .toEqual(["groupBy", "isBalanced", "twoSum"]);
  });

  it("maps every Intermediate target to its expected skill and category", () => {
    for (const [category, skills] of Object.entries(catalog)) {
      expect(CATEGORIES.find((c) => c.code === category)?.skills.map((s) => s.code).sort()).toEqual([...skills].sort());
      for (const skill of skills) {
        const assessment = ASSESSMENTS.find((a) => a.code === skill + "-intermediate");
        expect(assessment?.target).toEqual({ skill, level: "INTERMEDIATE" });
      }
    }
  });

  it("preserves the approval and evidence gates", () => {
    expect(LEVEL_RULES.BEGINNER.requiresMentorReview).toBe(false);
    for (const level of ["INTERMEDIATE", "ADVANCED", "EXPERT"] as const) {
      expect(LEVEL_RULES[level]).toMatchObject({ requiresMentorReview: true, requiresEvidence: level !== "INTERMEDIATE" });
    }
  });

  for (const assessment of INTERMEDIATE_ADDITIONS) {
    it("validates content and the exact passing boundary for " + assessment.code, () => {
      expect(assessment.maxAttemptsPerDay).toBe(3);
      if (assessment.practical) {
        const practical = assessment.practical;
        validatePractical(practical);
        expect(assessment.code).toBe("nodejs-intermediate");
        expect(practical.tests).toHaveLength(10);
        expect(practical.tests.filter((t) => t.hidden)).toHaveLength(8);
        expect(new Set(practical.tests.map((t) => JSON.stringify(t.input))).size).toBe(10);
        const score = (n: number) => scorePractical(practical.tests.map((t, i) => ({ ...t, passed: i < n })), assessment.passingScore);
        expect(score(7)).toMatchObject({ score: 70, passed: false });
        expect(score(8)).toMatchObject({ score: 80, passed: true });
        return;
      }
      const questions = assessment.questions!;
      expect(questions).toHaveLength(4);
      expect(new Set(questions.map((q) => q.prompt)).size).toBe(4);
      const keys = questions.map((q, i) => {
        validateQuestion(q);
        expect(q.difficulty).toBe("INTERMEDIATE");
        expect(q.explanation?.trim()).toBeTruthy();
        expect(new Set(q.options.map((o) => o.text)).size).toBe(3);
        return { id: i + 1, points: q.points!, multiple: false, optionIds: q.options.map((o) => o.id), correctOptionIds: q.correctOptionIds };
      });
      const score = (n: number) => scoreMultipleChoice(keys,
        keys.slice(0, n).map((k) => ({ questionId: k.id, optionIds: k.correctOptionIds })), assessment.passingScore);
      expect(score(2)).toMatchObject({ score: 50, passed: false });
      expect(score(3)).toMatchObject({ score: 75, passed: true });
    });
  }
});
