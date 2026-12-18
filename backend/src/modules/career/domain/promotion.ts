import type { RankRequirementConfig, RequirementKind } from "./requirements.js";

/**
 * Everything promotion can depend on, gathered server-side from verified data.
 * XP and REP (Slice 1), verified skill levels and rank technical assessments
 * (Slice 2) are real; projects, code quality, activity and mentor approval of
 * promotions come in later slices (until then they are empty/false, so the
 * requirements that use them are honestly unmet).
 */
export interface CareerMetrics {
  xp: number;
  rep: number;
  /** Proficiency levels (1–5) of skills with verified status. */
  verifiedSkillLevels: readonly number[];
  verifiedProjects: number;
  /** Average approved-review score 0–100, or null with no reviewed projects. */
  averageCodeQuality: number | null;
  /** A passed technical assessment for the rank being evaluated. */
  passedTechnicalAssessment: boolean;
  activeWeeks: number;
  /** An authorised mentor approved promotion to the rank being evaluated. */
  mentorApproved: boolean;
}

export interface RequirementCheck {
  kind: RequirementKind;
  description: string;
  met: boolean;
  /** Human-comparable progress: current value and the target. */
  current: number | boolean | null;
  required: number | boolean;
  /** The rule's parameters, so clients can word the requirement in their own language. */
  params: unknown;
}

export interface PromotionEvaluation {
  eligible: boolean;
  checks: RequirementCheck[];
  /** Kinds that need data not yet produced by the platform (later slices). */
  pendingCapabilities: RequirementKind[];
}

/** Requirement kinds whose data source does not exist yet in this build. */
export const UNAVAILABLE_IN_THIS_BUILD: ReadonlySet<RequirementKind> = new Set<RequirementKind>([
  // Verified skills and technical assessments exist since Phase 3 Slice 2.
  "VERIFIED_PROJECTS",
  "MIN_AVERAGE_CODE_QUALITY",
  "ACTIVE_WEEKS",
  "MENTOR_APPROVAL",
]);

function check(requirement: RankRequirementConfig, metrics: CareerMetrics): RequirementCheck {
  const base = { kind: requirement.kind, description: requirement.description, params: requirement.params };
  switch (requirement.kind) {
    case "MIN_XP": {
      const { value } = requirement.params as { value: number };
      return { ...base, met: metrics.xp >= value, current: metrics.xp, required: value };
    }
    case "MIN_REP": {
      const { value } = requirement.params as { value: number };
      return { ...base, met: metrics.rep >= value, current: metrics.rep, required: value };
    }
    case "VERIFIED_SKILLS": {
      const { count, minLevel } = requirement.params as { count: number; minLevel: number };
      const qualifying = metrics.verifiedSkillLevels.filter((level) => level >= minLevel).length;
      return { ...base, met: qualifying >= count, current: qualifying, required: count };
    }
    case "VERIFIED_PROJECTS": {
      const { count } = requirement.params as { count: number };
      return { ...base, met: metrics.verifiedProjects >= count, current: metrics.verifiedProjects, required: count };
    }
    case "MIN_AVERAGE_CODE_QUALITY": {
      const { score } = requirement.params as { score: number };
      const current = metrics.averageCodeQuality;
      // A minimum of 0 means "no minimum": met even before any project has been reviewed.
      return { ...base, met: score === 0 || (current !== null && current >= score), current, required: score };
    }
    case "TECHNICAL_ASSESSMENT": {
      const { required } = requirement.params as { required: boolean };
      return { ...base, met: !required || metrics.passedTechnicalAssessment, current: metrics.passedTechnicalAssessment, required };
    }
    case "ACTIVE_WEEKS": {
      const { weeks } = requirement.params as { weeks: number };
      return { ...base, met: metrics.activeWeeks >= weeks, current: metrics.activeWeeks, required: weeks };
    }
    case "MENTOR_APPROVAL": {
      const { required } = requirement.params as { required: boolean };
      return { ...base, met: !required || metrics.mentorApproved, current: metrics.mentorApproved, required };
    }
  }
}

/**
 * Pure promotion evaluation: every configured requirement of the target rank
 * must be met. XP alone never promotes anyone unless an administrator has
 * deliberately configured a rank with XP as its only requirement.
 */
export function evaluatePromotion(requirements: readonly RankRequirementConfig[], metrics: CareerMetrics): PromotionEvaluation {
  const checks = requirements.map((r) => check(r, metrics));
  const pendingCapabilities = checks
    .filter((c) => !c.met && UNAVAILABLE_IN_THIS_BUILD.has(c.kind))
    .map((c) => c.kind);
  return { eligible: checks.every((c) => c.met), checks, pendingCapabilities };
}

/** True when promotion needs a human decision even after every check passes. */
export function requiresMentorApproval(requirements: readonly RankRequirementConfig[]): boolean {
  return requirements.some((r) => r.kind === "MENTOR_APPROVAL" && (r.params as { required: boolean }).required);
}
