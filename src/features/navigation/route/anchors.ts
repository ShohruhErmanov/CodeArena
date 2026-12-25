import type { Footing } from "../graph/footing";
import { pointAt, type Graph, type GraphEdge, type XZ } from "../graph/graph";
import { Queue, type Anchor } from "./search";

/** Everything needed to get from any point onto the network, prepared once per graph. */
export interface EdgeIndex {
  graph: Graph;
  cells: ReadonlyMap<number, readonly { edge: GraphEdge; along: number; x: number; z: number }[]>;
}
const CELL = 6;
const SPACING = 2;
const key = (cx: number, cz: number) => cx * 4096 + cz;

export function indexEdges(graph: Graph): EdgeIndex {
  const cells = new Map<number, { edge: GraphEdge; along: number; x: number; z: number }[]>();
  for (const edge of graph.edges) {
    const count = Math.max(1, Math.ceil(edge.length / SPACING));
    for (let i = 0; i <= count; i += 1) {
      const along = (edge.length * i) / count;
      const [x, z] = pointAt(edge.points, edge.along, along);
      const k = key(Math.floor(x / CELL), Math.floor(z / CELL));
      const list = cells.get(k);
      if (list) list.push({ edge, along, x, z });
      else cells.set(k, [{ edge, along, x, z }]);
    }
  }
  return { graph, cells };
}

function around(index: EdgeIndex, x: number, z: number, rings: number) {
  const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
  const found: { edge: GraphEdge; along: number; x: number; z: number }[] = [];
  for (let dx = -rings; dx <= rings; dx += 1) for (let dz = -rings; dz <= rings; dz += 1) found.push(...(index.cells.get(key(cx + dx, cz + dz)) ?? []));
  return found;
}

/** What turning a car around counts for, metres. */
const TURN_AROUND = 60;
/** Cosine between the car and the road below which it faces the other way; a car across the road can go either way. */
const FACING_AWAY = -0.3;

/** The roads beside a point: the nearest one and any other nearly as near. `yaw` is the direction a car faces. */
export function roadAnchors(index: EdgeIndex, x: number, z: number, reach: number, yaw?: number): Anchor[] {
  const best = new Map<GraphEdge, Anchor & { x: number; z: number }>();
  for (let rings = 2; rings * CELL < reach + CELL * 2; rings *= 2) {
    for (const s of around(index, x, z, rings)) {
      const cost = Math.hypot(s.x - x, s.z - z);
      if (cost <= reach && cost < (best.get(s.edge)?.cost ?? Infinity)) best.set(s.edge, { ...s, cost });
    }
    // One ring more than the first hit: a nearer road may lie in the next cell.
    if ([...best.values()].some((a) => a.cost < (rings - 1) * CELL)) break;
  }
  const nearest = Math.min(...[...best.values()].map((a) => a.cost));
  return [...best.values()].filter((a) => a.cost < nearest + 4).map(({ edge, along, cost }) => {
    if (yaw === undefined) return { edge, along, cost };
    const [ax, az] = pointAt(edge.points, edge.along, Math.max(0, along - 2));
    const [bx, bz] = pointAt(edge.points, edge.along, Math.min(edge.length, along + 2));
    const facing = ((bx - ax) * Math.sin(yaw) + (bz - az) * Math.cos(yaw)) / (Math.hypot(bx - ax, bz - az) || 1);
    return { edge, along, cost, leaving: { forward: facing < FACING_AWAY ? TURN_AROUND : 0, backward: -facing < FACING_AWAY ? TURN_AROUND : 0 } };
  });
}

/** Ground between a point and the network: how far to look, and how much more than the shortest way is still offered. */
const REACH = 110;
const CHOICE = 25;
/** Walking on a carriageway counts as this much more, so that it is crossed at a crossing when there is one near by. */
const ON_ROAD = 3;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const SIDE = REACH * 2 + 1;

export interface Ground {
  anchors: Anchor[];
  /** The way on foot over open ground from the point to a place it can reach. */
  wayTo: (x: number, z: number) => { points: XZ[]; cost: number } | null;
}

/** The nearest place around a point where one can stand. */
export function standingNear(footing: Footing, x: number, z: number, reach: number): XZ | null {
  if (footing.free(x, z)) return [x, z];
  for (let r = 1; r <= reach; r += 1) {
    const count = Math.ceil(r * 5);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const [px, pz] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
      if (footing.free(px, pz)) return [px, pz];
    }
  }
  return null;
}

/**
 * Walks out from a point over open ground, a metre at a time and around everything solid or wet, until it meets the network.
 * This is what keeps the first and last metres of a route from passing through a wall or a lake.
 */
export function walkOut(index: EdgeIndex, footing: Footing, x: number, z: number): Ground {
  const costs = new Map<number, number>();
  const from = new Map<number, number>();
  const free = new Map<number, boolean>();
  const id = (i: number, j: number) => (i + REACH) * SIDE + j + REACH;
  const place = (cell: number): XZ => [x + Math.floor(cell / SIDE) - REACH, z + (cell % SIDE) - REACH];
  const isFree = (cell: number) => {
    let known = free.get(cell);
    if (known === undefined) free.set(cell, (known = footing.free(...place(cell))));
    return known;
  };
  const queue = new Queue();
  const start = id(0, 0);
  free.set(start, true);
  costs.set(start, 0);
  queue.push(start, 0);
  const best = new Map<GraphEdge, Anchor>();
  let limit = REACH;
  while (queue.size > 0) {
    const { item: cell, cost } = queue.pop();
    if (cost > limit) break;
    if (cost > costs.get(cell)!) continue;
    const [px, pz] = place(cell);
    for (const s of around(index, px, pz, 1)) {
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d > 1.5 || cost + d >= (best.get(s.edge)?.cost ?? Infinity)) continue;
      best.set(s.edge, { edge: s.edge, along: s.along, cost: cost + d });
      limit = Math.min(limit, cost + d + CHOICE);
    }
    const [i, j] = [Math.floor(cell / SIDE) - REACH, (cell % SIDE) - REACH];
    for (const [di, dj] of STEPS) {
      if (Math.abs(i + di) > REACH || Math.abs(j + dj) > REACH) continue;
      const next = id(i + di, j + dj);
      const [nx, nz] = place(next);
      const total = cost + Math.hypot(di, dj) * (footing.road(nx, nz) ? ON_ROAD : 1);
      if (total >= (costs.get(next) ?? Infinity) || !isFree(next)) continue;
      if (di !== 0 && dj !== 0 && (!isFree(id(i + di, j)) || !isFree(id(i, j + dj)))) continue;
      costs.set(next, total);
      from.set(next, cell);
      queue.push(next, total);
    }
  }
  const wayTo: Ground["wayTo"] = (tx, tz) => {
    let end = -1;
    let nearest = Infinity;
    for (let di = -2; di <= 2; di += 1) {
      for (let dj = -2; dj <= 2; dj += 1) {
        const [i, j] = [Math.round(tx - x) + di, Math.round(tz - z) + dj];
        if (Math.abs(i) > REACH || Math.abs(j) > REACH) continue;
        const cell = id(i, j);
        const known = costs.get(cell);
        const [px, pz] = place(cell);
        const d = Math.hypot(px - tx, pz - tz);
        if (known !== undefined && d <= 2 && known + d < nearest) [end, nearest] = [cell, known + d];
      }
    }
    if (end < 0) return null;
    const way: XZ[] = [[tx, tz]];
    for (let cell: number | undefined = end; cell !== undefined; cell = from.get(cell)) way.unshift(place(cell));
    return { points: straighten(way, footing), cost: nearest };
  };
  return { anchors: [...best.values()], wayTo };
}

/** Pulls a way of small steps tight, where nothing stands between its points. */
function straighten(way: readonly XZ[], footing: Footing): XZ[] {
  const clear = ([ax, az]: XZ, [bx, bz]: XZ) => {
    const count = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4);
    const from = footing.road(ax, az);
    // The ends themselves may be beside something: a door, a parked start.
    for (let i = 1; i < count; i += 1) {
      const [x, z] = [ax + ((bx - ax) * i) / count, az + ((bz - az) * i) / count];
      // Pulled tight on one side of a kerb only, or it would cut across the road beside the crossing.
      if (!footing.free(x, z, 0.45) || footing.road(x, z) !== from) return false;
    }
    return true;
  };
  const out: XZ[] = [way[0]!];
  for (let i = 0; i < way.length - 1; ) {
    let next = i + 1;
    while (next + 1 < way.length && clear(way[i]!, way[next + 1]!)) next += 1;
    out.push(way[next]!);
    i = next;
  }
  return out;
}
