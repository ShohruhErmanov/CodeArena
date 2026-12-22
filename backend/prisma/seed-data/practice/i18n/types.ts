/**
 * Translations of the practice curriculum. English stays the source of truth in the seed
 * files (and in the database); these maps are applied when a response is built, by
 * challenge code, lesson number and check id. They change wording only: checks, selectors
 * and starter code are never translated, so grading is identical in every language.
 */
export interface CheckText {
  label: string;
  hint: string;
  /** The answer options of a choice question, in the same order as the English ones. */
  options?: string[];
}

export interface ChallengeText {
  title: string;
  description: string;
  learningObjective: string;
  /** Same layout as the English text: lines starting with "- " stay bullet lines. */
  instructions: string;
  /** Keyed by the check id of every check the challenge defines (not the std- checks). */
  checks: Record<string, CheckText>;
}

export interface LessonText {
  /** Null only where the English title is null (lesson 13). */
  title: string | null;
  summary: string;
  note?: string;
}

export interface PracticeTranslation {
  lessons: Record<number, LessonText>;
  challenges: Record<string, ChallengeText>;
}

/** Compact check texts: { id: [label, hint] }. */
export const checkTexts = (texts: Record<string, [label: string, hint: string]>): Record<string, CheckText> =>
  Object.fromEntries(Object.entries(texts).map(([id, [label, hint]]) => [id, { label, hint }]));
