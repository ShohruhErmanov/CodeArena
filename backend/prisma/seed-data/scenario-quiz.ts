import type { QuestionContent } from "../../src/modules/skills/domain/content.js";
import type { SeedAssessment } from "./skills.js";

type Item = [prompt: string, options: [string, string, string], key: "a" | "b" | "c", explanation: string];

export function exam(skill: string, level: "INTERMEDIATE" | "ADVANCED" | "EXPERT", title: string, items: Item[]): SeedAssessment {
  const questions = items.map(([prompt, choices, key, explanation]): QuestionContent => ({
    prompt, options: choices.map((text, index) => ({ id: "abc"[index]!, text })),
    correctOptionIds: [key], explanation, difficulty: level, points: 1,
  }));
  return { code: skill + "-" + level.toLowerCase(), target: { skill, level }, title, questions,
    instructions: level === "INTERMEDIATE"
      ? "Choose one answer per scenario. Each decision is worth one point. At least three of four must be correct. A mentor reviews your passing attempt."
      : "Choose one answer for each engineering decision. Consider all constraints in the scenario.",
    passingScore: 75, timeLimitSeconds: level === "INTERMEDIATE" ? 900 : 1200, maxAttemptsPerDay: 3 };
}
