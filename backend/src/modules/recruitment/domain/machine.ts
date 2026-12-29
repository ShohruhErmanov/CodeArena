import type { ApplicationState, HiringStage } from "../../../generated/prisma/enums.js";

/** Every legal move of an application. Whatever is not here is refused, whoever asks. */
export const TRANSITIONS: Readonly<Record<ApplicationState, readonly ApplicationState[]>> = {
  DRAFT: ["SUBMITTED", "WITHDRAWN"],
  SUBMITTED: ["UNDER_REVIEW", "WITHDRAWN"],
  UNDER_REVIEW: ["SHORTLISTED", "REJECTED", "WITHDRAWN"],
  SHORTLISTED: ["ASSESSMENT_REQUIRED", "INTERVIEW_SCHEDULED", "WITHDRAWN"],
  ASSESSMENT_REQUIRED: ["ASSESSMENT_IN_PROGRESS", "WITHDRAWN"],
  ASSESSMENT_IN_PROGRESS: ["INTERVIEW_SCHEDULED", "REJECTED", "WITHDRAWN"],
  INTERVIEW_SCHEDULED: ["INTERVIEW_COMPLETED", "WITHDRAWN"],
  INTERVIEW_COMPLETED: ["INTERVIEW_SCHEDULED", "OFFER_PENDING", "REJECTED", "WITHDRAWN"],
  // Whoever does not want the offer declines it.
  OFFER_PENDING: ["OFFER_ACCEPTED", "OFFER_DECLINED"],
  OFFER_ACCEPTED: [],
  OFFER_DECLINED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export const canMove = (from: ApplicationState, to: ApplicationState): boolean => TRANSITIONS[from].includes(to);
export const hasEnded = (state: ApplicationState): boolean => TRANSITIONS[state].length === 0;

/** States in which the player can begin or go on with a stage of this kind. */
export function stateOf(kind: HiringStage, begun: boolean): ApplicationState {
  if (kind === "SCREENING") return begun ? "UNDER_REVIEW" : "SUBMITTED";
  if (kind === "ASSESSMENT") return begun ? "ASSESSMENT_IN_PROGRESS" : "ASSESSMENT_REQUIRED";
  return "INTERVIEW_SCHEDULED";
}

/** The way from a finished stage to the next one, or to the decision (`next` null). */
export function pathAfter(finished: HiringStage, next: HiringStage | null, accepted: boolean): ApplicationState[] {
  const path: ApplicationState[] = finished === "SCREENING" ? (accepted ? ["SHORTLISTED"] : []) : finished === "ASSESSMENT" ? [] : ["INTERVIEW_COMPLETED"];
  if (!accepted) return [...path, "REJECTED"];
  return [...path, next === null ? "OFFER_PENDING" : stateOf(next, false)];
}

/** Selections the machine can walk: the talk with the recruiter first, then perhaps an assessment, and an interview last. */
export function isWalkable(stages: readonly HiringStage[]): boolean {
  const [first, second, ...rest] = stages;
  return first === "SCREENING" && second !== undefined && second !== "SCREENING" && stages.at(-1) !== "ASSESSMENT" && !rest.includes("SCREENING") && !rest.includes("ASSESSMENT");
}
