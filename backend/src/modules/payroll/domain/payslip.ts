import { PAYROLL } from "../../../config/economy.js";
import { SPRINT_TICKETS } from "../../../config/employment.js";

/** A line of a payslip, as stored. Clients word it by its kind. */
export type PayItem =
  | { kind: "BASE"; accepted: number; amount: number }
  | { kind: "TICKET"; ticket: string; amount: number }
  | { kind: "PERFORMANCE"; percent: number; amount: number };
export interface DoneTicket {
  code: string;
  /** Pull requests until it was accepted. */
  submissions: number;
}

/**
 * What a closed sprint earns. The agreed pay is for a full sprint, so each accepted ticket carries its share of it: closing early or
 * a short last sprint changes nothing of what a ticket is worth. The bonus for a clean sprint needs every planned ticket.
 */
export function payslipOf({ pay, ticketBonus }: { pay: number; ticketBonus: number }, planned: number, done: readonly DoneTicket[]): PayItem[] {
  if (done.length === 0) return [];
  const base = Math.round((pay * done.length) / SPRINT_TICKETS);
  const clean = done.length === planned && done.every((t) => t.submissions <= PAYROLL.roundsOfChanges + 1);
  const items: PayItem[] = [{ kind: "BASE", accepted: done.length, amount: base }, ...done.map((t) => ({ kind: "TICKET" as const, ticket: t.code, amount: ticketBonus }))];
  if (clean) items.push({ kind: "PERFORMANCE", percent: PAYROLL.performancePercent, amount: Math.round((base * PAYROLL.performancePercent) / 100) });
  return items.filter((i) => i.amount > 0);
}
export const totalOf = (items: readonly PayItem[]) => items.reduce((sum, i) => sum + i.amount, 0);

/** At once, or when enough time has gone since the payday before. */
export function paydayAfter(now: Date, last: Date | null): Date {
  const earliest = (last?.getTime() ?? 0) + PAYROLL.hoursBetween * 3_600_000;
  return new Date(Math.max(now.getTime(), earliest));
}
