/**
 * Validation for authored assessment content (seed and future admin authoring).
 * Keeps bad content out of the database instead of failing at scoring time.
 */
export interface QuestionContent {
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionIds: string[];
  multiple?: boolean;
  points?: number;
  explanation?: string;
  difficulty?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
}

export interface PracticalContent {
  language: "javascript";
  functionName: string;
  starterCode: string;
  description?: string;
  signature?: string;
  maxSourceLength?: number;
  tests: Array<{ input: unknown[]; expected: unknown; hidden: boolean; points?: number }>;
}

export class ContentError extends Error {}

export function validateQuestion(question: QuestionContent): void {
  const ids = question.options.map((o) => o.id);
  if (question.options.length < 2 || question.options.length > 6) throw new ContentError(`"${question.prompt}": 2–6 options required`);
  if (new Set(ids).size !== ids.length) throw new ContentError(`"${question.prompt}": duplicate option ids`);
  if (question.correctOptionIds.length === 0) throw new ContentError(`"${question.prompt}": no correct option`);
  if (!question.correctOptionIds.every((id) => ids.includes(id))) throw new ContentError(`"${question.prompt}": correct option not among options`);
  if (!question.multiple && question.correctOptionIds.length !== 1) throw new ContentError(`"${question.prompt}": single-answer question needs exactly one correct option`);
}

export function validatePractical(practical: PracticalContent): void {
  if (!/^[A-Za-z_$][\w$]*$/.test(practical.functionName)) throw new ContentError("functionName must be a JavaScript identifier");
  if (practical.tests.length < 2) throw new ContentError("At least two tests are required");
  if (!practical.tests.some((t) => !t.hidden)) throw new ContentError("At least one visible example test is required");
  if (!practical.tests.some((t) => t.hidden)) throw new ContentError("At least one hidden test is required");
  for (const test of practical.tests) {
    if (!Array.isArray(test.input)) throw new ContentError("Test input must be an argument array");
  }
}

export function questionRows(questions: QuestionContent[]) {
  return questions.map((q, sortOrder) => ({
    prompt: q.prompt, points: q.points ?? 1, multiple: q.multiple ?? false, sortOrder,
    explanation: q.explanation, difficulty: q.difficulty,
    options: q.options.map(({ id, text }) => ({ id, text })), correctOptionIds: q.correctOptionIds,
  }));
}
