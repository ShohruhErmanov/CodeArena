import { describe, expect, it } from "vitest";
import { VEHICLE_MODELS } from "../../prisma/seed-data/vehicles.js";
import { DEFAULT_STARTING_BALANCE, PAYROLL, SIDE_JOBS_PER_DAY, SPRINT_PAY } from "../../src/config/economy.js";
import { SPRINT_TICKETS } from "../../src/config/employment.js";
import { paydayAfter, payslipOf, totalOf, type DoneTicket } from "../../src/modules/payroll/domain/payslip.js";

const AGREED = { pay: 10_000, ticketBonus: 700 };
const done = (...submissions: number[]): DoneTicket[] => submissions.map((n, i) => ({ code: `t${i}`, submissions: n }));

describe("a payslip", () => {
  it("has the base, a bonus for each accepted ticket, and 10% for a clean sprint", () => {
    expect(payslipOf(AGREED, 3, done(1, 2, 1))).toEqual([
      { kind: "BASE", accepted: 3, amount: 10_000 },
      { kind: "TICKET", ticket: "t0", amount: 700 }, { kind: "TICKET", ticket: "t1", amount: 700 }, { kind: "TICKET", ticket: "t2", amount: 700 },
      { kind: "PERFORMANCE", percent: 10, amount: 1000 },
    ]);
  });

  it("pays nothing for work that was not accepted", () => {
    expect(payslipOf(AGREED, 3, [])).toEqual([]);
    expect(payslipOf(AGREED, 3, done(1)).map((i) => [i.kind, i.amount])).toEqual([["BASE", 3333], ["TICKET", 700]]);
  });

  it("gives the clean bonus only for every planned ticket, each with one round of changes at most", () => {
    const clean = (planned: number, tickets: DoneTicket[]) => payslipOf(AGREED, planned, tickets).some((i) => i.kind === "PERFORMANCE");
    expect(clean(3, done(2, 2, 2))).toBe(true);
    expect(clean(3, done(1, 1, 3))).toBe(false);
    expect(clean(3, done(1, 1))).toBe(false);
    // The last sprint may be a short one.
    expect(payslipOf(AGREED, 1, done(1)).map((i) => i.amount)).toEqual([3333, 700, 333]);
  });

  it("is worth the same however the tickets are spread over sprints", () => {
    const base = (sizes: number[]) => sizes.reduce((sum, n) => sum + payslipOf(AGREED, 3, done(...Array<number>(n).fill(9)))[0]!.amount, 0);
    for (const sizes of [[3, 3, 2], [2, 2, 2, 2], [1, 1, 1, 1, 1, 1, 1, 1], [3, 1, 3, 1]]) expect(Math.abs(base(sizes) - (AGREED.pay * 8) / SPRINT_TICKETS)).toBeLessThan(4);
  });

  it("consists of whole positive amounts for every pay of the game", () => {
    for (const { base, ticket } of [SPRINT_PAY.INTERNSHIP, SPRINT_PAY.JUNIOR, SPRINT_PAY.JUNIOR_PLUS, SPRINT_PAY.MIDDLE]) {
      for (const n of [1, 2, 3]) {
        const items = payslipOf({ pay: Math.round(base * 1.15), ticketBonus: ticket }, 3, done(...Array<number>(n).fill(1)));
        for (const { amount } of items) expect(Number.isInteger(amount) && amount > 0).toBe(true);
        expect(totalOf(items)).toBe(items.reduce((sum, i) => sum + i.amount, 0));
      }
    }
  });
});

describe("the payday", () => {
  const now = new Date("2026-12-29T10:00:00Z");
  it("is now, or when the time since the last one is over", () => {
    expect(paydayAfter(now, null)).toEqual(now);
    expect(paydayAfter(now, new Date("2026-12-28T10:00:00Z"))).toEqual(now);
    expect(paydayAfter(now, new Date("2026-12-29T09:00:00Z"))).toEqual(new Date("2026-12-30T05:00:00Z"));
    // Several sprints in one evening: one payday after another, also behind one that is still waiting.
    expect(paydayAfter(now, new Date("2026-12-30T05:00:00Z"))).toEqual(new Date("2026-12-31T01:00:00Z"));
  });
});

/** The model of ECONOMY_DESIGN.md with the real numbers: one hour a day, a job from day 5, 2.5 hours for a sprint, clean work. */
describe("the balance of the game", () => {
  const DAYS = 200;
  const sprintPay = (sprint: number) => {
    const { base, ticket } = sprint <= 2 ? SPRINT_PAY.INTERNSHIP : sprint <= 12 ? SPRINT_PAY.JUNIOR : SPRINT_PAY.JUNIOR_PLUS;
    return totalOf(payslipOf({ pay: base, ticketBonus: ticket }, SPRINT_TICKETS, done(1, 1, 1)));
  };
  const dayWith = (coins: number, sideJobsPerDay: number) => {
    let [balance, sprint, hours] = [DEFAULT_STARTING_BALANCE, 0, 0];
    for (let day = 1; day <= DAYS; day += 1) {
      balance += sideJobsPerDay;
      if (day >= 5 && ++hours >= 2.5 * (sprint + 1)) balance += sprintPay(++sprint);
      if (balance >= coins) return day;
    }
    return Infinity;
  };
  const prices = VEHICLE_MODELS.map((v) => v.priceCoins);

  it("makes a day of work better paid than a day of side jobs", () => {
    const { base, ticket } = SPRINT_PAY.JUNIOR;
    expect(base + SPRINT_TICKETS * ticket).toBeGreaterThan(SIDE_JOBS_PER_DAY * 1.25);
    // More than one payday a day cannot happen, and one a day is allowed.
    expect(PAYROLL.hoursBetween).toBeGreaterThan(12);
    expect(PAYROLL.hoursBetween).toBeLessThan(24);
  });

  it("lets a beginner have a first car within days, and nobody the dearest one within a week", () => {
    expect(dayWith(Math.min(...prices), 0)).toBeLessThanOrEqual(9);
    expect(dayWith(Math.min(...prices), SIDE_JOBS_PER_DAY / 2)).toBeLessThanOrEqual(2);
    expect(dayWith(Math.max(...prices), SIDE_JOBS_PER_DAY)).toBeGreaterThan(7);
    expect(dayWith(Math.max(...prices), 0)).toBeLessThan(45);
  });
});
