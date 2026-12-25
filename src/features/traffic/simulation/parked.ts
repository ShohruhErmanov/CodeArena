import type { RoadNetwork } from "../network/network";
import type { LaneId, Pose } from "../types";

/** A car that stands still, as circles of the collision world. */
export interface ParkedObstacle {
  id: string;
  circles: readonly { x: number; z: number; r: number }[];
}

/** A parked car on a lane: from where to where, and how far to the side a car must drive to get past it. */
export interface LaneBlock {
  id: string;
  from: number;
  to: number;
  /** Metres to the right of the lane's middle (negative: left). */
  side: number;
  /** Whether the oncoming lane is needed for it. */
  usesOpposite: boolean;
  /** There is no way past. */
  closed: boolean;
}

/** Half the widest traffic car with mirrors, and the space left beside a parked car. */
const HALF = 1;
const CLEAR = 0.22;
const pose: Pose = { x: 0, z: 0, yaw: 0 };

/** Every lane on which a parked car stands in the way. */
export function blocksOf(network: RoadNetwork, parked: readonly ParkedObstacle[]): Map<LaneId, LaneBlock[]> {
  const blocks = new Map<LaneId, LaneBlock[]>();
  for (const lane of network.lanes.values()) {
    for (const car of parked) {
      const middle = car.circles[0];
      if (!middle) continue;
      const near = lane.path.project(middle.x, middle.z);
      if (near.distance > 9) continue;
      let from = Infinity;
      let to = -Infinity;
      let leftOf = Infinity; // how far left / right a car has to be to miss all circles
      let rightOf = -Infinity;
      for (const c of car.circles) {
        const at = lane.path.project(c.x, c.z);
        if (at.distance > HALF + CLEAR * 0.6 + c.r) continue;
        const reach = c.r + 0.4;
        if (at.s <= 0 || at.s >= lane.path.length) {
          // Beside the end of the lane: the next lane sees it.
          lane.path.pose(at.s, pose);
          const along = (c.x - pose.x) * Math.sin(pose.yaw) + (c.z - pose.z) * Math.cos(pose.yaw);
          if (Math.abs(along) > reach) continue;
        }
        from = Math.min(from, at.s - reach);
        to = Math.max(to, at.s + reach);
      }
      if (to < from) continue;
      for (const c of car.circles) {
        const at = lane.path.project(c.x, c.z);
        leftOf = Math.min(leftOf, at.side - c.r - HALF - CLEAR);
        rightOf = Math.max(rightOf, at.side + c.r + HALF + CLEAR);
      }
      const canLeft = leftOf >= -(lane.room.left - HALF + 0.05);
      const canRight = rightOf <= lane.room.right - HALF - 0.05;
      const side = canRight && (!canLeft || Math.abs(rightOf) < Math.abs(leftOf)) ? rightOf : leftOf;
      const closed = !canLeft && !canRight;
      // The middle of the road is half the difference of the two sides away.
      const middleLine = -(lane.room.left - lane.room.right) / 2;
      const usesOpposite = !closed && lane.opposite !== null && side - HALF < middleLine + 0.1;
      const list = blocks.get(lane.id) ?? [];
      list.push({ id: car.id, from: Math.max(0, from), to: Math.min(lane.path.length, to), side, usesOpposite, closed });
      list.sort((a, b) => a.from - b.from);
      blocks.set(lane.id, list);
    }
  }
  return blocks;
}

/** Metres that are needed to drive to the side of a parked car, and to be back in the own half of the road. */
export const swerveOf = (side: number): number => 1.5 + Math.abs(side) * 2.8;
/** The front bumper is a car's length further when the rear has passed. */
const returnOf = (side: number): number => 5.2 + 1 + Math.abs(side) * 1.2;

/**
 * A stretch where parked cars leave room for one direction at a time. Whoever wants through needs it to be free of
 * oncoming traffic, and does not drive in without room behind it.
 */
export interface Narrow {
  /** The stretch on the lane of each direction. */
  spans: ReadonlyMap<LaneId, { from: number; to: number }>;
  /** Directions that have the parked car on their own side: they let the others go first. */
  blocked: ReadonlySet<LaneId>;
  /** Vehicles on their way through, all in the lane of the same direction. */
  inside: Set<number>;
  way: LaneId | null;
}

/** Narrow stretches from the parked cars; two that are close together are one, or drivers would meet between them. */
export function narrowsOf(network: RoadNetwork, blocks: ReadonlyMap<LaneId, readonly LaneBlock[]>): Narrow[] {
  const pairs = new Map<LaneId, { from: number; to: number; blocked: Set<LaneId> }[]>();
  for (const [id, list] of blocks) {
    const lane = network.lanes.get(id)!;
    for (const b of list) {
      if (!b.usesOpposite) continue;
      const first = id < lane.opposite! ? id : lane.opposite!;
      let [from, to] = [Math.max(0, b.from - swerveOf(b.side)), Math.min(lane.path.length, b.to + returnOf(b.side))];
      if (first !== id) [from, to] = [across(network, id, first, to), across(network, id, first, from)];
      const all = pairs.get(first) ?? [];
      pairs.set(first, all);
      all.push({ from, to, blocked: new Set([id]) });
    }
  }
  const narrows: Narrow[] = [];
  for (const [first, list] of pairs) {
    list.sort((p, q) => p.from - q.from);
    const other = network.lanes.get(first)!.opposite!;
    for (let i = 0; i < list.length; i += 1) {
      const span = list[i]!;
      while (list[i + 1] && list[i + 1]!.from < span.to + 9) {
        const next = list[(i += 1)]!;
        span.to = Math.max(span.to, next.to);
        for (const id of next.blocked) span.blocked.add(id);
      }
      const theirs = { from: across(network, first, other, span.to), to: across(network, first, other, span.from) };
      narrows.push({ spans: new Map([[first, { from: span.from, to: span.to }], [other, theirs]]), blocked: span.blocked, inside: new Set(), way: null });
    }
  }
  return narrows;
}

/** The place on another lane beside a place on this one. */
function across(network: RoadNetwork, from: LaneId, to: LaneId, s: number): number {
  network.lanes.get(from)!.path.pose(s, pose);
  return network.lanes.get(to)!.path.project(pose.x, pose.z).s;
}
