import type { Locale } from "@/i18n";
import { api } from "@/lib/api/client";

/** Identity, tutorial and messages. The server decides what is done and pays; the client only tells what happened. */
export type EmploymentLevel = "JUNIOR" | "JUNIOR_PLUS" | "MIDDLE" | "SENIOR" | "LEAD" | "ENGINEERING_MANAGER" | "TECHNICAL_DIRECTOR";
export type HomeCode = "starter-home" | "improved-apartment" | "premium-apartment" | "luxury-home";
export type EquipmentCode = "bed" | "desk" | "computer" | "monitor" | "keyboard-mouse" | "desk-chair" | "router" | "wardrobe" | "bookshelf" | "desk-lamp"
  | "kitchen" | "dining-table" | "sofa" | "kitchen-island" | "television" | "fireplace" | "piano";
export interface CareerIdentity {
  level: EmploymentLevel;
  status: "UNEMPLOYED" | "EMPLOYED";
  since: string;
  home: { code: HomeCode; acquiredAt: string; equipment: EquipmentCode[] };
}

/** Mission and step codes of backend/src/config/tutorial.ts (compared in tests/career-config.test.ts). */
export type MissionCode =
  | "welcome" | "visit-home" | "understand-career" | "into-the-city" | "first-lesson" | "city-life" | "explore-companies" | "prove-skills" | "prepare-application" | "apply" | "first-assessment"
  | "interview" | "first-offer" | "first-working-day" | "first-sprint" | "first-salary" | "getting-ahead";
export type StepCode =
  | "move" | "look" | "use-computer" | "open-profile" | "open-wallet" | "open-inventory" | "read-path" | "quiz" | "leave-home" | "open-map" | "talk-guide"
  | "visit-frontend-campus" | "solve-challenge" | "visit-courier-depot" | "visit-city-cafe" | "prove-skill" | "prove-second-skill"
  | "start-sprint" | "finish-ticket" | "get-paid" | "open-growth" | "open-homes" | "visit-company-hq" | "visit-innovation-hub" | "visit-cloud-data-center" | "write-cv" | "submit-application" | "finish-assessment" | "finish-interview" | "answer-offer" | "finish-onboarding";
export type MissionState = "CLOSED" | "LOCKED" | "AVAILABLE" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";
export interface Mission {
  code: MissionCode;
  steps: StepCode[];
  /** Steps done so far. */
  step: number;
  state: MissionState;
  reward: number;
  completedAt: string | null;
  phase: number;
}
/** Questions and choices by code; the answers stay on the server. */
export type QuizQuestion =
  | { code: "first-stage"; options: ("offer" | "application" | "onboarding")[] }
  | { code: "promotion"; options: ("coins" | "evidence" | "waiting")[] }
  | { code: "blocked"; options: ("ask-mentor" | "stay-silent" | "copy-solution")[] };
export interface Tutorial {
  missions: Mission[];
  current: MissionCode | null;
  quiz: QuizQuestion[];
  /** The records already show what the present step asks for. */
  ready: boolean;
}
/** `paid`: coins for the mission this step completed. `wrong`: questions to look at again. */
export type StepResult = Tutorial & { paid?: number; wrong?: string[] };

export interface Message {
  id: string;
  type: string;
  /** Names in every language come as { en, uz, ru }. */
  params: Record<string, string | number | Record<Locale, string>>;
  readAt: string | null;
  createdAt: string;
}
export interface Inbox {
  items: Message[];
  total: number;
  unread: number;
}

export const careerApi = {
  identity: () => api.get<CareerIdentity>("/career-identity"),
  tutorial: () => api.get<Tutorial>("/tutorial"),
  step: (mission: MissionCode, step: StepCode, answers?: string[]) => api.post<StepResult>(`/tutorial/missions/${mission}/steps`, { step, answers }),
  skip: (mission: MissionCode) => api.post<Tutorial>(`/tutorial/missions/${mission}/skip`),
  replay: (mission: MissionCode) => api.post<Tutorial>(`/tutorial/missions/${mission}/replay`),
  skipAll: () => api.post<Tutorial>("/tutorial/skip"),
  messages: (page: number) => api.get<Inbox>(`/notifications?page=${page}`),
  read: (id: string) => api.post<{ unread: number }>(`/notifications/${id}/read`),
  readAll: () => api.post<{ unread: number }>("/notifications/read-all"),
};
