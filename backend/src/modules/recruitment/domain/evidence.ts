import { ELIGIBILITY, RESUME_REQUIRED, SKILL_TRACKS } from "../../../config/recruitment.js";
import type { PracticeTrack, SkillLevel, VacancyKind } from "../../../generated/prisma/enums.js";

export const LANGUAGE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "NATIVE"] as const;

/** What the player writes themself. */
export interface ResumeContent {
  objective: string;
  skills: string[];
  education: { place: string; subject: string; from: number; to: number | null }[];
  experience: { place: string; role: string; about: string; from: number; to: number | null }[];
  languages: { name: string; level: (typeof LANGUAGE_LEVELS)[number] }[];
  githubUrl: string | null;
  portfolioUrl: string | null;
}

/** What the player has really done, read from its own records each time. */
export interface CareerFacts {
  name: string;
  headline: string | null;
  skills: { code: string; name: string; level: SkillLevel; verifiedAt: Date }[];
  certificates: { title: string; score: number; passedAt: Date }[];
  practice: { track: PracticeTrack; completed: number }[];
  /** Only projects a mentor approved, in the version that stands now. */
  projects: { title: string; about: string; skills: string[]; verifiedAt: Date }[];
}

export type Proof = "VERIFIED" | "PROJECT" | "PRACTICE";
const LEVELS: readonly SkillLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];

/** The strongest evidence of a skill, or null. What the player merely declares is no evidence. */
export function proofOf(skill: string, level: SkillLevel, facts: CareerFacts): Proof | null {
  const verified = facts.skills.find((s) => s.code === skill);
  if (verified && LEVELS.indexOf(verified.level) >= LEVELS.indexOf(level)) return "VERIFIED";
  if (facts.projects.some((p) => p.skills.includes(skill))) return "PROJECT";
  const solved = facts.practice.filter((p) => SKILL_TRACKS[skill]?.includes(p.track)).reduce((sum, p) => sum + p.completed, 0);
  // Practice shows the basics of a skill, not more.
  return level === "BEGINNER" && solved >= ELIGIBILITY.practiceChallenges ? "PRACTICE" : null;
}

export interface Expected { code: string; level: SkillLevel; required: boolean }

export function eligibility<S extends Expected>(kind: VacancyKind, skills: readonly S[], facts: CareerFacts) {
  const shown = skills.map((s) => ({ ...s, proof: proofOf(s.code, s.level, facts) }));
  const required = shown.filter((s) => s.required);
  const covered = required.filter((s) => s.proof !== null).length;
  const needed = kind === "INTERNSHIP" ? Math.min(ELIGIBILITY.INTERNSHIP, required.length) : Math.max(1, Math.ceil((required.length * ELIGIBILITY.JOB) / 100));
  return { eligible: covered >= needed, needed, covered, skills: shown };
}

export type ResumeGap = "OBJECTIVE" | "SKILL" | "LANGUAGE";

/** What the CV still needs before it can be sent. */
export function resumeGaps(content: ResumeContent | null, facts: CareerFacts): ResumeGap[] {
  const gaps: ResumeGap[] = [];
  if ((content?.objective.length ?? 0) < RESUME_REQUIRED.objective) gaps.push("OBJECTIVE");
  if (!content?.skills.length && facts.skills.length === 0) gaps.push("SKILL");
  if (!content?.languages.length) gaps.push("LANGUAGE");
  return gaps;
}
