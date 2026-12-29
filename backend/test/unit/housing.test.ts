import { describe, expect, it } from "vitest";
import { SPRINT_PAY } from "../../src/config/economy.js";
import { SPRINT_TICKETS } from "../../src/config/employment.js";
import { FURNITURE, HOMES, SLOTS, STARTER_HOME, UPKEEP } from "../../src/config/homes.js";
import { upkeepHome, upkeepOf } from "../../src/modules/housing/domain/upkeep.js";
import { payslipOf, totalOf, withUpkeep, type DoneTicket } from "../../src/modules/payroll/domain/payslip.js";

const done = (n: number, submissions = 1): DoneTicket[] => Array.from({ length: n }, (_, i) => ({ code: `t${i}`, submissions }));
const home = (code: string) => HOMES.find((h) => h.code === code)!;

describe("the catalogue of homes and furniture", () => {
  it("has one free home, and every dearer one costs more, needs more upkeep and has more in it", () => {
    expect(HOMES.filter((h) => h.price === 0).map((h) => h.code)).toEqual([STARTER_HOME]);
    expect(HOMES.slice(1).map((h) => [h.price, h.upkeep])).toEqual([[60_000, 600], [180_000, 1500], [450_000, 4000]]);
    HOMES.slice(1).forEach((h, i) => {
      expect(h.price).toBeGreaterThan(HOMES[i]!.price);
      expect(h.upkeep).toBeGreaterThan(HOMES[i]!.upkeep);
      expect(h.equipment).toEqual(expect.arrayContaining([...HOMES[i]!.equipment]));
      expect(h.equipment.length).toBeGreaterThan(HOMES[i]!.equipment.length);
    });
  });

  it("has codes that fit the database, each once, and something for every place", () => {
    const codes = [...HOMES, ...FURNITURE].map((x) => x.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(code).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const code of codes) expect(code.length).toBeLessThanOrEqual(40);
    expect(new Set(FURNITURE.map((f) => f.slot))).toEqual(new Set(SLOTS));
    for (const { price } of FURNITURE) expect(Number.isInteger(price) && price >= 500 && price <= 12_000).toBe(true);
  });
});

describe("upkeep", () => {
  it("counts for the dearest home owned, wherever one lives, and never for the free one", () => {
    expect(upkeepHome([])).toBeNull();
    expect(upkeepHome([STARTER_HOME, "gone-from-the-catalogue"])).toBeNull();
    expect(upkeepHome([STARTER_HOME, "luxury-home", "improved-apartment"])?.code).toBe("luxury-home");
  });

  it("never exceeds the payslip: at most the share of it, whatever is owned and however little was earned", () => {
    for (const { base, ticket } of [SPRINT_PAY.INTERNSHIP, SPRINT_PAY.JUNIOR, SPRINT_PAY.JUNIOR_PLUS, SPRINT_PAY.MIDDLE]) {
      for (const h of HOMES) {
        for (const n of [1, 2, 3]) {
          const earned = payslipOf({ pay: base, ticketBonus: ticket }, SPRINT_TICKETS, done(n));
          const items = withUpkeep(earned, h);
          const kept = totalOf(earned) - totalOf(items);
          expect(kept).toBe(Math.min(h.upkeep, Math.floor((totalOf(earned) * UPKEEP.maxPercent) / 100)));
          expect(totalOf(items)).toBeGreaterThan(0);
          expect(items.filter((i) => i.kind === "UPKEEP")).toHaveLength(h.upkeep > 0 ? 1 : 0);
        }
      }
    }
    for (let earned = 0; earned < 200; earned += 1) expect(earned - upkeepOf(home("luxury-home"), earned)).toBeGreaterThanOrEqual(earned / 2);
  });

  it("is a last line of its own, below zero, and leaves an empty payslip empty", () => {
    const earned = payslipOf({ pay: 10_000, ticketBonus: 700 }, SPRINT_TICKETS, done(SPRINT_TICKETS));
    expect(withUpkeep(earned, home("improved-apartment")).at(-1)).toEqual({ kind: "UPKEEP", home: "improved-apartment", amount: -600 });
    expect(withUpkeep(earned, null)).toEqual(earned);
    expect(withUpkeep([], home("luxury-home"))).toEqual([]);
  });

  it("leaves most of a full sprint to whoever lives within their means", () => {
    // Improved apartment on a junior's pay, premium on a junior+'s, luxury on a middle's: at most a quarter.
    for (const [level, code] of [["JUNIOR", "improved-apartment"], ["JUNIOR_PLUS", "premium-apartment"], ["MIDDLE", "luxury-home"]] as const) {
      const { base, ticket } = SPRINT_PAY[level];
      const earned = totalOf(payslipOf({ pay: base, ticketBonus: ticket }, SPRINT_TICKETS, done(SPRINT_TICKETS, 3)));
      expect(upkeepOf(home(code), earned) / earned, code).toBeLessThan(0.25);
    }
  });
});
