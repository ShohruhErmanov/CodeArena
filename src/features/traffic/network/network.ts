import type { Conflict, JunctionId, LaneCrossing, LaneId, Pose, Turn } from "../types";
import { CIRCLES, CITY_LIMIT, KMH, MARKET_CROSSING, QUARTER_CROSSING, RANK, RING_WALKS, roadLines, type Circle, type RoadKind, type RoadLine } from "./cityRoads";
import { CITY_EDGE } from "@/features/world/openworld/plan";
import { angleBetween, bend, forward, Path, right, type Point } from "./path";

/**
 * The road graph. Lanes are its edges: `road` lanes between junctions, `turn` lanes through a junction, `arc` lanes of a
 * roundabout. A lane ends at the stop line of the junction in front of it. Built once from the city's own layout.
 */
export interface Lane {
  id: LaneId;
  kind: "road" | "turn" | "arc";
  road: string;
  roadKind: RoadKind;
  path: Path;
  limit: number;
  next: LaneId[];
  prev: LaneId[];
  /** The junction a turn or arc belongs to; for a road lane the one at its end. */
  junction: JunctionId;
  turn: Turn;
  /** Carriageway to the left and right of the lane's middle, metres. The oncoming lane is part of the left. */
  room: { left: number; right: number };
  /** The lane of the oncoming traffic beside this one. */
  opposite: LaneId | null;
  conflicts: Conflict[];
  /** Conflicting lanes whose traffic goes first. */
  yieldsTo: Set<LaneId>;
  crossings: LaneCrossing[];
  /** Highest comfortable speed at every metre, braking for the bends ahead included. */
  speeds: Float32Array;
}

export interface Arm {
  id: string;
  road: string;
  kind: RoadKind;
  /** On the middle of the road at the stop line, looking away from the junction. */
  pose: Pose;
  half: number;
  /** Lane that comes to the junction here, and the one that leaves it. */
  arrives: LaneId | null;
  leaves: LaneId | null;
  /** Traffic light phase of the arm; -1 without lights. */
  group: number;
}

export type JunctionShape = "four-way" | "three-way" | "bend" | "side-street" | "roundabout" | "ring";

export interface Junction {
  id: JunctionId;
  x: number;
  z: number;
  /** Everything of it lies within this distance. */
  radius: number;
  shape: JunctionShape;
  signals: boolean;
  arms: Arm[];
  /** All turn and arc lanes. */
  lanes: LaneId[];
  /** Nobody enters unless there is room behind it. Off where cars only join a queue. */
  keepClear: boolean;
  /** Most vehicles on a roundabout at once, so that it can always turn. */
  capacity: number;
}

export interface Crossing {
  id: string;
  x: number;
  z: number;
  /** Direction people walk in. */
  ux: number;
  uz: number;
  /** Half its length in that direction, and half its depth. */
  half: number;
  depth: number;
  painted: boolean;
  junction: JunctionId;
  /** Arm it crosses, or null on the ring road. */
  arm: string | null;
  lanes: LaneId[];
}

export interface RoadNetwork {
  lanes: ReadonlyMap<LaneId, Lane>;
  junctions: ReadonlyMap<JunctionId, Junction>;
  crossings: readonly Crossing[];
}

/** Metres between the edge of the pavement of a crossing road and the stop line; the zebra lies between them. */
const STOP_BEFORE = 3.8;
const ZEBRA_BEFORE = 1.6;
/** Where lanes end at the narrow side streets of the old city, from the middle of the other road. */
const AT_QUARTER = { avenue: 6, quarter: 8.6, bend: 7.5 } as const;
/** Two paths nearer than this cannot be used at the same time, metres between their middles. */
export const CONFLICT_DISTANCE = 2.25;
/** Sideways acceleration that is comfortable in bends, m/s², and the braking before them. */
const LATERAL = 2.1;
const EASY_BRAKING = 1.8;
const SLOWEST = 2.4;

interface Node {
  id: JunctionId;
  x: number;
  z: number;
  /** Where each road passes, metres along it. */
  passes: { line: RoadLine; at: number }[];
  bend: boolean;
}

function crossingOf(a: Path, b: Path): { x: number; z: number }[] {
  const found: { x: number; z: number }[] = [];
  const slack = 0.6;
  for (let i = 1; i < a.points.length; i += 1) {
    const [p, q] = [a.points[i - 1]!, a.points[i]!];
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
    const la = Math.hypot(dx, dz);
    for (let k = 1; k < b.points.length; k += 1) {
      const [r, s] = [b.points[k - 1]!, b.points[k]!];
      const [ex, ez] = [s[0] - r[0], s[1] - r[1]];
      const lb = Math.hypot(ex, ez);
      const cross = dx * ez - dz * ex;
      if (Math.abs(cross) < la * lb * 0.05) continue;
      const t = ((r[0] - p[0]) * ez - (r[1] - p[1]) * ex) / cross;
      const u = ((r[0] - p[0]) * dz - (r[1] - p[1]) * dx) / cross;
      if (t < -slack / la || t > 1 + slack / la || u < -slack / lb || u > 1 + slack / lb) continue;
      found.push({ x: p[0] + dx * t, z: p[1] + dz * t });
    }
  }
  return found;
}

/** Every place where roads meet, roundabouts apart. Two side streets that meet the avenue at nearly one place are one junction. */
function findNodes(lines: readonly RoadLine[]): Node[] {
  const nodes: Node[] = [];
  const add = (x: number, z: number, line: RoadLine) => {
    let node = nodes.find((n) => Math.hypot(n.x - x, n.z - z) < 6);
    if (!node) nodes.push((node = { id: "", x, z, passes: [], bend: false }));
    if (!node.passes.some((p) => p.line === line)) node.passes.push({ line, at: line.path.project(x, z).s });
  };
  lines.forEach((a, i) => {
    for (const b of lines.slice(i + 1)) {
      for (const { x, z } of crossingOf(a.path, b.path)) {
        if (CIRCLES.some((c) => Math.hypot(c.x - x, c.z - z) < c.line)) continue;
        add(x, z, a);
        add(x, z, b);
      }
    }
  });
  for (const line of lines.filter((l) => l.kind === "quarter")) {
    const [x, z] = line.path.points[1]!;
    nodes.push({ id: "", x, z, passes: [{ line, at: line.path.at[1]! }], bend: true });
  }
  for (const n of nodes) n.id = n.bend ? `${n.passes[0]!.line.id}-bend` : n.passes.map((p) => p.line.id).sort().join("+");
  // Two roads may meet twice: north and south.
  for (const n of nodes) if (nodes.some((o) => o !== n && o.id === n.id)) n.id += n.z < 0 ? "@north" : "@south";
  return nodes;
}

interface Cut {
  line: RoadLine;
  /** Metres along the road, and the way that leads away from the junction. */
  at: number;
  way: 1 | -1;
  node: JunctionId;
  arm: Arm;
}

const wrap = (line: RoadLine, s: number) => (line.closed ? ((s % line.path.length) + line.path.length) % line.path.length : s);

function cutAt(line: RoadLine, s: number, way: 1 | -1, node: JunctionId): Cut {
  const at = wrap(line, s);
  const pose = line.path.pose(at);
  if (way < 0) pose.yaw += Math.PI;
  const side = Math.abs(Math.sin(pose.yaw)) > Math.abs(Math.cos(pose.yaw)) ? (Math.sin(pose.yaw) > 0 ? "e" : "w") : Math.cos(pose.yaw) > 0 ? "s" : "n";
  const arm: Arm = { id: `${node}/${side}`, road: line.id, kind: line.kind, pose, half: line.half(pose.x, pose.z).road, arrives: null, leaves: null, group: -1 };
  return { line, at, way, node, arm };
}

/** The arms of a junction: along each road until the other ones, their pavements and the zebra crossing are behind. */
function armsOf(node: Node): Cut[] {
  if (node.bend) {
    const { line, at } = node.passes[0]!;
    return [cutAt(line, at - AT_QUARTER.bend, -1, node.id), cutAt(line, at + AT_QUARTER.bend, 1, node.id)];
  }
  const cuts: Cut[] = [];
  for (const { line, at } of node.passes) {
    const others = node.passes.filter((p) => p.line !== line).map((p) => p.line);
    for (const way of [-1, 1] as const) {
      const clear = (s: number) => {
        const { x, z } = line.path.pose(wrap(line, s));
        return others.every((other) => {
          const away = other.path.project(x, z).distance;
          if (other.kind === "quarter") return away >= AT_QUARTER.avenue;
          return away >= (line.kind === "quarter" ? AT_QUARTER.quarter : other.half(x, z).walk + STOP_BEFORE);
        });
      };
      let s = at;
      const end = way > 0 ? line.path.length : 0;
      while (!clear(s) && (line.closed || (end - s) * way > 0)) s += way * 0.05;
      // A few metres that stick out beyond a junction are not a road.
      const { x, z } = line.path.pose(wrap(line, s));
      const inner = CIRCLES[0]!.line + 1;
      const beside = Math.hypot(x, z) < inner;
      if (!line.closed && !beside && (end - s) * way < 12) continue;
      // Beside the plaza the lane to the ring's stop line begins right behind the side street.
      if (beside) s += way * (Math.hypot(x, z) - inner);
      cuts.push(cutAt(line, s, way, node.id));
    }
  }
  return cuts;
}

function circleArms(circle: Circle, lines: readonly RoadLine[]): Cut[] {
  const cuts: Cut[] = [];
  for (const line of lines) {
    const near = line.path.project(circle.x, circle.z);
    if (near.distance > circle.drive) {
      // The avenues begin 30 m from the middle of the plaza.
      if (!(circle.signals && near.distance < 31)) continue;
    }
    for (const way of [-1, 1] as const) {
      let s = near.s;
      const end = way > 0 ? line.path.length : 0;
      const away = () => {
        const p = line.path.pose(wrap(line, s));
        return Math.hypot(p.x - circle.x, p.z - circle.z);
      };
      while (away() < circle.line && (line.closed || (end - s) * way > 0)) s += way * 0.05;
      if (!line.closed && (end - s) * way < 5) continue;
      cuts.push(cutAt(line, s, way, circle.id));
    }
  }
  return cuts;
}

/** Middle of the lane from the middle of the road: a little nearer to the centre than to the kerb on wide roads. */
const laneOffset = (half: number) => (half > 5 ? half * 0.485 : half / 2);

/** The two lanes of the road between two junctions. */
function layRoad(line: RoadLine, from: Cut, to: Cut, add: (lane: Lane) => void): void {
  const length = line.closed && to.at < from.at ? to.at + line.path.length - from.at : to.at - from.at;
  if (length < 0.2) throw new Error(`${line.id}: junctions ${from.node} and ${to.node} overlap`);
  const count = Math.max(1, Math.ceil(length / 2));
  const sides = [1, -1].map((side) =>
    Array.from({ length: count + 1 }, (_, i): Point => {
      const p = line.path.pose(wrap(line, from.at + (length * i) / count));
      const [rx, rz] = right(p.yaw);
      const offset = laneOffset(line.half(p.x, p.z).road) * side;
      return [p.x + rx * offset, p.z + rz * offset];
    }),
  );
  const base = `${line.id}:${from.arm.id}>${to.arm.id}`;
  const middle = line.path.pose(wrap(line, from.at + length / 2));
  const { road } = line.half(middle.x, middle.z);
  const offset = laneOffset(road);
  [sides[0]!, sides[1]!.reverse()].forEach((points, i) => {
    const [start, end] = i === 0 ? [from, to] : [to, from];
    if (line.oneWay && line.oneWay !== (i === 0 ? 1 : -1)) return;
    const id = `${base}:${i === 0 ? "f" : "b"}`;
    add(emptyLane({ id, kind: "road", road: line.id, roadKind: line.kind, path: new Path(points), limit: Math.max(Math.abs(middle.x), Math.abs(middle.z)) < CITY_EDGE ? Math.min(line.limit, CITY_LIMIT) : line.limit, junction: end.node, turn: "straight", room: { left: road + offset, right: road - offset }, opposite: line.oneWay ? null : `${base}:${i === 0 ? "b" : "f"}` }));
    start.arm.leaves = id;
    end.arm.arrives = id;
  });
}

type LaneSeed = Pick<Lane, "id" | "kind" | "road" | "roadKind" | "path" | "limit" | "junction" | "turn" | "room" | "opposite">;
const emptyLane = (seed: LaneSeed): Lane => ({ ...seed, next: [], prev: [], conflicts: [], yieldsTo: new Set(), crossings: [], speeds: new Float32Array(0) });

/** How far the wheels of an ordinary car that follows a path leave the carriageway, metres. */
export function overrun(points: readonly Point[], arms: readonly { x: number; z: number; yaw: number; half: number }[]): number {
  const path = new Path(points);
  const [long, wide] = [2.65, 0.8];
  let worst = 0;
  const front: Pose = { x: 0, z: 0, yaw: 0 };
  const rear: Pose = { x: 0, z: 0, yaw: 0 };
  for (let s = 0; s <= path.length + long; s += 1.2) {
    path.pose(s, front);
    path.pose(s - long, rear);
    const yaw = Math.atan2(front.x - rear.x, front.z - rear.z);
    const [rx, rz] = right(yaw);
    for (const axle of [front, rear]) {
      for (const side of [-wide, wide]) {
        const [x, z] = [axle.x + rx * side, axle.z + rz * side];
        let out = Infinity;
        for (const a of arms) {
          const [fx, fz] = forward(a.yaw);
          const [dx, dz] = [x - a.x, z - a.z];
          if (dx * fx + dz * fz < -0.5) continue;
          out = Math.min(out, Math.abs(dx * fz - dz * fx) - a.half);
        }
        worst = Math.max(worst, out);
      }
    }
  }
  return worst;
}

const GRIPS = [0.35, 0.5, 0.62, 0.74, 0.86, 0.98] as const;

/** The way through a junction that keeps the wheels off the pavement and is as round as that allows. */
function turnPath(from: Pose, to: Pose, arms: readonly { x: number; z: number; yaw: number; half: number }[]): Path {
  const turn = angleBetween(from.yaw, to.yaw);
  const gap = Math.hypot(to.x - from.x, to.z - from.z);
  if (Math.abs(turn) < 0.35) return new Path(bend(from, to, [gap * 0.38, gap * 0.38]));
  // Distance from both ends to where the two directions meet.
  const [fx, fz] = forward(from.yaw);
  const [tx, tz] = forward(to.yaw);
  const cross = fx * tz - fz * tx;
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const a = Math.max(1.5, (dx * tz - dz * tx) / cross);
  const b = Math.max(1.5, (fx * dz - fz * dx) / cross);
  let best: { points: Point[]; cost: number } | null = null;
  for (const p of GRIPS) {
    for (const q of GRIPS) {
      const points = bend(from, to, [a * p, b * q]);
      const path = new Path(points);
      let sharpest = 0;
      for (let s = 1; s < path.length; s += 1) sharpest = Math.max(sharpest, Math.abs(path.curvature(s)));
      const cost = overrun(points, arms) * 6 + Math.max(0, sharpest - 1 / 4.4) * 14 + sharpest;
      if (!best || cost < best.cost) best = { points, cost };
    }
  }
  return new Path(best!.points);
}

const turnOf = (from: Pose, to: Pose): Turn => {
  const d = angleBetween(from.yaw, to.yaw);
  return Math.abs(d) < 0.7 ? "straight" : d > 0 ? "left" : "right";
};

/** At the side streets beside the ring road only right turns are possible: the queue at the lights stands across the mouth. */
const RIGHT_ONLY = 9;

function layTurns(node: Node, cuts: readonly Cut[], lanes: Map<LaneId, Lane>, add: (lane: Lane) => void): Junction {
  const arms = cuts.map((c) => c.arm);
  const strips = cuts.map((c) => {
    const pass = node.passes.find((p) => p.line === c.line)!;
    const middle = c.line.path.pose(wrap(c.line, pass.at));
    return { x: middle.x, z: middle.z, yaw: c.arm.pose.yaw, half: c.arm.half };
  });
  const rightOnly = arms.some((a) => a.kind === "quarter") && Math.hypot(node.x, node.z) < CIRCLES[0]!.line + RIGHT_ONLY;
  const signals = !node.bend && arms.some((a) => a.kind === "main") && !arms.some((a) => a.kind === "quarter");
  const ids: LaneId[] = [];
  for (const from of arms) {
    for (const to of arms) {
      if (from === to || !from.arrives || !to.leaves) continue;
      const start = lanes.get(from.arrives)!;
      const end = lanes.get(to.leaves)!;
      const [a, b] = [start.path.pose(start.path.length), end.path.pose(0)];
      const turn = turnOf(a, b);
      if (rightOnly && turn === "left") continue;
      const id = `${node.id}|${from.id.split("/")[1]}>${to.id.split("/")[1]}`;
      const slow = Math.min(start.limit, end.limit);
      add(emptyLane({ id, kind: "turn", road: from.road, roadKind: from.kind, path: turnPath(a, b, strips), limit: turn === "straight" ? slow : Math.min(slow, 30 * KMH), junction: node.id, turn: node.bend ? "straight" : turn, room: { left: 1.2, right: 1.2 }, opposite: null }));
      ids.push(id);
    }
  }
  const reach = Math.max(...arms.map((a) => Math.hypot(a.pose.x - node.x, a.pose.z - node.z)));
  const shape: JunctionShape = node.bend ? "bend" : rightOnly ? "side-street" : arms.length > 3 ? "four-way" : "three-way";
  return { id: node.id, x: node.x, z: node.z, radius: reach, shape, signals, arms, lanes: ids, keepClear: !rightOnly, capacity: Infinity };
}

/** Entry, exit and the pieces of the circle between them. Seen from above it is driven anticlockwise. */
function layCircle(circle: Circle, cuts: readonly Cut[], lanes: Map<LaneId, Lane>, add: (lane: Lane) => void): Junction {
  const angleOf = (x: number, z: number) => Math.atan2(-(z - circle.z), x - circle.x);
  const on = (angle: number): Pose => ({ x: circle.x + Math.cos(angle) * circle.drive, z: circle.z - Math.sin(angle) * circle.drive, yaw: Math.atan2(-Math.sin(angle), -Math.cos(angle)) });
  const sorted = [...cuts].sort((a, b) => angleOf(a.arm.pose.x, a.arm.pose.z) - angleOf(b.arm.pose.x, b.arm.pose.z));
  const ids: LaneId[] = [];
  const put = (seed: LaneSeed) => {
    add(emptyLane(seed));
    ids.push(seed.id);
  };
  const common = { road: circle.id, junction: circle.id, room: { left: 1.2, right: 1.2 }, opposite: null } as const;
  // Angle between the middle of a road and the point where its traffic joins or leaves the circle.
  const spread = Math.asin(Math.min(0.9, (circle.line - circle.drive) * 0.78 / circle.drive));
  const angles = sorted.map((c) => angleOf(c.arm.pose.x, c.arm.pose.z));
  sorted.forEach((cut, i) => {
    const { arm } = cut;
    const name = arm.id.split("/")[1]!;
    const [arrives, leaves] = [lanes.get(arm.arrives!)!, lanes.get(arm.leaves!)!];
    const [start, end] = [arrives.path.pose(arrives.path.length), leaves.path.pose(0)];
    const [joins, exits] = [on(angles[i]! + spread), on(angles[i]! - spread)];
    const grip = Math.hypot(joins.x - start.x, joins.z - start.z) * 0.44;
    put({ ...common, id: `${circle.id}|${name}-in`, kind: "turn", roadKind: arm.kind, path: new Path(bend(start, joins, [grip, grip])), limit: 25 * KMH, turn: "right" });
    put({ ...common, id: `${circle.id}|${name}-out`, kind: "turn", roadKind: arm.kind, path: new Path(bend(exits, end, [grip, grip])), limit: 30 * KMH, turn: "right" });
    const arc = (id: string, from: number, to: number) => {
      const sweep = (((to - from) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const count = Math.max(4, Math.ceil((sweep * circle.drive) / 1));
      const points = Array.from({ length: count + 1 }, (_, k): Point => {
        const p = on(from + (sweep * k) / count);
        return [p.x, p.z];
      });
      put({ ...common, id, kind: "arc", roadKind: "avenue", path: new Path(points), limit: 30 * KMH, turn: "straight" });
    };
    const next = sorted[(i + 1) % sorted.length]!.arm.id.split("/")[1]!;
    arc(`${circle.id}|${name}-pass`, angles[i]! - spread, angles[i]! + spread);
    arc(`${circle.id}|${name}-${next}`, angles[i]! + spread, angles[(i + 1) % angles.length]! - spread);
  });
  // Half the cars that fit bumper to bumper: there is always a gap to turn into.
  const capacity = Math.floor((circle.drive * Math.PI * 2) / 6.5 / 2);
  return { id: circle.id, x: circle.x, z: circle.z, radius: circle.line, shape: circle.signals ? "ring" : "roundabout", signals: circle.signals, arms: sorted.map((c) => c.arm), lanes: ids, keepClear: true, capacity };
}

function link(lanes: Map<LaneId, Lane>): void {
  const near = (a: Pose, b: Pose) => Math.hypot(a.x - b.x, a.z - b.z) < 0.35 && Math.abs(angleBetween(a.yaw, b.yaw)) < 0.5;
  const starts = [...lanes.values()].map((lane) => ({ lane, pose: lane.path.pose(0) }));
  for (const lane of lanes.values()) {
    const end = lane.path.pose(lane.path.length);
    for (const { lane: other, pose } of starts) {
      if (other === lane || !near(end, pose) || (lane.kind === "road" && other.kind === "road")) continue;
      if (lane.kind === "turn" && other.kind === "turn") continue;
      lane.next.push(other.id);
      other.prev.push(lane.id);
    }
  }
}

/** The parts of two paths that lie too close together. */
function overlapOf(a: Path, b: Path): { mine: [number, number]; theirs: [number, number] } | null {
  const mine: [number, number] = [Infinity, -Infinity];
  const theirs: [number, number] = [Infinity, -Infinity];
  const step = 0.5;
  const other: Pose[] = [];
  for (let s = 0; s <= b.length; s += step) other.push(b.pose(s));
  for (let s = 0; s <= a.length; s += step) {
    const p = a.pose(s, scratch);
    other.forEach((q, i) => {
      if (Math.hypot(p.x - q.x, p.z - q.z) >= CONFLICT_DISTANCE) return;
      mine[0] = Math.min(mine[0], s);
      mine[1] = Math.max(mine[1], s + step);
      theirs[0] = Math.min(theirs[0], i * step);
      theirs[1] = Math.max(theirs[1], (i + 1) * step);
    });
  }
  return mine[0] === Infinity ? null : { mine, theirs };
}
const scratch: Pose = { x: 0, z: 0, yaw: 0 };

function findConflicts(junction: Junction, lanes: ReadonlyMap<LaneId, Lane>): void {
  const own = junction.lanes.map((id) => lanes.get(id)!);
  const armOf = (lane: Lane) => junction.arms.find((a) => a.arrives === lane.prev[0])!;
  for (const a of own) {
    for (const b of own) {
      if (a === b || a.next.includes(b.id) || b.next.includes(a.id)) continue;
      const overlap = overlapOf(a.path, b.path);
      if (!overlap) continue;
      const kind = a.prev.some((p) => b.prev.includes(p)) ? "origin" : a.next.some((n) => b.next.includes(n)) ? "target" : "cross";
      // One piece of the circle after the other: whoever is in front is simply followed.
      if (a.kind === "arc" && b.kind === "arc") continue;
      if (kind === "cross" && (a.kind === "arc" || b.kind === "arc") && [a, b].some((l) => l.id.endsWith("-out"))) continue;
      a.conflicts.push({ lane: b.id, kind, mine: overlap.mine, theirs: overlap.theirs });
      if (kind !== "origin" && goesFirst(b, a)) a.yieldsTo.add(b.id);
    }
  }
  /** Whether traffic on `b` has the right of way over `a`. */
  function goesFirst(b: Lane, a: Lane): boolean {
    if (a.kind === "arc") return false;
    if (b.kind === "arc") return true;
    if (junction.shape === "ring" || junction.shape === "roundabout") return false;
    const [from, other] = [armOf(a), armOf(b)];
    // The angle under which the other one comes: about pi is head-on, positive from the right.
    const bearing = angleBetween(from.pose.yaw, other.pose.yaw);
    const facing = Math.abs(bearing) > 2.2;
    if (!junction.signals && RANK[from.kind] !== RANK[other.kind]) return RANK[other.kind] > RANK[from.kind];
    if (facing) return a.turn === "left" && b.turn !== "left";
    if (junction.signals) return false; // never green together
    return bearing > 0;
  }
}

function layCrossings(junctions: Iterable<Junction>, lanes: ReadonlyMap<LaneId, Lane>): Crossing[] {
  const crossings: Crossing[] = [];
  for (const j of junctions) {
    if (j.shape === "bend") continue;
    const circle = CIRCLES.find((c) => c.id === j.id);
    for (const arm of j.arms) {
      const quarter = j.arms.some((a) => a.kind === "quarter");
      if (quarter && arm.kind !== "quarter") continue; // nothing is painted across the avenue there
      const [fx, fz] = forward(arm.pose.yaw);
      const [rx, rz] = right(arm.pose.yaw);
      const small = quarter && j.arms.some((a) => a.id.includes("company") && a.id.includes("competition")) ? MARKET_CROSSING : QUARTER_CROSSING;
      const back = circle ? circle.line - circle.crossing.at : quarter ? AT_QUARTER.quarter - small.at : STOP_BEFORE - ZEBRA_BEFORE;
      const depth = circle ? circle.crossing.depth : quarter ? small.depth : 1.2;
      crossings.push({ id: `${arm.id}~`, x: arm.pose.x - fx * back, z: arm.pose.z - fz * back, ux: rx, uz: rz, half: arm.half, depth, painted: true, junction: j.id, arm: arm.id, lanes: [] });
      if (j.shape !== "ring") continue;
      for (const side of [-1, 1]) {
        const along = Math.sqrt(circle!.drive ** 2 - RING_WALKS.across ** 2);
        crossings.push({ id: `${arm.id}${side > 0 ? "r" : "l"}`, x: j.x + fx * along + rx * side * RING_WALKS.across, z: j.z + fz * along + rz * side * RING_WALKS.across, ux: fx, uz: fz, half: RING_WALKS.half, depth: RING_WALKS.depth, painted: false, junction: j.id, arm: null, lanes: [] });
      }
    }
  }
  for (const lane of lanes.values()) {
    const [a, b] = [lane.path.pose(0), lane.path.pose(lane.path.length)];
    for (const c of crossings) {
      if (Math.min(Math.hypot(a.x - c.x, a.z - c.z), Math.hypot(b.x - c.x, b.z - c.z)) > lane.path.length + c.half) continue;
      let from = Infinity;
      let to = -Infinity;
      const near = lane.path.project(c.x, c.z).s;
      for (let s = Math.max(0, near - 12); s <= Math.min(lane.path.length, near + 12); s += 0.4) {
        const p = lane.path.pose(s, scratch);
        const [dx, dz] = [p.x - c.x, p.z - c.z];
        if (Math.abs(dx * c.ux + dz * c.uz) > c.half || Math.abs(-dx * c.uz + dz * c.ux) > c.depth) continue;
        from = Math.min(from, s);
        to = Math.max(to, s);
      }
      if (to < from) continue;
      lane.crossings.push({ crossing: c.id, from, to });
      c.lanes.push(lane.id);
    }
    lane.crossings.sort((p, q) => p.from - q.from);
  }
  return crossings;
}

/** Speed that a lane allows at every metre: its limit, its bends, and braking in time for them. */
function speedsOf(lane: Lane): Float32Array {
  const count = Math.max(2, Math.ceil(lane.path.length) + 1);
  const speeds = new Float32Array(count);
  const step = lane.path.length / (count - 1);
  for (let i = 0; i < count; i += 1) speeds[i] = Math.min(lane.limit, Math.max(SLOWEST, Math.sqrt(LATERAL / Math.max(1e-6, Math.abs(lane.path.curvature(i * step, 1.5))))));
  for (let i = count - 2; i >= 0; i -= 1) speeds[i] = Math.min(speeds[i]!, Math.sqrt(speeds[i + 1]! ** 2 + 2 * EASY_BRAKING * step));
  return speeds;
}

export const speedAt = (lane: Lane, s: number): number => lane.speeds[Math.max(0, Math.min(lane.speeds.length - 1, Math.round((s / lane.path.length) * (lane.speeds.length - 1))))]!;

/** Builds the network in small pieces, so that a page can go on drawing in between. */
export function* networkSteps(lines: readonly RoadLine[] = roadLines(), circles: readonly Circle[] = CIRCLES): Generator<void, RoadNetwork, void> {
  const lanes = new Map<LaneId, Lane>();
  const add = (lane: Lane) => {
    if (lanes.has(lane.id)) throw new Error(`Two lanes are called ${lane.id}`);
    lanes.set(lane.id, lane);
  };
  const nodes = findNodes(lines);
  yield;
  const nodeCuts: Cut[][] = [];
  for (const node of nodes) {
    nodeCuts.push(armsOf(node));
    yield;
  }
  const circleCuts = circles.map((c) => circleArms(c, lines));
  yield;
  const all = [...nodeCuts, ...circleCuts].flat();
  for (const line of lines) {
    const cuts = all.filter((c) => c.line === line).sort((a, b) => a.at - b.at || a.way - b.way);
    cuts.forEach((from, i) => {
      const to = cuts[i + 1] ?? (line.closed ? cuts[0] : undefined);
      if (to && from.way > 0 && to.way < 0) layRoad(line, from, to, add);
    });
  }
  const junctions = new Map<JunctionId, Junction>();
  for (const [i, node] of nodes.entries()) {
    junctions.set(node.id, layTurns(node, nodeCuts[i]!, lanes, add));
    yield;
  }
  for (const [i, c] of circles.entries()) {
    junctions.set(c.id, layCircle(c, circleCuts[i]!, lanes, add));
    yield;
  }
  link(lanes);
  yield;
  for (const j of junctions.values()) {
    if (j.signals) groupArms(j);
    findConflicts(j, lanes);
    yield;
  }
  const crossings = layCrossings(junctions.values(), lanes);
  yield;
  let laid = 0;
  for (const lane of lanes.values()) {
    lane.speeds = speedsOf(lane);
    laid += 1;
    if (laid % 60 === 0) yield;
  }
  return { lanes, junctions, crossings };
}

export function buildNetwork(lines?: readonly RoadLine[], circles?: readonly Circle[]): RoadNetwork {
  const steps = networkSteps(lines, circles);
  for (;;) {
    const { done, value } = steps.next();
    if (done) return value;
  }
}

/** Arms that face each other have green together. The more important road is group 0. */
function groupArms(junction: Junction): void {
  const main = [...junction.arms].sort((a, b) => RANK[b.kind] - RANK[a.kind])[0]!;
  const through = junction.arms.find((a) => a !== main && Math.abs(angleBetween(main.pose.yaw, a.pose.yaw)) > 2.4);
  for (const arm of junction.arms) arm.group = arm === main || arm === through || Math.abs(Math.sin(angleBetween(main.pose.yaw, arm.pose.yaw))) < 0.5 ? 0 : 1;
}

let cached: RoadNetwork | null = null;
export const roadNetwork = (): RoadNetwork => (cached ??= buildNetwork());

/** Milliseconds of work before the page gets its turn again. */
const SLICE = 6;
let building: Promise<RoadNetwork> | null = null;
/** The same network without holding up the page: about 0.4 s of work, spread over small slices. */
export function loadRoadNetwork(): Promise<RoadNetwork> {
  if (cached) return Promise.resolve(cached);
  building ??= new Promise((resolve, reject) => {
    const steps = networkSteps();
    const work = () => {
      try {
        const until = performance.now() + SLICE;
        while (performance.now() < until) {
          const { done, value } = steps.next();
          if (!done) continue;
          resolve((cached ??= value));
          return;
        }
        setTimeout(work, 4);
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
    work();
  });
  return building;
}
