import { levelRank, type SkillLevelCode } from "./levels.js";

export interface EligibilityInput {
  target: SkillLevelCode;
  /** The developer's current verified level of this skill, if any. */
  currentLevel: SkillLevelCode | null;
  prerequisites: ReadonlyArray<{ skillName: string; requiredLevel: SkillLevelCode; verifiedLevel: SkillLevelCode | null }>;
  hasPendingReview: boolean;
  skillActive: boolean;
  assessmentAvailable: boolean;
  attemptsInLast24h: number;
  maxAttemptsPerDay: number;
}

export type BlockReason =
  | "SKILL_INACTIVE"
  | "ALREADY_VERIFIED"
  | "PREVIOUS_LEVEL_REQUIRED"
  | "PREREQUISITE_MISSING"
  | "REVIEW_PENDING"
  | "NO_ASSESSMENT"
  | "DAILY_ATTEMPT_LIMIT";

export interface Eligibility {
  allowed: boolean;
  /** `params` carries the values in the message so clients can render it in their own language. */
  reasons: Array<{ code: BlockReason; message: string; params?: Record<string, string | number> }>;
}

/**
 * Whether a developer may start the assessment for one level of a skill.
 * Levels are climbed one at a time; prerequisites must already be verified.
 */
export function assessLevelEligibility(input: EligibilityInput): Eligibility {
  const reasons: Eligibility["reasons"] = [];
  const target = levelRank(input.target);
  const current = input.currentLevel ? levelRank(input.currentLevel) : 0;

  if (!input.skillActive) reasons.push({ code: "SKILL_INACTIVE", message: "This skill is not open for verification" });
  if (current >= target) reasons.push({ code: "ALREADY_VERIFIED", message: "You already hold this level" });
  else if (current < target - 1) reasons.push({ code: "PREVIOUS_LEVEL_REQUIRED", message: "Verify the previous level first" });
  for (const prerequisite of input.prerequisites) {
    const have = prerequisite.verifiedLevel ? levelRank(prerequisite.verifiedLevel) : 0;
    if (have < levelRank(prerequisite.requiredLevel)) {
      reasons.push({
        code: "PREREQUISITE_MISSING",
        message: `Requires ${prerequisite.skillName} at ${prerequisite.requiredLevel.toLowerCase()} level`,
        params: { skill: prerequisite.skillName, level: prerequisite.requiredLevel },
      });
    }
  }
  if (input.hasPendingReview) reasons.push({ code: "REVIEW_PENDING", message: "A mentor review for this level is pending" });
  if (!input.assessmentAvailable) reasons.push({ code: "NO_ASSESSMENT", message: "No assessment is available for this level yet" });
  if (input.attemptsInLast24h >= input.maxAttemptsPerDay) {
    reasons.push({ code: "DAILY_ATTEMPT_LIMIT", message: `Up to ${input.maxAttemptsPerDay} attempts per 24 hours`, params: { limit: input.maxAttemptsPerDay } });
  }
  return { allowed: reasons.length === 0, reasons };
}
