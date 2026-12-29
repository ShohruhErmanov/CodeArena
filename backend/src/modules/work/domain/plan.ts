import type { Ticket } from "../content/types.js";

type Planned = Pick<Ticket, "code" | "needs">;

/** Tickets that are left in a pool, in its order. */
export const remaining = <T extends Planned>(pool: readonly T[], done: ReadonlySet<string>): T[] => pool.filter((t) => !done.has(t.code));

/** What a ticket still waits for. */
export const waitsFor = ({ needs }: Planned, done: ReadonlySet<string>): string[] => needs.filter((code) => !done.has(code));

export const sprintSize = (pool: readonly Planned[], done: ReadonlySet<string>, full: number): number => Math.min(full, remaining(pool, done).length);

/** The pool is in an order in which nothing waits for a later ticket, so its beginning is always a possible plan. */
export const suggested = (pool: readonly Planned[], done: ReadonlySet<string>, full: number): string[] => remaining(pool, done).slice(0, full).map((t) => t.code);

/** A plan fills the sprint with different open tickets of the pool, and whatever one of them waits for is done or planned with it. */
export function isPlan(codes: readonly string[], pool: readonly Planned[], done: ReadonlySet<string>, full: number): boolean {
  const chosen = remaining(pool, done).filter((t) => codes.includes(t.code));
  return codes.length > 0 && codes.length === sprintSize(pool, done, full) && chosen.length === codes.length && chosen.every((t) => waitsFor(t, done).every((code) => codes.includes(code)));
}
