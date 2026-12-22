import type { Check } from "./checks.js";
import type { CheckOutcome } from "./validator.js";

/** The longest answer kept for one question; longer ones are cut before grading and storing. */
export const QUIZ_ANSWER_MAX = 500;
/** More answers than any quiz has questions. */
export const QUIZ_ANSWERS_MAX = 40;

/** English, translated by practice-i18n.ts. */
export const NO_ANSWER = "No answer given.";

export class QuizAnswersError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuizAnswersError";
  }
}

/**
 * Validates untrusted answers: an object of question id → string, nothing else. Unknown ids
 * are dropped (an old tab may send them); values are trimmed and cut to QUIZ_ANSWER_MAX.
 */
export function parseAnswers(raw: unknown, checks: readonly Check[]): Record<string, string> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new QuizAnswersError("answers must be an object");
  const entries = Object.entries(raw);
  if (entries.length > QUIZ_ANSWERS_MAX) throw new QuizAnswersError("too many answers");
  const ids = new Set(checks.map((check) => check.id));
  const answers: Record<string, string> = {};
  for (const [id, value] of entries) {
    if (typeof value !== "string") throw new QuizAnswersError("every answer must be text");
    // eslint-disable-next-line no-control-regex -- PostgreSQL text cannot store U+0000.
    if (/\u0000/.test(value)) throw new QuizAnswersError("answers must not contain NUL characters");
    if (ids.has(id)) answers[id] = value.trim().slice(0, QUIZ_ANSWER_MAX);
  }
  return answers;
}

/** Spaces collapsed, ends trimmed: "npm  init -y " and "npm init -y" are the same answer. */
const normalize = (text: string): string => text.replace(/\s+/g, " ").trim();

function judge(check: Check, answer: string | undefined): string | null {
  if (answer === undefined || answer === "") return NO_ANSWER;
  if (check.type === "choice") return Number(answer) === check.answer && /^\d+$/.test(answer) ? null : check.hint;
  if (check.type === "answer") {
    const given = normalize(answer);
    return check.accept.some((pattern) => new RegExp(`^(?:${pattern})$`, "i").test(given)) ? null : check.hint;
  }
  return check.hint;
}

/** Grades a quiz in the API: nothing is executed. A wrong answer gets the question's hint. */
export function gradeQuiz(checks: readonly Check[], answers: Readonly<Record<string, string>>): CheckOutcome[] {
  return checks.map((check) => {
    const message = judge(check, answers[check.id]);
    return message === null ? { id: check.id, label: check.label, passed: true } : { id: check.id, label: check.label, passed: false, message };
  });
}
