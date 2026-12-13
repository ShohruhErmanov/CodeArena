/**
 * Server-side scoring. Pure functions over data loaded from the database: the
 * client sends only selected option ids or source code, never correctness or scores.
 */

export interface QuestionKey {
  id: number;
  points: number;
  multiple: boolean;
  optionIds: readonly string[];
  correctOptionIds: readonly string[];
}

export interface SubmittedAnswer {
  questionId: number;
  optionIds: readonly string[];
}

export interface QuestionResult {
  questionId: number;
  correct: boolean;
  pointsAwarded: number;
  pointsPossible: number;
}

export interface ScoreResult {
  score: number;
  passed: boolean;
  earnedPoints: number;
  totalPoints: number;
  questions: QuestionResult[];
}

export class AnswerValidationError extends Error {}

/**
 * Multiple choice: a question earns its points only when the selected set equals
 * the correct set exactly (no partial credit, so "select everything" never pays).
 * Unanswered questions score 0. Unknown questions, unknown options, duplicates or
 * several options on a single-answer question are rejected as invalid input.
 */
export function scoreMultipleChoice(keys: readonly QuestionKey[], answers: readonly SubmittedAnswer[], passingScore: number): ScoreResult {
  const byId = new Map(keys.map((k) => [k.id, k]));
  const seen = new Set<number>();
  for (const answer of answers) {
    const key = byId.get(answer.questionId);
    if (!key) throw new AnswerValidationError(`Question ${answer.questionId} is not part of this assessment`);
    if (seen.has(answer.questionId)) throw new AnswerValidationError(`Question ${answer.questionId} was answered twice`);
    seen.add(answer.questionId);
    if (new Set(answer.optionIds).size !== answer.optionIds.length) throw new AnswerValidationError(`Duplicate options in question ${answer.questionId}`);
    if (!key.multiple && answer.optionIds.length > 1) throw new AnswerValidationError(`Question ${answer.questionId} takes one answer`);
    for (const option of answer.optionIds) {
      if (!key.optionIds.includes(option)) throw new AnswerValidationError(`Option "${option}" does not belong to question ${answer.questionId}`);
    }
  }

  const answered = new Map(answers.map((a) => [a.questionId, a.optionIds]));
  const questions = keys.map((key) => {
    const chosen = new Set(answered.get(key.id) ?? []);
    const correct = chosen.size === key.correctOptionIds.length && key.correctOptionIds.every((id) => chosen.has(id));
    return { questionId: key.id, correct, pointsAwarded: correct ? key.points : 0, pointsPossible: key.points };
  });
  const totalPoints = questions.reduce((sum, q) => sum + q.pointsPossible, 0);
  const earnedPoints = questions.reduce((sum, q) => sum + q.pointsAwarded, 0);
  return toScore(earnedPoints, totalPoints, passingScore, questions);
}

export interface TestOutcome {
  passed: boolean;
  hidden: boolean;
  points?: number;
}

/** Practical: legacy tests default to one point; the score is the share passed. */
export function scorePractical(outcomes: readonly TestOutcome[], passingScore: number): Omit<ScoreResult, "questions"> {
  const total = outcomes.reduce((sum, test) => sum + (test.points ?? 1), 0);
  const earned = outcomes.reduce((sum, test) => sum + (test.passed ? test.points ?? 1 : 0), 0);
  const { score, passed } = toScore(earned, total, passingScore, []);
  return { score, passed, earnedPoints: earned, totalPoints: total };
}

function toScore(earned: number, total: number, passingScore: number, questions: QuestionResult[]): ScoreResult {
  const score = total === 0 ? 0 : Math.floor((earned * 100) / total);
  return { score, passed: total > 0 && score >= passingScore, earnedPoints: earned, totalPoints: total, questions };
}
