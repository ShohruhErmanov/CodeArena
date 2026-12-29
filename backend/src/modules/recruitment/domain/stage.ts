import { HINT_COST, QUESTIONS, SUBMISSIONS_PER_PART } from "../../../config/recruitment.js";
import type { Locale } from "../../../common/i18n/locale.js";
import type { EmploymentLevel, HiringStage, VacancyRole } from "../../../generated/prisma/enums.js";
import { inLocale } from "../../companies/text.js";
import { findQuestion, findTask, publicPart, hardQuestions, publicQuestion, questionsFor, tasksFor } from "../content/index.js";
import type { Question } from "../content/types.js";
import { draw } from "./draw.js";
import { bySkill } from "./feedback.js";
import { pairingScore, percent, pointsFor, type Answer } from "./scoring.js";

/** What stands in `application_stages.evidence`. */
export interface QuestionEvidence { type: "questions"; questions: string[]; answers?: Record<string, Answer>; points?: Record<string, number> }
export interface Submission { at: string; code: string; passed: string[]; score: number }
export interface TaskEvidence { type: "task"; task: string; part: number; parts: { submissions: Submission[]; hint: boolean }[] }
export type Evidence = QuestionEvidence | TaskEvidence;

export const isTaskStage = (kind: HiringStage): boolean => kind === "ASSESSMENT" || kind === "PAIRING";
const known = (codes: readonly string[]): Question[] => codes.flatMap((code) => findQuestion(code) ?? []);

/** Draws the questions or the task of a stage. `met`: codes from the player's earlier applications. */
export function begin(kind: HiringStage, { role, level }: { role: VacancyRole; level: EmploymentLevel }, applicationId: string, met: ReadonlySet<string>, assessment: string | null): Evidence {
  const seed = `${applicationId}:${kind}`;
  if (isTaskStage(kind)) {
    const [task] = draw(tasksFor(role, kind === "PAIRING" ? "PAIRING" : "ASSESSMENT"), 1, seed, met);
    return { type: "task", task: task!.code, part: 0, parts: task!.parts.map(() => ({ submissions: [], hint: false })) };
  }
  const count = kind === "SCREENING" ? QUESTIONS.screening : kind === "FINAL_INTERVIEW" ? QUESTIONS.final : QUESTIONS.technical;
  // Above Junior half of the technical talk is about what goes wrong in larger work.
  const hard = kind === "TECHNICAL_INTERVIEW" && level !== "JUNIOR" ? draw(hardQuestions(role), QUESTIONS.hard, seed, met) : [];
  const questions = [...draw(questionsFor(kind, role), count - hard.length, seed, met), ...hard].map((q) => q.code);
  // The talk ends with the player's own code.
  const own = kind === "TECHNICAL_INTERVIEW" && assessment ? (findTask(assessment)?.explain ?? []) : [];
  return { type: "questions", questions: [...questions, ...own.map((q) => q.code)] };
}

/** Codes a stage has shown, for later draws. */
export const shown = (evidence: Evidence | null): string[] => (evidence === null ? [] : evidence.type === "task" ? [evidence.task] : evidence.questions);

export function answerAll(evidence: QuestionEvidence, answers: Record<string, Answer>): { evidence: QuestionEvidence; score: number } {
  const points = Object.fromEntries(known(evidence.questions).map((q) => [q.code, pointsFor(q, answers[q.code]!)]));
  return { evidence: { ...evidence, answers, points }, score: percent(Object.values(points)) };
}

export const bestOf = (submissions: readonly Submission[]): Submission | undefined => submissions.reduce<Submission | undefined>((best, s) => (best && best.score > s.score ? best : s), undefined);

export function taskScore(kind: HiringStage, { parts }: TaskEvidence): number {
  const scores = parts.map((p) => bestOf(p.submissions)?.score ?? 0);
  return pairingScore(scores, kind === "PAIRING" ? parts.filter((p) => p.hint).length : 0);
}

/** The questions or the task as the player sees them. */
export function currentView(kind: HiringStage, evidence: Evidence, locale: Locale) {
  if (evidence.type === "questions") return { type: evidence.type, questions: known(evidence.questions).map((q) => publicQuestion(q, locale)) };
  const task = findTask(evidence.task)!;
  const part = task.parts[evidence.part]!;
  const { submissions, hint } = evidence.parts[evidence.part]!;
  const before = kind === "PAIRING" && evidence.part > 0 ? bestOf(evidence.parts[evidence.part - 1]!.submissions)?.code : undefined;
  const view = publicPart(part, locale);
  return {
    type: evidence.type,
    title: inLocale(task.title, locale),
    intro: inLocale(task.intro, locale),
    part: evidence.part,
    parts: task.parts.map((p) => inLocale(p.title, locale)),
    current: { ...view, starter: before === undefined ? view.starter : `${before.trimEnd()}\n\n${view.starter}` },
    submissions,
    left: SUBMISSIONS_PER_PART - submissions.length,
    hint: hint && part.hint ? inLocale(part.hint, locale) : null,
    hintCost: part.hint ? HINT_COST : null,
  };
}

/** What a finished stage tells about itself. */
export function summaryOf(evidence: Evidence | null, locale: Locale) {
  if (evidence === null) return {};
  if (evidence.type === "questions") return { skills: bySkill(known(evidence.questions), evidence.points ?? {}) };
  const task = findTask(evidence.task);
  return {
    task: task ? inLocale(task.title, locale) : evidence.task,
    parts: evidence.parts.map((p, i) => {
      const passed = new Set(bestOf(p.submissions)?.passed);
      return { score: bestOf(p.submissions)?.score ?? 0, hint: p.hint, requirements: (task?.parts[i]?.checks ?? []).map((c) => ({ label: inLocale(c.label, locale), passed: passed.has(c.id) })) };
    }),
  };
}

export const questionsOf = (evidence: QuestionEvidence): Question[] => known(evidence.questions);
