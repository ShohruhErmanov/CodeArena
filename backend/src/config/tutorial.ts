/**
 * The tutorial: missions in their order, their steps and rewards. Texts are worded by the client from these codes. No imports,
 * so that the web client's tests can compare the codes with its texts and 3D places.
 */
export interface TutorialMission {
  code: string;
  steps: readonly string[];
  /** CA Coins, paid once per player for the first completion. Only missions with something to check pay. */
  reward: number;
  /** Phase of the career simulator that opens it. Missions of later phases are shown as closed and cannot be played. */
  phase: number;
}

/** Steps the server checks in its own records (recruitment/applications.service.ts, employment/employment.service.ts). The client cannot claim them without that. */
export const PROVEN_STEPS: readonly string[] = ["write-cv", "submit-application", "finish-assessment", "finish-interview", "answer-offer", "finish-onboarding"];

/** Phase of the career simulator that is delivered. */
export const CURRENT_PHASE = 6;

export const TUTORIAL: readonly TutorialMission[] = [
  { code: "welcome", steps: ["move", "look", "talk-guide", "open-map"], reward: 0, phase: 1 },
  { code: "visit-home", steps: ["go-home", "use-computer", "open-profile", "open-wallet", "open-inventory"], reward: 0, phase: 1 },
  { code: "understand-career", steps: ["read-path", "quiz"], reward: 250, phase: 1 },
  { code: "explore-companies", steps: ["visit-company-hq", "visit-innovation-hub", "visit-cloud-data-center"], reward: 0, phase: 1 },
  { code: "prepare-application", steps: ["write-cv"], reward: 250, phase: 3 },
  { code: "apply", steps: ["submit-application"], reward: 250, phase: 3 },
  { code: "first-assessment", steps: ["finish-assessment"], reward: 0, phase: 3 },
  { code: "interview", steps: ["finish-interview"], reward: 0, phase: 3 },
  { code: "first-offer", steps: ["answer-offer"], reward: 0, phase: 4 },
  { code: "first-working-day", steps: ["finish-onboarding"], reward: 250, phase: 4 },
];

/** Questions of the step "quiz". `answer` never leaves the server. */
export const CAREER_QUIZ: readonly { code: string; options: readonly string[]; answer: string }[] = [
  { code: "first-stage", options: ["offer", "application", "onboarding"], answer: "application" },
  { code: "promotion", options: ["coins", "evidence", "waiting"], answer: "evidence" },
  { code: "blocked", options: ["ask-mentor", "stay-silent", "copy-solution"], answer: "ask-mentor" },
];
