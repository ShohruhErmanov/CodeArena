import { describe, expect, it } from "vitest";
import { assessLevelEligibility, type EligibilityInput } from "../../src/modules/skills/domain/eligibility.js";
import { ContentError, validatePractical, validateQuestion } from "../../src/modules/skills/domain/content.js";
import { levelFromRank, levelRank, SKILL_LEVELS } from "../../src/modules/skills/domain/levels.js";
import { AnswerValidationError, scoreMultipleChoice, scorePractical, type QuestionKey } from "../../src/modules/skills/domain/scoring.js";
import { ASSESSMENTS, CATEGORIES } from "../../prisma/seed-data/skills.js";

const keys: QuestionKey[] = [
  { id: 1, points: 1, multiple: false, optionIds: ["a", "b", "c"], correctOptionIds: ["b"] },
  { id: 2, points: 1, multiple: true, optionIds: ["a", "b", "c", "d"], correctOptionIds: ["a", "c"] },
  { id: 3, points: 2, multiple: false, optionIds: ["a", "b"], correctOptionIds: ["a"] },
];

describe("levels", () => {
  it("orders Beginner < Intermediate < Advanced < Expert as 1–4", () => {
    expect(SKILL_LEVELS.map(levelRank)).toEqual([1, 2, 3, 4]);
    expect(levelFromRank(4)).toBe("EXPERT");
    expect(levelFromRank(5)).toBeNull();
  });
});

describe("scoreMultipleChoice", () => {
  it("scores a perfect submission 100 and passes", () => {
    const r = scoreMultipleChoice(keys, [{ questionId: 1, optionIds: ["b"] }, { questionId: 2, optionIds: ["c", "a"] }, { questionId: 3, optionIds: ["a"] }], 80);
    expect(r).toMatchObject({ score: 100, passed: true, earnedPoints: 4, totalPoints: 4 });
  });

  it("weights questions by points and floors the percentage", () => {
    const r = scoreMultipleChoice(keys, [{ questionId: 1, optionIds: ["b"] }, { questionId: 2, optionIds: ["a", "c"] }], 80);
    expect(r).toMatchObject({ score: 50, passed: false, earnedPoints: 2 });
  });

  it("gives no partial credit, so selecting every option never pays", () => {
    const r = scoreMultipleChoice(keys, [{ questionId: 2, optionIds: ["a", "b", "c", "d"] }], 0);
    expect(r.questions.find((q) => q.questionId === 2)?.correct).toBe(false);
    expect(r.questions.find((q) => q.questionId === 2)?.pointsAwarded).toBe(0);
  });

  it("scores unanswered questions as 0", () => {
    expect(scoreMultipleChoice(keys, [], 1)).toMatchObject({ score: 0, passed: false });
  });

  it.each([
    ["an unknown question", [{ questionId: 99, optionIds: ["a"] }]],
    ["an option from another question", [{ questionId: 3, optionIds: ["d"] }]],
    ["a question answered twice", [{ questionId: 1, optionIds: ["b"] }, { questionId: 1, optionIds: ["a"] }]],
    ["a duplicated option", [{ questionId: 2, optionIds: ["a", "a"] }]],
    ["two answers on a single-answer question", [{ questionId: 1, optionIds: ["a", "b"] }]],
  ])("rejects %s as invalid input", (_label, answers) => {
    expect(() => scoreMultipleChoice(keys, answers, 80)).toThrow(AnswerValidationError);
  });
});

describe("scorePractical", () => {
  it("scores the share of passed tests", () => {
    const outcomes = [true, true, true, false, true].map((passed, i) => ({ passed, hidden: i > 1 }));
    expect(scorePractical(outcomes, 80)).toMatchObject({ score: 80, passed: true });
    expect(scorePractical(outcomes.map((o, i) => ({ ...o, passed: i < 3 })), 80)).toMatchObject({ score: 60, passed: false });
  });

  it("never passes an assessment with no tests", () => {
    expect(scorePractical([], 0).passed).toBe(false);
  });
});

const base: EligibilityInput = {
  target: "BEGINNER",
  currentLevel: null,
  prerequisites: [],
  hasPendingReview: false,
  skillActive: true,
  assessmentAvailable: true,
  attemptsInLast24h: 0,
  maxAttemptsPerDay: 3,
};

describe("assessLevelEligibility", () => {
  it("allows Beginner for a new developer", () => {
    expect(assessLevelEligibility(base)).toEqual({ allowed: true, reasons: [] });
  });

  it.each([
    ["skipping a level", { target: "ADVANCED", currentLevel: "BEGINNER" }, "PREVIOUS_LEVEL_REQUIRED"],
    ["a level already held", { target: "BEGINNER", currentLevel: "INTERMEDIATE" }, "ALREADY_VERIFIED"],
    ["a missing prerequisite", { prerequisites: [{ skillName: "SQL", requiredLevel: "BEGINNER", verifiedLevel: null }] }, "PREREQUISITE_MISSING"],
    ["a prerequisite below the required level", { prerequisites: [{ skillName: "SQL", requiredLevel: "INTERMEDIATE", verifiedLevel: "BEGINNER" }] }, "PREREQUISITE_MISSING"],
    ["a pending review", { hasPendingReview: true }, "REVIEW_PENDING"],
    ["an inactive skill", { skillActive: false }, "SKILL_INACTIVE"],
    ["no assessment", { assessmentAvailable: false }, "NO_ASSESSMENT"],
    ["the daily attempt limit", { attemptsInLast24h: 3 }, "DAILY_ATTEMPT_LIMIT"],
  ] as const)("blocks %s", (_label, change, code) => {
    const result = assessLevelEligibility({ ...base, ...change } as EligibilityInput);
    expect(result.allowed).toBe(false);
    expect(result.reasons.map((r) => r.code)).toContain(code);
  });

  it("allows the next level once the previous one is verified and prerequisites hold", () => {
    expect(
      assessLevelEligibility({ ...base, target: "INTERMEDIATE", currentLevel: "BEGINNER", prerequisites: [{ skillName: "SQL", requiredLevel: "BEGINNER", verifiedLevel: "ADVANCED" }] }).allowed,
    ).toBe(true);
  });
});

describe("authored content", () => {
  it("validates every seeded question and practical task", () => {
    for (const assessment of ASSESSMENTS) {
      assessment.questions?.forEach(validateQuestion);
      if (assessment.practical) validatePractical(assessment.practical);
    }
  });

  it("covers the six required categories with skills and prerequisites that exist", () => {
    expect(CATEGORIES.map((c) => c.name)).toEqual([
      "Frontend Development",
      "Backend Development",
      "Database Engineering",
      "DevOps",
      "Cybersecurity",
      "Algorithms & Problem Solving",
    ]);
    const codes = new Set(CATEGORIES.flatMap((c) => c.skills.map((s) => s.code)));
    for (const skill of CATEGORIES.flatMap((c) => c.skills)) for (const p of skill.prerequisites ?? []) expect(codes.has(p.skill)).toBe(true);
    for (const a of ASSESSMENTS) if ("skill" in a.target) expect(codes.has(a.target.skill)).toBe(true);
  });

  it("rejects broken content", () => {
    expect(() => validateQuestion({ prompt: "x", options: [{ id: "a", text: "1" }, { id: "a", text: "2" }], correctOptionIds: ["a"] })).toThrow(ContentError);
    expect(() => validateQuestion({ prompt: "x", options: [{ id: "a", text: "1" }, { id: "b", text: "2" }], correctOptionIds: ["c"] })).toThrow(ContentError);
    expect(() => validateQuestion({ prompt: "x", options: [{ id: "a", text: "1" }, { id: "b", text: "2" }], correctOptionIds: ["a", "b"] })).toThrow(ContentError);
    expect(() => validatePractical({ language: "javascript", functionName: "f", starterCode: "", tests: [{ input: [1], expected: 1, hidden: true }, { input: [2], expected: 2, hidden: true }] })).toThrow(/visible/);
    expect(() => validatePractical({ language: "javascript", functionName: "1bad", starterCode: "", tests: [] })).toThrow(ContentError);
  });
});
