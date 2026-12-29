import type { EmploymentLevel } from "@/features/career/api";
import type { Colleague } from "@/features/employment/api";
import type { PayState } from "@/features/payroll/api";
import { useMine } from "@/features/recruitment/api";
import { api } from "@/lib/api/client";

/** Sprints and tickets. The server plans, checks and completes; the client shows it and sends code. */
export type TicketState = "ASSIGNED" | "IN_PROGRESS" | "CHANGES_REQUESTED" | "QA_FAILED" | "APPROVED" | "COMPLETED" | "BACKLOG" | "CANCELLED";
export interface TicketSummary { code: string; title: string; difficulty: 1 | 2 | 3; level: EmploymentLevel; /** What it brings when it is accepted. */ xp: number; skills: string[] }
export interface BoardTicket extends TicketSummary {
  /** Null: never taken up. */
  state: TicketState | null;
  /** The player has opened its code before. */
  begun: boolean;
  waitsFor: { code: string; title: string }[];
}
export interface People { mentor: Colleague; reviewer: Colleague; qa: Colleague }
interface Company { code: string; name: string; buildingId: string }
export interface WorkJob {
  company: Company;
  title: string;
  kind: "JOB" | "INTERNSHIP";
  state: "PROBATION" | "ACTIVE";
  onboarded: boolean;
  project: { name: string; about: string };
  people: People;
  probation: { completed: number; needed: number };
  sprint: { number: number; startedAt: string; tickets: BoardTicket[] } | null;
  /** The sprint that can be planned next; `size` 0 when every ticket is done. */
  next: { number: number; size: number; suggested: string[] };
  pool: BoardTicket[];
  past: { number: number; startedAt: string; closedAt: string; planned: number; completed: number; /** Null: nothing was completed, or it was closed before there was pay. */ payslip: PayState | null }[];
}
export interface Board { job: WorkJob | null }

/** `check`: a criterion, with what the colleague says when it is not met. `error`: the code does not run. `note`: a remark that blocks nothing. */
export type Remark =
  | { kind: "check"; file: string; label: string; passed: boolean; text: string | null }
  | { kind: "error"; file: string; text: string }
  | { kind: "note"; file: string | null; line: number | null; text: string };
export interface Answer { passed: boolean; remarks: Remark[] }
export interface Submission {
  number: number;
  title: string;
  description: string;
  at: string;
  /** How long the checks really ran. */
  durationMs: number;
  review: Answer;
  /** Null: QA did not begin, because the review asked for changes. */
  qa: Answer | null;
}
export interface WorkFile { file: string; environment: "DOM" | "JS" | "EXPRESS"; about: string; page: string; css: string; starter: string }
export interface Ticket extends TicketSummary {
  why: string;
  criteria: { file: string; criteria: { id: string; label: string }[] }[];
  company: Company;
  project: string;
  people: People;
  state: TicketState | null;
  inSprint: boolean;
  branch: string;
  needs: { code: string; title: string; done: boolean }[];
  hints: { given: string[]; left: number };
  /** Empty until the work has begun. */
  files: WorkFile[];
  latest: { file: string; code: string }[] | null;
  /** Newest first. */
  submissions: Submission[];
  completedAt: string | null;
}
export interface PullRequest { title: string; description: string; files: string[] }

/** Limits of the server (WORK_LIMITS in backend/src/config/work.ts, compared in tests/career-config.test.ts). */
export const LIMITS = { code: 20_000, title: 120, description: 2000 };

const of = (code: string) => `/work/tickets/${encodeURIComponent(code)}`;
export const workApi = {
  plan: (tickets: string[]) => api.post<Board>("/work/sprints", { tickets }),
  close: () => api.post<Board>("/work/sprints/close"),
  start: (code: string) => api.post<Ticket>(`${of(code)}/start`),
  hint: (code: string) => api.post<Ticket>(`${of(code)}/hint`),
  submit: (code: string, request: PullRequest) => api.post<Ticket>(`${of(code)}/pull-requests`, request),
  merge: (code: string) => api.post<Ticket>(`${of(code)}/merge`),
};
export const useBoard = () => useMine<Board>("/work");
export const useTicket = (code: string) => useMine<Ticket>(of(code));
