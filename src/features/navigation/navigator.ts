import type { Transport } from "./graph/graph";
import { live } from "./live";
import { Follower } from "./route/follower";
import { planRoute, type Origin } from "./route/planner";
import type { Outcome, Step } from "./route/route";
import { useNavigationStore, type Announcement } from "./store";

export interface TravellerRules {
  /** Metres beside the route that are still on it: a wide road, a pavement. */
  lost: number;
  /** Metres back along the route after which another way is better than turning. */
  back: number;
  /** Metres from the destination that count as being there. */
  arrive: number;
  /** An instruction is said this far ahead, and again right before it. */
  say: readonly [early: number, late: number];
  /** Further than this there is nothing to do but go on. */
  straight: number;
}
export const RULES: Record<Transport, TravellerRules> = {
  car: { lost: 22, back: 30, arrive: 11, say: [150, 45], straight: 320 },
  walk: { lost: 15, back: 20, arrive: 3.5, say: [40, 12], straight: 130 },
};
/** At least this long between two calculations of a route that was left, ms. */
export const COOLDOWN = 2500;
/** A move that no car makes between two looks: fast travel or a respawn. */
const JUMP = 45;
/** A car that cannot get nearer than this leaves the rest to be walked, metres. */
const WALK_ON = 30;
const ARRIVED_SHOWN = 9000;

export const roundMetres = (m: number) => (m >= 1000 ? Math.round(m / 100) * 100 : m >= 100 ? Math.round(m / 10) * 10 : Math.max(0, Math.round(m / 5) * 5));

/**
 * Keeps the route to the waypoint right: plans it, follows the player along it, says what comes next, plans again when the
 * player leaves it or changes between car and foot, and ends it at the destination. Looks a few times a second; a route is
 * only calculated for one of those reasons.
 */
export class Navigator {
  private readonly plan: typeof planRoute;
  private follower: Follower | null = null;
  private plannedAt = -Infinity;
  private plannedFrom: Origin | null = null;
  private last: Origin | null = null;
  private furthest = 0;
  /** Waypoint and transport the present answer belongs to. */
  private answered: { waypoint: object; transport: Transport } | null = null;
  private said = new Set<string>();
  private arrivedAt = 0;

  constructor(plan: typeof planRoute = planRoute) {
    this.plan = plan;
  }

  /** `at`: null while there is no 3D world to be in. */
  look(now: number, at: Origin | null, transport: Transport): void {
    const store = useNavigationStore;
    const { waypoint, status } = store.getState();
    if (store.getState().transport !== transport) store.setState({ transport });
    if (!waypoint) {
      this.follower = this.answered = null;
      if (status === "arrived" && now - this.arrivedAt > ARRIVED_SHOWN) store.getState().clear();
      return;
    }
    if (!at) {
      if (status !== "failed") store.setState({ status: "failed", failure: "no-player" });
      return;
    }
    const jumped = this.last !== null && Math.hypot(at.x - this.last.x, at.z - this.last.z) > JUMP;
    this.last = at;
    const fresh = this.answered?.waypoint !== waypoint || this.answered.transport !== transport;
    if (fresh) return this.calculate(now, at, transport, false);

    if (status === "failed" || status === "park" || !this.follower) {
      // The same answer again unless something changed: only after moving on, and not at once.
      const from = this.plannedFrom!;
      const moved = Math.hypot(at.x - from.x, at.z - from.z);
      if (store.getState().failure === "no-player" || (moved > WALK_ON + 10 && now - this.plannedAt > COOLDOWN)) this.calculate(now, at, transport, false);
      return;
    }
    const rules = RULES[transport];
    const { route } = this.follower;
    const { along, off } = this.follower.update(at.x, at.z, rules.lost);
    const left = off > rules.lost || along < this.furthest - rules.back;
    if (left && (jumped || now - this.plannedAt > COOLDOWN)) return this.calculate(now, at, transport, true);
    if (left) return;
    this.furthest = Math.max(this.furthest, along);
    live.along = along;
    const remaining = route.length - along;
    if (remaining < rules.arrive && Math.hypot(at.x - route.end[0], at.z - route.end[1]) < rules.arrive * 1.5) return this.arrive(now, at, route.gap);
    this.report(route.steps, along, remaining, rules);
  }

  private calculate(now: number, at: Origin, transport: Transport, again: boolean): void {
    const store = useNavigationStore;
    const waypoint = store.getState().waypoint!;
    this.answered = { waypoint, transport };
    this.plannedAt = now;
    this.plannedFrom = at;
    this.said = new Set();
    this.furthest = 0;
    const outcome: Outcome = this.plan(at, waypoint, transport);
    if (!outcome.ok) {
      this.follower = null;
      store.setState({ status: "failed", failure: outcome.reason, route: null, next: null, remaining: 0 });
      this.announce({ kind: "failed" });
      return;
    }
    const { route } = outcome;
    this.follower = new Follower(route);
    live.along = 0;
    store.setState({ status: "active", failure: null, route });
    if (again) this.announce({ kind: "rerouted" });
    this.report(route.steps, 0, route.length, RULES[transport]);
  }

  private arrive(now: number, at: Origin, gap: number): void {
    const store = useNavigationStore;
    if (this.answered?.transport === "car" && gap > WALK_ON) {
      this.follower = null;
      this.plannedAt = now;
      this.plannedFrom = at;
      store.setState({ status: "park", route: null, next: null, remaining: roundMetres(gap) });
      this.announce({ kind: "park", metres: roundMetres(gap) });
      return;
    }
    this.follower = this.answered = null;
    this.arrivedAt = now;
    store.setState({ status: "arrived", waypoint: null, route: null, next: null, remaining: 0 });
    this.announce({ kind: "arrived" });
  }

  private report(steps: readonly Step[], along: number, remaining: number, rules: TravellerRules): void {
    const index = steps.findIndex((s) => s.along > along + 1);
    const step = steps[index] ?? steps.at(-1)!;
    const exact = Math.max(0, step.along - along);
    const metres = roundMetres(exact);
    const kind = exact > rules.straight ? "straight" : step.kind;
    const state = useNavigationStore.getState();
    const left = roundMetres(remaining);
    if (state.next?.kind !== kind || state.next.metres !== metres || state.next.exit !== step.exit || state.remaining !== left) {
      useNavigationStore.setState({ next: { kind, metres, ...(step.exit !== undefined && kind !== "straight" && { exit: step.exit }) }, remaining: left });
    }
    const [early, late] = rules.say;
    const when = exact <= late ? "late" : exact <= early ? "early" : null;
    if (!when || step.kind === "arrive") return;
    const key = `${step.along.toFixed(1)}:${when}`;
    if (this.said.has(key)) return;
    this.said.add(key);
    this.announce({ kind: "step", step: step.kind, exit: step.exit, metres: when === "late" ? 0 : metres });
  }

  private announce(what: Omit<Announcement, "serial">): void {
    useNavigationStore.setState((s) => ({ announcement: { ...what, serial: (s.announcement?.serial ?? 0) + 1 } }));
  }
}
