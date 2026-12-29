/**
 * Offers, contracts and the first working day. All numbers are assumptions of the game, not of any real company. No imports, so
 * that the web client's tests can compare the codes with its texts.
 */

/** An offer that is not answered within so many days, counted from when it was first opened, is over. It costs nothing. */
export const OFFER_DAYS = 7;

/** A sprint is so many tickets, at the player's own pace (config/economy.ts pays for it). */
export const SPRINT_TICKETS = 3;

/** Sprints of probation. They begin with the daily work (phase 5); until then a contract stays in probation. */
export const PROBATION_SPRINTS = { JOB: 2, INTERNSHIP: 1 } as const;

/**
 * An offer opens at the lower end of the vacancy's band. One may ask for more once. Each of the three arguments carries a third of
 * the band; whoever asks for no more than their arguments carry gets it, whoever asks for more gets half of what they carry.
 */
export const NEGOTIATION = {
  /** Written into every answer. Raise it when a rule here changes. */
  ruleVersion: 1,
  /** Pay is agreed in whole multiples of this. */
  step: 50,
  /** RESULT: at least this many points of 100 in the selection. */
  result: 85,
  arguments: ["RESULT", "SKILLS", "PROJECT"],
} as const;
export type ArgumentCode = (typeof NEGOTIATION.arguments)[number];

/** The first working day, in its order. The first five are about places and people, the others are done at the desk. */
export const ONBOARDING_STEPS = ["enter-building", "meet-hr", "meet-lead", "meet-mentor", "meet-team", "company-rules", "tools", "documentation", "workflow", "first-task"] as const;
export type OnboardingStepCode = (typeof ONBOARDING_STEPS)[number];
