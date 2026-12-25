import type { LaneId } from "../types";
import type { Lane, RoadNetwork } from "./network";

export interface RouteOptions {
  /** Lanes that cannot be driven now. */
  closed?: (lane: LaneId) => boolean;
  /** Factor on the time of a lane: different drivers prefer different ways. */
  taste?: (lane: LaneId) => number;
  /** Seconds lost on a lane now: queues and narrow places. */
  delay?: (lane: LaneId) => number;
}

/** Fastest speed anywhere: the estimate of A* never exceeds the real time. */
const TOP = 60 / 3.6;
/** Seconds that a junction costs on average. */
const DELAY = { turn: 3, arc: 0 } as const;

const timeOf = (lane: Lane) => lane.path.length / Math.min(TOP, lane.limit) + (lane.kind === "road" ? 0 : DELAY[lane.kind]);

/** Quickest way from the end of one lane to a destination lane (A*). The result begins behind `from` and ends with `to`. */
export function findRoute(network: RoadNetwork, from: LaneId, to: LaneId, { closed, taste, delay }: RouteOptions = {}): Lane[] | null {
  const lanes = network.lanes;
  const goal = lanes.get(to)!.path.points[0]!;
  const guess = (lane: Lane) => {
    const p = lane.path.points.at(-1)!;
    return Math.hypot(p[0] - goal[0], p[1] - goal[1]) / TOP;
  };
  const best = new Map<LaneId, number>([[from, 0]]);
  const came = new Map<LaneId, LaneId>();
  const open: { id: LaneId; cost: number; total: number }[] = [{ id: from, cost: 0, total: guess(lanes.get(from)!) }];
  while (open.length > 0) {
    let least = 0;
    for (let i = 1; i < open.length; i += 1) if (open[i]!.total < open[least]!.total) least = i;
    const { id, cost } = open[least]!;
    open[least] = open.at(-1)!;
    open.pop();
    if (cost > best.get(id)!) continue;
    for (const next of lanes.get(id)!.next) {
      if (next === to) {
        const way = [lanes.get(to)!];
        for (let at = id; at !== from; at = came.get(at)!) way.push(lanes.get(at)!);
        return way.reverse();
      }
      if (closed?.(next)) continue;
      const lane = lanes.get(next)!;
      const total = cost + timeOf(lane) * Math.max(1, taste?.(next) ?? 1) + (delay?.(next) ?? 0);
      if (total >= (best.get(next) ?? Infinity)) continue;
      best.set(next, total);
      came.set(next, id);
      open.push({ id: next, cost: total, total: total + guess(lane) });
    }
  }
  return null;
}
