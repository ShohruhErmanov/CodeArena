/** A question's text and, in the order of the English options, theirs. `null`, or nothing at all, keeps the English one: code is not translated. */
export type QuestionText = readonly [prompt: string, ...options: (string | null)[]];

export interface AssessmentText {
  /** Only where the English title is a name of its own; "JavaScript: Beginner assessment" is composed by the page. */
  title?: string;
  /** Only where the instructions are not one of the shared ones. */
  instructions?: string;
  /** The task of a practical assessment. */
  description?: string;
  /** In the order of the seed. */
  questions?: readonly QuestionText[];
}

export interface AssessmentTranslation {
  /** Instructions used by many assessments, by their English text. */
  instructions: Readonly<Record<string, string>>;
  /** By the code of the seed. */
  assessments: Readonly<Record<string, AssessmentText>>;
}
