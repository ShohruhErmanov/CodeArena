import type { EmploymentLevel } from "@/features/career/api";
import { useMine } from "@/features/recruitment/api";
import { api } from "@/lib/api/client";
import type { Speaker } from "./api";

/** Reviews and the talk after a sprint. The server reads the records and decides; the client asks for it and shows it. */

/** Codes of backend/src/config/progression.ts (compared in tests/career-config.test.ts). */
export type CriterionCode = "PROBATION" | "TICKETS" | "LEVEL_TICKETS" | "QUALITY" | "SKILLS" | "JUNIOR_TEST";
export interface Criterion { code: CriterionCode; current: number; needed: number; met: boolean }
export type ReviewType = "REVIEWED" | "TAKEN_ON" | "PROMOTED" | "RAISED" | "TRANSFERRED";
interface Standing { kind: "JOB" | "INTERNSHIP"; level: EmploymentLevel; pay: number; ticketBonus: number; /** Of a move. */ company: string | null }
export interface ReviewEvent {
  id: string;
  type: ReviewType;
  at: string;
  company: string;
  title: string;
  from: Standing | null;
  to: Standing | null;
  criteria: Criterion[];
  toLevel: EmploymentLevel | null;
  feedback: { from: Speaker; strengths: string[]; advice: string[] } | null;
}
export interface GrowthJob {
  company: { code: string; name: string };
  title: string;
  kind: "JOB" | "INTERNSHIP";
  level: EmploymentLevel;
  pay: number;
  reviewer: Speaker;
  /** Null at the highest open level. */
  step: { type: "TAKEN_ON" | "PROMOTED"; level: EmploymentLevel; title: string; criteria: Criterion[]; met: boolean } | null;
  /** Null during an internship. */
  raise: { criteria: Criterion[]; percent: number; top: boolean } | null;
  /** What a review would bring now. */
  outcome: { type: "TAKEN_ON" | "PROMOTED" | "RAISED"; pay: number; ticketBonus: number } | null;
  canAsk: boolean;
  /** Tickets left for this position here. */
  left: number;
}
export interface Growth {
  level: EmploymentLevel;
  closedLevels: EmploymentLevel[];
  job: GrowthJob | null;
  /** Newest first. */
  history: ReviewEvent[];
  rep: { total: number; latest: { source: "WORK_TICKET" | "PROJECT"; amount: number; at: string; title: string }[] };
}
interface Choice { code: string; text: string }
export interface Retro {
  talk: {
    sprint: number;
    closedAt: string;
    planned: number;
    company: string;
    finished: { code: string; title: string; submissions: number; hints: number; qaFailed: number }[];
    lines: { person: Speaker; text: string }[];
    lastTime: string | null;
    well: Choice[];
    change: Choice[];
    given: { well: string; change: string; seen: boolean; reply: { person: Speaker; text: string } } | null;
  } | null;
}

export const LEVELS = ["JUNIOR", "JUNIOR_PLUS", "MIDDLE", "SENIOR", "LEAD", "ENGINEERING_MANAGER", "TECHNICAL_DIRECTOR"] as const satisfies readonly EmploymentLevel[];
/** The skill level a promotion asks for (PROMOTION of the server's config). */
export const SKILLS_FOR = { JUNIOR_PLUS: "BEGINNER", MIDDLE: "INTERMEDIATE" } as const;

export const growthApi = {
  ask: () => api.post<Growth>("/employment/review"),
  talk: (well: string, change: string) => api.post<Retro>("/employment/retro", { well, change }),
};
export const useGrowth = () => useMine<Growth>("/employment/review");
export const useRetro = () => useMine<Retro>("/employment/retro");
