import type { RankRequirementConfig } from "../../src/modules/career/domain/requirements.js";

export type SeedRankCode = "INTERN" | "JUNIOR" | "MIDDLE" | "SENIOR" | "TECH_LEAD" | "PRINCIPAL" | "DISTINGUISHED";

export interface SeedRank {
  code: SeedRankCode;
  level: number;
  title: string;
  description: string;
  /** Initial requirements to ENTER this rank. Administrators can change them later (audited). */
  requirements: RankRequirementConfig[];
}

/**
 * Initial career ladder. These are fictional, educational thresholds for a
 * learning platform: not real-world job levels or compensation. The seed only
 * inserts requirements for ranks that have none, so administrator edits are never
 * overwritten by re-seeding.
 */
export const RANKS: SeedRank[] = [
  {
    code: "INTERN",
    level: 1,
    title: "Intern Developer",
    description: "Everyone starts here: learning the tools, the workflow and the team.",
    requirements: [],
  },
  {
    code: "JUNIOR",
    level: 2,
    title: "Junior Developer",
    description: "Ships well-scoped features with guidance and reviewed code.",
    requirements: [
      { kind: "MIN_XP", params: { value: 1000 }, description: "Earn 1,000 XP from learning and projects" },
      { kind: "VERIFIED_SKILLS", params: { count: 3, minLevel: 2 }, description: "3 verified skills at Intermediate level or higher" },
      { kind: "VERIFIED_PROJECTS", params: { count: 2 }, description: "2 approved marketplace projects" },
      { kind: "MIN_AVERAGE_CODE_QUALITY", params: { score: 60 }, description: "Average review score of 60 or more" },
      { kind: "TECHNICAL_ASSESSMENT", params: { required: true }, description: "Pass the Junior technical assessment" },
    ],
  },
  {
    code: "MIDDLE",
    level: 3,
    title: "Middle Developer",
    description: "Owns features end to end and reviews others' code.",
    requirements: [
      { kind: "MIN_XP", params: { value: 4000 }, description: "Earn 4,000 XP" },
      { kind: "MIN_REP", params: { value: 100 }, description: "Reach 100 REP" },
      { kind: "VERIFIED_SKILLS", params: { count: 6, minLevel: 3 }, description: "6 verified skills at Advanced level or higher" },
      { kind: "VERIFIED_PROJECTS", params: { count: 6 }, description: "6 approved projects" },
      { kind: "MIN_AVERAGE_CODE_QUALITY", params: { score: 70 }, description: "Average review score of 70 or more" },
      { kind: "TECHNICAL_ASSESSMENT", params: { required: true }, description: "Pass the Middle technical assessment" },
      { kind: "ACTIVE_WEEKS", params: { weeks: 8 }, description: "8 active weeks" },
    ],
  },
  {
    code: "SENIOR",
    level: 4,
    title: "Senior Developer",
    description: "Designs systems, mentors juniors and raises the quality bar.",
    requirements: [
      { kind: "MIN_XP", params: { value: 10000 }, description: "Earn 10,000 XP" },
      { kind: "MIN_REP", params: { value: 400 }, description: "Reach 400 REP" },
      { kind: "VERIFIED_SKILLS", params: { count: 8, minLevel: 4 }, description: "8 verified skills at Expert level or higher" },
      { kind: "VERIFIED_PROJECTS", params: { count: 12 }, description: "12 approved projects" },
      { kind: "MIN_AVERAGE_CODE_QUALITY", params: { score: 78 }, description: "Average review score of 78 or more" },
      { kind: "TECHNICAL_ASSESSMENT", params: { required: true }, description: "Pass the Senior technical assessment" },
      { kind: "ACTIVE_WEEKS", params: { weeks: 20 }, description: "20 active weeks" },
      { kind: "MENTOR_APPROVAL", params: { required: true }, description: "Approval from a mentor" },
    ],
  },
  {
    code: "TECH_LEAD",
    level: 5,
    title: "Tech Lead",
    description: "Leads a team's technical direction and delivery.",
    requirements: [
      { kind: "MIN_XP", params: { value: 18000 }, description: "Earn 18,000 XP" },
      { kind: "MIN_REP", params: { value: 900 }, description: "Reach 900 REP" },
      { kind: "VERIFIED_SKILLS", params: { count: 10, minLevel: 4 }, description: "10 verified skills at Expert level or higher" },
      { kind: "VERIFIED_PROJECTS", params: { count: 20 }, description: "20 approved projects" },
      { kind: "MIN_AVERAGE_CODE_QUALITY", params: { score: 82 }, description: "Average review score of 82 or more" },
      { kind: "TECHNICAL_ASSESSMENT", params: { required: true }, description: "Pass the Tech Lead assessment" },
      { kind: "ACTIVE_WEEKS", params: { weeks: 32 }, description: "32 active weeks" },
      { kind: "MENTOR_APPROVAL", params: { required: true }, description: "Approval from a mentor" },
    ],
  },
  {
    code: "PRINCIPAL",
    level: 6,
    title: "Principal Engineer",
    description: "Shapes architecture across teams and companies.",
    requirements: [
      { kind: "MIN_XP", params: { value: 30000 }, description: "Earn 30,000 XP" },
      { kind: "MIN_REP", params: { value: 1800 }, description: "Reach 1,800 REP" },
      { kind: "VERIFIED_SKILLS", params: { count: 12, minLevel: 4 }, description: "12 verified skills at Expert level or higher" },
      { kind: "VERIFIED_PROJECTS", params: { count: 30 }, description: "30 approved projects" },
      { kind: "MIN_AVERAGE_CODE_QUALITY", params: { score: 85 }, description: "Average review score of 85 or more" },
      { kind: "TECHNICAL_ASSESSMENT", params: { required: true }, description: "Pass the Principal assessment" },
      { kind: "ACTIVE_WEEKS", params: { weeks: 52 }, description: "52 active weeks" },
      { kind: "MENTOR_APPROVAL", params: { required: true }, description: "Approval from a mentor" },
    ],
  },
  {
    code: "DISTINGUISHED",
    level: 7,
    title: "Distinguished Engineer",
    description: "Recognised across CodeArena for lasting technical impact.",
    requirements: [
      { kind: "MIN_XP", params: { value: 50000 }, description: "Earn 50,000 XP" },
      { kind: "MIN_REP", params: { value: 3500 }, description: "Reach 3,500 REP" },
      { kind: "VERIFIED_SKILLS", params: { count: 14, minLevel: 4 }, description: "14 verified skills at Expert level or higher" },
      { kind: "VERIFIED_PROJECTS", params: { count: 45 }, description: "45 approved projects" },
      { kind: "MIN_AVERAGE_CODE_QUALITY", params: { score: 88 }, description: "Average review score of 88 or more" },
      { kind: "TECHNICAL_ASSESSMENT", params: { required: true }, description: "Pass the Distinguished assessment" },
      { kind: "ACTIVE_WEEKS", params: { weeks: 104 }, description: "104 active weeks" },
      { kind: "MENTOR_APPROVAL", params: { required: true }, description: "Approval from a mentor" },
    ],
  },
];
