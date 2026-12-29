/**
 * How one gets ahead at a fictional company, and what work brings besides money. All numbers are assumptions of the game, not
 * of any real company. No imports, so that the web client's tests can compare the codes with its texts.
 */

/** Written into every review. Raise it when a number or rule below changes, so that old reviews stay explainable. */
export const REVIEW_RULES_VERSION = 1;

/** The employment levels a job can have today, in their order. One gets from one to the next only through a review. */
export const LEVELS = ["JUNIOR", "JUNIOR_PLUS", "MIDDLE"] as const;
export type JobLevel = (typeof LEVELS)[number];
/** Shown on the career path, but closed: no tickets are written for them. */
export const CLOSED_LEVELS = ["SENIOR", "LEAD", "ENGINEERING_MANAGER", "TECHNICAL_DIRECTOR"] as const;

/** What the records must show before a promotion. Tickets count over all companies, the quality over the latest of them. */
export const PROMOTION = {
  JUNIOR_PLUS: { tickets: 6, ofLevelBefore: 0, quality: 60, skills: 2, skillLevel: "BEGINNER", juniorTest: false },
  MIDDLE: { tickets: 12, ofLevelBefore: 3, quality: 60, skills: 2, skillLevel: "INTERMEDIATE", juniorTest: true },
} as const;

/** An internship becomes a job of the level Junior: its probation is over, and so many of its tickets were good at once. */
export const TAKEN_ON = { quality: 60 } as const;

/** A raise needs so many sprints' worth of accepted tickets since the pay was last agreed. It ends at the top of the level's band. */
export const RAISE = { sprints: 2, steps: [{ quality: 90, percent: 10 }, { quality: 60, percent: 5 }] } as const;

/** What a review asks about, in the order it is shown. */
export const CRITERIA = ["PROBATION", "TICKETS", "LEVEL_TICKETS", "QUALITY", "SKILLS", "JUNIOR_TEST"] as const;
export type CriterionCode = (typeof CRITERIA)[number];

/** XP for an accepted ticket, by its difficulty. */
export const TICKET_XP = { 1: 20, 2: 30, 3: 50 } as const;

/** Professional reputation. It is never sold, spent or taken away. */
export const REP = {
  ticket: 2,
  /** Instead, when no more than one round of changes was needed. */
  cleanTicket: 3,
  /** A project a mentor approved, once per project. */
  project: 15,
} as const;

/** What mentors' ratings of a project are worth for its quality, of 100. A criterion nobody could judge is left out. */
export const PROJECT_RATING = { MEETS: 100, PARTIALLY_MEETS: 50, DOES_NOT_MEET: 0 } as const;

/** The talk after a sprint: one choice of each. */
export const RETRO_WELL = ["small-steps", "read-first", "tried-myself", "asked-early"] as const;
export const RETRO_CHANGE = ["criteria-first", "odd-cases", "describe-change", "ask-sooner"] as const;
export type RetroWell = (typeof RETRO_WELL)[number];
export type RetroChange = (typeof RETRO_CHANGE)[number];
