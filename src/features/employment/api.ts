import type { WorkFormat } from "@/features/companies/api";
import type { EmploymentLevel } from "@/features/career/api";
import type { PracticeTrack } from "@/features/practice/api";
import { useMine, type AnswerValue, type Question } from "@/features/recruitment/api";
import { api } from "@/lib/api/client";

/** Offers and the job. The server sets pay, dates and people and knows what is right; the client shows it and tells what was done. */
export interface Colleague { name: string; title: string }
/** What one agrees to. */
export interface Terms {
  title: string;
  department: string;
  duties: string[];
  benefits: string[];
  conditions: string[];
  kind: "JOB" | "INTERNSHIP";
  level: EmploymentLevel;
  format: WorkFormat;
  sprintTickets: number;
  probationSprints: number;
  people: { hr: Colleague; lead: Colleague; mentor: Colleague; colleagues: Colleague[] };
  pay: number;
  ticketBonus: number;
  company: { code: string; name: string; buildingId: string };
}
export type ArgumentCode = "RESULT" | "SKILLS" | "PROJECT";
export interface Offer extends Terms {
  application: string;
  state: "OPEN" | "ACCEPTED" | "DECLINED" | "EXPIRED";
  band: { min: number; max: number };
  expiresAt: string;
  decidedAt: string | null;
  /** Null when there is nothing to talk about. `answered`: the pay the company agreed to. */
  negotiation: { step: number; arguments: { code: ArgumentCode; shown: boolean }[]; asked: number | null; answered: number | null } | null;
  /** Name of the company one works for now: the offer can be taken only by moving. */
  employer: string | null;
}

/** Codes of backend/src/config/employment.ts (compared in tests/career-config.test.ts). */
export type DayStepCode = "enter-building" | "meet-hr" | "meet-lead" | "meet-mentor" | "meet-team" | "company-rules" | "tools" | "documentation" | "workflow" | "first-task";
/** `staffId`: who this is in the rooms of the building, if anybody. */
export interface Speaker extends Colleague { code: string; staffId: string | null }
export interface DayStep {
  code: DayStepCode;
  state: "DONE" | "NOW" | "LATER";
  talk: { person: Speaker; text: string }[];
  sections: { title: string; items: string[] }[];
  task: { title: string; why: string; done: string[] } | null;
}
export interface Mentor extends Speaker {
  topics: { code: string; question: string; reply: string }[];
  progress: { verified: number; asked: number; proven: number };
  learn: { code: string; tracks: PracticeTrack[] }[];
}
/** Somebody of one's own team, and what this person says at work. */
export interface Teammate extends Speaker { relation: "lead" | "mentor" | "reviewer" | "qa" | "colleague"; says: string }
export interface Job extends Terms {
  id: string;
  state: "PROBATION" | "ACTIVE";
  startedAt: string;
  onboardedAt: string | null;
  firstDay: { now: DayStepCode | null; steps: DayStep[]; questions: Question[] };
  mentor: Mentor | null;
  /** Empty until one has met them. */
  team: Teammate[];
}
export interface Employment {
  job: Job | null;
  past: { id: string; company: { code: string; name: string }; title: string; kind: "JOB" | "INTERNSHIP"; startedAt: string; endedAt: string; endReason: "RESIGNED" | "TRANSFERRED"; onboarded: boolean }[];
  /** Codes of the questions that were answered wrong just now. */
  wrong?: string[];
}

const offerOf = (id: string) => `/applications/${encodeURIComponent(id)}/offer`;
export const employmentApi = {
  negotiate: (id: string, pay: number) => api.post<Offer>(`${offerOf(id)}/negotiate`, { pay }),
  accept: (id: string) => api.post<Offer>(`${offerOf(id)}/accept`),
  /** Leaves the present job and begins the new one, in one step. */
  transfer: (id: string) => api.post<Offer>(`${offerOf(id)}/transfer`),
  decline: (id: string) => api.post<Offer>(`${offerOf(id)}/decline`),
  step: (step: DayStepCode, answers?: { code: string; value: AnswerValue }[]) => api.post<Employment>("/employment/first-day", { step, answers }),
  resign: () => api.post<Employment>("/employment/resign"),
};
export const useOffer = (id: string) => useMine<Offer>(offerOf(id));
/** The player's job; nothing is asked while `wanted` is false. */
export const useEmployment = (wanted = true) => useMine<Employment>(wanted ? "/employment" : null);
