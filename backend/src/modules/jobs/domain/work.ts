import { STOPS, TASK_SECONDS, TOP_SPEED, VENUES, type DeskJob, type Job, type RouteJob, type Stop } from "../../../config/economy.js";

/** Whole number from 0 up to, not including, `below`. */
export type Dice = (below: number) => number;

export interface ChangeTask {
  kind: "CHANGE";
  items: { code: string; price: number; quantity: number }[];
  paid: number;
}
/** One line's total is wrong; the right one is asked for. */
export interface InvoiceTask {
  kind: "INVOICE";
  lines: { quantity: number; price: number; total: number }[];
}
export type Task = ChangeTask | InvoiceTask;

/** Stored with the shift. `answer` never leaves the server. */
export type Plan = { kind: "ROUTE"; stops: Stop[] } | { kind: "DESK"; tasks: { task: Task; answer: number }[] };

interface Point { x: number; z: number }
export const metres = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/** A way through as many stops as the job has legs, each as far from the last as the job says. */
export function planStops(job: RouteJob, dice: Dice): Stop[] {
  const from = (at: Point, leg: number, used: readonly Stop[]): Stop[] | null => {
    const range = job.legs[leg];
    if (!range) return [];
    const near = STOPS.filter((s) => !used.includes(s) && metres(at, s) >= range[0] && metres(at, s) <= range[1]);
    while (near.length > 0) {
      const [stop] = near.splice(dice(near.length), 1);
      const rest = from(stop!, leg + 1, [...used, stop!]);
      if (rest) return [stop!, ...rest];
    }
    return null;
  };
  const stops = from(VENUES[job.venue], 0, []);
  if (!stops) throw new Error(`No route for ${job.code}`);
  return stops;
}

const GOODS = [
  { code: "bread", price: 12 }, { code: "coffee", price: 18 }, { code: "cake", price: 27 }, { code: "juice", price: 16 }, { code: "sandwich", price: 34 }, { code: "water", price: 7 }, { code: "salad", price: 41 },
] as const;

function changeTask(dice: Dice) {
  const goods = [...GOODS];
  const items = Array.from({ length: 2 + dice(2) }, () => ({ ...goods.splice(dice(goods.length), 1)[0]!, quantity: 1 + dice(4) }));
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  // Paid with notes: the next full fifty, now and then one more.
  const paid = (Math.floor(total / 50) + 1 + dice(2)) * 50;
  return { task: { kind: "CHANGE" as const, items, paid }, answer: paid - total };
}

function invoiceTask(dice: Dice) {
  const lines = Array.from({ length: 5 }, () => {
    const [quantity, price] = [3 + dice(17), 12 + dice(78)];
    return { quantity, price, total: quantity * price };
  });
  const wrong = lines[dice(lines.length)]!;
  const answer = wrong.total;
  wrong.total += (dice(2) === 0 ? 1 : -1) * [1, 9, 10, 18, 20, 30][dice(6)]!;
  return { task: { kind: "INVOICE" as const, lines }, answer };
}

/** What a new shift consists of, what it pays and how long it may take. */
export function planShift(job: Job, dice: Dice): { plan: Plan; reward: number; seconds: number } {
  if (job.kind === "DESK") {
    const tasks = Array.from({ length: job.tasks }, () => (job.task === "CHANGE" ? changeTask(dice) : invoiceTask(dice)));
    return { plan: { kind: "DESK", tasks }, reward: job.pay, seconds: job.timeLimitSeconds };
  }
  const stops = planStops(job, dice);
  const way = stops.reduce((sum, stop, i) => sum + metres(i === 0 ? VENUES[job.venue] : stops[i - 1]!, stop), 0);
  return {
    plan: { kind: "ROUTE", stops },
    reward: Math.round((job.basePay + job.payPerMetre * way) / 10) * 10,
    seconds: job.secondsPerMetre ? Math.round(60 + job.secondsPerMetre * way) : job.timeLimitSeconds,
  };
}

/** Milliseconds that the next step takes at the very least: the way at top speed, or reading a task. */
export function leastTime(job: Job, plan: Plan, step: number): number {
  if (plan.kind === "DESK" || job.kind === "DESK") return TASK_SECONDS * 1000;
  const to = plan.stops[step];
  if (!to) return 0;
  // From the edge of one place to the edge of the next.
  const way = metres(step === 0 ? VENUES[job.venue] : plan.stops[step - 1]!, to) - 2 * job.radius;
  return Math.max(0, Math.round((way / TOP_SPEED) * 1000));
}

export const payAfter = (job: DeskJob, reward: number, mistakes: number) => Math.round((reward * (100 - mistakes * job.mistakePercent)) / 100);
