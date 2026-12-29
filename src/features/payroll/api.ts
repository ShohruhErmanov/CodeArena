import type { HomeCode } from "@/features/career/api";
import { useMine } from "@/features/recruitment/api";

/** Payslips. The server writes and pays them; the client only reads. */
export type PayItem =
  | { kind: "BASE"; accepted: number; amount: number }
  | { kind: "TICKET"; ticket: string; title: string; amount: number }
  | { kind: "PERFORMANCE"; percent: number; amount: number }
  /** Negative. */
  | { kind: "UPKEEP"; home: HomeCode; amount: number };
/** Without `paidAt` it waits for its day. */
export interface PayState { amount: number; payableAt: string; paidAt: string | null }
export interface Payslip extends PayState {
  id: string;
  company: { code: string; name: string };
  title: string;
  sprint: number;
  closedAt: string;
  items: PayItem[];
}
export interface Payroll {
  paid: number;
  waiting: number;
  rules: { sprintTickets: number; performancePercent: number; roundsOfChanges: number; hoursBetween: number; upkeepMaxPercent: number };
  /** Newest first. */
  payslips: Payslip[];
}
export const usePayroll = () => useMine<Payroll>("/payroll");
