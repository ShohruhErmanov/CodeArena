/** Skill levels, ordered. Kept in sync with the SkillLevel enum in schema.prisma. */
export const SKILL_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"] as const;
export type SkillLevelCode = (typeof SKILL_LEVELS)[number];

export const LEVEL_NAMES: Record<SkillLevelCode, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  EXPERT: "Expert",
};

/** 1 (Beginner) … 4 (Expert). Matches VERIFIED_SKILLS.minLevel in rank requirements. */
export function levelRank(level: SkillLevelCode): number {
  return SKILL_LEVELS.indexOf(level) + 1;
}

export function levelFromRank(rank: number): SkillLevelCode | null {
  return SKILL_LEVELS[rank - 1] ?? null;
}

export function isSkillLevel(value: string): value is SkillLevelCode {
  return (SKILL_LEVELS as readonly string[]).includes(value);
}
