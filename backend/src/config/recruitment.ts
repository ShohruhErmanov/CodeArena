/**
 * How the fictional companies choose people. All numbers are assumptions of the game, not of any real company. No imports, so
 * that the web client's tests can compare them with its texts.
 */

/** Written into every stage and decision. Raise it when a number or rule below changes, so that old results stay explainable. */
export const RULE_VERSION = 1;

/** Share of each part in the final score. A part the company does not have gives its share to the others. */
export const WEIGHTS = { screening: 15, assessment: 40, pairing: 15, interview: 30 } as const;
export type Part = keyof typeof WEIGHTS;

export const DECISION = {
  /** At least this, and no weak part: the job. */
  offer: 70,
  /** At least this: an internship, where the company has one of the same role. Below: a refusal. */
  internship: 55,
  /** A part below this is weak. */
  weak: 50,
  /** Below this the talk with the recruiter ends the application. */
  screening: 50,
} as const;

/** Real evidence needed before an application can be sent. */
export const ELIGIBILITY = {
  /** Share of the vacancy's required skills, percent (at least one). */
  JOB: 50,
  /** An internship asks for one. */
  INTERNSHIP: 1,
  /** So many completed practice challenges of a skill's own track count as evidence of it. */
  practiceChallenges: 5,
} as const;

/** After a refusal or a withdrawal. New verified evidence of a weak skill opens the way at once. */
export const REAPPLY_HOURS = 24;

/** Times one piece of code may be handed in; the best counts. */
export const SUBMISSIONS_PER_PART = 3;
/** Points a hint costs in the pairing session, of 100. */
export const HINT_COST = 5;

/** `hard`: how many of the technical ones are harder in a talk for a position above Junior. */
export const QUESTIONS = { screening: 5, technical: 8, hard: 4, final: 5 } as const;

/** What a CV must have before it can be sent. */
export const RESUME_REQUIRED = { objective: 30 } as const;

/** Practice tracks that show a skill; the other skills need a verified level or an approved project. */
export const SKILL_TRACKS: Readonly<Record<string, readonly string[]>> = {
  "html-css": ["HTML", "CSS"],
  javascript: ["JAVASCRIPT"],
  nodejs: ["BACKEND", "EXPRESS"],
  "rest-api-design": ["EXPRESS"],
};
