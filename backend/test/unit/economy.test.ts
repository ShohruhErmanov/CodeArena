import { describe, expect, it } from "vitest";
import { JOBS, PRODUCTS, REPAINT, STOPS, VENUES, type DeskJob, type RouteJob } from "../../src/config/economy.js";
import { loadConfig } from "../../src/config/env.js";
import { leastTime, metres, payAfter, planShift, type Dice } from "../../src/modules/jobs/domain/work.js";

/** Repeatable dice: every test run sees the same shifts. */
function dice(seed: number): Dice {
  let state = seed;
  return (below) => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return (state >>> 8) % below;
  };
}
const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);
const routes = JOBS.filter((j): j is RouteJob => j.kind === "ROUTE");
const desks = JOBS.filter((j): j is DeskJob => j.kind === "DESK");

describe("starting balance", () => {
  const env = { DATABASE_URL: "postgresql://x", JWT_SECRET: "x".repeat(40) };
  it("is 5,000 unless configured, and never nonsense", () => {
    expect(loadConfig(env).startingBalance).toBe(5000);
    expect(loadConfig({ ...env, STARTING_BALANCE: "750" }).startingBalance).toBe(750);
    for (const bad of ["-1", "1.5", "many", "99999999"]) expect(() => loadConfig({ ...env, STARTING_BALANCE: bad })).toThrow(/STARTING_BALANCE/);
  });
});

describe("configuration", () => {
  it("has whole positive prices and pays, and unique codes", () => {
    for (const price of [REPAINT.price, ...PRODUCTS.map((p) => p.price)]) expect(Number.isInteger(price) && price > 0).toBe(true);
    for (const list of [JOBS, PRODUCTS]) expect(new Set(list.map((x) => x.code)).size).toBe(list.length);
    expect(new Set(STOPS.map((s) => s.id)).size).toBe(STOPS.length);
    for (const job of JOBS) expect(job.dailyLimit * job.cooldownSeconds * job.timeLimitSeconds).toBeGreaterThan(0);
  });
});

describe("route jobs", () => {
  it.each(routes.map((j) => [j.code, j] as const))("%s: different stops, each as far as the job says", (_, job) => {
    for (const seed of SEEDS) {
      const { plan, reward, seconds } = planShift(job, dice(seed));
      if (plan.kind !== "ROUTE") throw new Error("not a route");
      expect(new Set(plan.stops).size).toBe(job.legs.length);
      plan.stops.forEach((stop, i) => {
        const way = metres(i === 0 ? VENUES[job.venue] : plan.stops[i - 1]!, stop);
        expect(way).toBeGreaterThanOrEqual(job.legs[i]![0]);
        expect(way).toBeLessThanOrEqual(job.legs[i]![1]);
      });
      expect(reward).toBeGreaterThan(job.basePay);
      // Whatever the way, there is time for it: even at top speed the limit is far away.
      const least = plan.stops.reduce((sum, __, i) => sum + leastTime(job, plan, i), 0) / 1000;
      expect(seconds).toBeGreaterThan(least * 3);
    }
  });
  it("needs longer for a longer leg", () => {
    const job = routes.find((j) => j.code === "taxi-driver")!;
    const { plan } = planShift(job, dice(5));
    expect(leastTime(job, plan, 1)).toBeGreaterThan(leastTime(job, plan, 0));
    expect(leastTime(job, plan, 1)).toBeGreaterThan(9000);
  });
});

describe("desk jobs", () => {
  it("asks for the change of a payment that covers the goods", () => {
    const job = desks.find((j) => j.task === "CHANGE")!;
    for (const seed of SEEDS) {
      const { plan } = planShift(job, dice(seed));
      if (plan.kind !== "DESK") throw new Error("not a desk");
      expect(plan.tasks).toHaveLength(job.tasks);
      for (const { task, answer } of plan.tasks) {
        if (task.kind !== "CHANGE") throw new Error("wrong task");
        expect(answer).toBe(task.paid - task.items.reduce((sum, i) => sum + i.price * i.quantity, 0));
        expect(answer).toBeGreaterThan(0);
        expect(new Set(task.items.map((i) => i.code)).size).toBe(task.items.length);
      }
    }
  });
  it("has exactly one wrong line in an invoice, and asks for its right total", () => {
    const job = desks.find((j) => j.task === "INVOICE")!;
    for (const seed of SEEDS) {
      const { plan } = planShift(job, dice(seed));
      if (plan.kind !== "DESK") throw new Error("not a desk");
      for (const { task, answer } of plan.tasks) {
        if (task.kind !== "INVOICE") throw new Error("wrong task");
        const wrong = task.lines.filter((l) => l.total !== l.quantity * l.price);
        expect(wrong).toHaveLength(1);
        expect(answer).toBe(wrong[0]!.quantity * wrong[0]!.price);
        expect(wrong[0]!.total).toBeGreaterThan(0);
      }
    }
  });
  it("pays less for every mistake, and something as long as the shift may go on", () => {
    for (const job of desks) {
      const pays = Array.from({ length: job.maxMistakes + 1 }, (_, m) => payAfter(job, job.pay, m));
      expect(pays[0]).toBe(job.pay);
      for (let i = 1; i < pays.length; i += 1) expect(pays[i]!).toBeLessThan(pays[i - 1]!);
      expect(pays.at(-1)!).toBeGreaterThan(0);
    }
  });
});
