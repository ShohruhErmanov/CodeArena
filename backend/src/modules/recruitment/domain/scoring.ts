import { DECISION, HINT_COST, WEIGHTS, type Part } from "../../../config/recruitment.js";
import type { HiringStage, VacancyKind } from "../../../generated/prisma/enums.js";
import type { Question } from "../content/types.js";

/** An answer: the index of an option or line, or the order of the items. */
export type Answer = number | number[];

/** The answer fits the question at all: otherwise the request is refused, not scored. */
export function isAnswerTo({ ask }: Question, answer: unknown): answer is Answer {
  const index = (value: unknown, length: number) => Number.isInteger(value) && (value as number) >= 0 && (value as number) < length;
  if (ask.type === "order") return Array.isArray(answer) && answer.length === ask.items.length && new Set(answer).size === answer.length && answer.every((i) => index(i, ask.items.length));
  if (ask.type === "line") return index(answer, ask.code.split("\n").length);
  return index(answer, ask.options.length);
}

/** From 0 to 1. */
export function pointsFor({ ask }: Question, answer: Answer): number {
  switch (ask.type) {
    case "choose":
      return answer === ask.answer ? 1 : 0;
    case "say":
      return (ask.options[answer as number]?.points ?? 0) / 2;
    case "line":
      return ask.answer.includes(answer as number) ? 1 : 0;
    case "order":
      // Half of the items at their place is half an answer.
      return ask.answer.filter((item, i) => (answer as number[])[i] === item).length / ask.answer.length;
  }
}

export const percent = (points: readonly number[]): number => (points.length === 0 ? 0 : Math.round((100 * points.reduce((a, b) => a + b, 0)) / points.length));

export const pairingScore = (steps: readonly number[], hints: number): number => Math.max(0, Math.round(steps.reduce((a, b) => a + b, 0) / steps.length) - hints * HINT_COST);

export const partOf = (kind: HiringStage): Part => (kind === "SCREENING" ? "screening" : kind === "ASSESSMENT" ? "assessment" : kind === "PAIRING" ? "pairing" : "interview");

export type Result = "JOB" | "INTERNSHIP" | "IMPROVE" | "REJECTED";
export interface Decision {
  result: Result;
  total: number;
  parts: { part: Part; score: number; weight: number }[];
  weak: Part[];
}

/** The decision after the last stage: always the same for the same scores. */
export function decide(stages: readonly { kind: HiringStage; score: number }[], kind: VacancyKind, internshipOpen: boolean): Decision {
  const names = [...new Set(stages.map((s) => partOf(s.kind)))];
  const whole = names.reduce((sum, name) => sum + WEIGHTS[name], 0);
  const parts = names.map((part) => {
    const scores = stages.filter((s) => partOf(s.kind) === part).map((s) => s.score);
    return { part, score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length), weight: WEIGHTS[part] / whole };
  });
  const total = Math.round(parts.reduce((sum, p) => sum + p.score * p.weight, 0));
  const weak = parts.filter((p) => p.score < DECISION.weak).map((p) => p.part);
  return { result: resultOf(total, weak.length, kind, internshipOpen), total, parts: parts.map((p) => ({ ...p, weight: Math.round(p.weight * 100) })), weak };
}

function resultOf(total: number, weak: number, kind: VacancyKind, internshipOpen: boolean): Result {
  if (total < DECISION.internship) return "REJECTED";
  if (kind === "JOB" && total >= DECISION.offer && weak === 0) return "JOB";
  if (weak <= 1 && (kind === "INTERNSHIP" || internshipOpen)) return "INTERNSHIP";
  return "IMPROVE";
}
