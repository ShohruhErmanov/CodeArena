import { PROJECT_RATING } from "../../../config/progression.js";

/**
 * Structured mentor review of a project submission (Slice 3.1).
 *
 * The criteria are the mentor's observations about the evidence the developer
 * submitted (descriptions, links, technology and skill claims). CodeArena does not
 * open repositories or demos, run project code or compute a quality score, so no
 * rating here is an independently verified technical fact. The quality that a CodeArena
 * rank asks for is derived from these ratings (`qualityOfRatings`).
 */
export const REVIEW_CRITERIA = [
  { code: "COMPLETENESS", name: "Project completeness" },
  { code: "CODE_ORGANIZATION", name: "Code organisation evidence" },
  { code: "SKILL_RELEVANCE", name: "Skill relevance" },
  { code: "DOCUMENTATION", name: "Documentation quality" },
  { code: "FUNCTIONALITY", name: "Practical functionality evidence" },
  { code: "PRESENTATION", name: "Overall presentation" },
] as const;

export type CriterionCode = (typeof REVIEW_CRITERIA)[number]["code"];
export const CRITERION_CODES = REVIEW_CRITERIA.map((c) => c.code) as CriterionCode[];

/** NOT_ASSESSED: the submitted evidence did not let the mentor judge this criterion. */
export const CRITERION_RATINGS = ["MEETS", "PARTIALLY_MEETS", "DOES_NOT_MEET", "NOT_ASSESSED"] as const;
export type CriterionRating = (typeof CRITERION_RATINGS)[number];

export interface CriterionResult {
  criterion: CriterionCode;
  rating: CriterionRating;
  note?: string;
}

export const FEEDBACK_MIN_WHEN_NOT_APPROVED = 10;
export const FEEDBACK_MAX = 4000;
export const CRITERION_NOTE_MAX = 300;

/**
 * Every criterion exactly once. Returns the criteria in catalogue order, or the
 * list of problems. An approval cannot rate any criterion DOES_NOT_MEET.
 */
export function checkCriteria(results: readonly CriterionResult[], decision: "APPROVED" | "CHANGES_REQUESTED" | "REJECTED"): { ok: true; criteria: CriterionResult[] } | { ok: false; problems: string[] } {
  const problems: string[] = [];
  const seen = new Map<string, CriterionResult>();
  for (const result of results) {
    if (seen.has(result.criterion)) problems.push(`${result.criterion} is rated more than once`);
    seen.set(result.criterion, result);
  }
  for (const code of CRITERION_CODES) if (!seen.has(code)) problems.push(`Rate ${REVIEW_CRITERIA.find((c) => c.code === code)!.name}`);
  if (decision === "APPROVED" && results.some((r) => r.rating === "DOES_NOT_MEET")) {
    problems.push("An approval cannot rate a criterion as not met. Request changes instead.");
  }
  if (problems.length > 0) return { ok: false, problems };
  return {
    ok: true,
    criteria: CRITERION_CODES.map((code) => {
      const r = seen.get(code)!;
      return r.note ? { criterion: code, rating: r.rating, note: r.note } : { criterion: code, rating: r.rating };
    }),
  };
}

/** Feedback is required (at least a sentence) unless the submission is approved. */
export function checkFeedback(feedback: string, decision: "APPROVED" | "CHANGES_REQUESTED" | "REJECTED"): string | null {
  if (decision !== "APPROVED" && feedback.length < FEEDBACK_MIN_WHEN_NOT_APPROVED) {
    return "Tell the developer what to change: feedback needs at least a sentence when you do not approve";
  }
  return null;
}

/** What the ratings of a review are worth, 0 to 100, or null when nothing could be judged. */
export function qualityOfRatings(criteria: readonly Pick<CriterionResult, "rating">[]): number | null {
  const worth = criteria.flatMap(({ rating }) => (rating === "NOT_ASSESSED" ? [] : [PROJECT_RATING[rating]]));
  return worth.length === 0 ? null : worth.reduce<number>((sum, w) => sum + w, 0) / worth.length;
}
