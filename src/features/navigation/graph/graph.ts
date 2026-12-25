/**
 * A navigable network: nodes in world coordinates and edges that keep the real shape of the road between them. Built once
 * from centre lines (weave), so a new road of the plan becomes navigable without any work here.
 */
export type Transport = "car" | "walk";
export type XZ = readonly [number, number];

export type EdgeKind = "main" | "street" | "drive" | "roundabout" | "sidewalk" | "crossing" | "path" | "link";

export interface GraphNode {
  id: number;
  x: number;
  y: number;
  z: number;
  /** Ids of the edges that can be left along from here. */
  out: number[];
}

export interface GraphEdge {
  id: number;
  /** The road this is a piece of (`RoadSpec.id` or the id of an old street). */
  road: string;
  kind: EdgeKind;
  transport: Transport;
  from: number;
  to: number;
  oneWay: boolean;
  /** Carried over water. */
  bridge: boolean;
  points: readonly XZ[];
  /** Metres from the beginning to each point. */
  along: readonly number[];
  length: number;
}

export interface Graph {
  transport: Transport;
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  /** Pieces of road that nothing else reaches. They are left out, so no route can lead into them. */
  unconnected: readonly GraphEdge[];
}

export interface Line {
  id: string;
  kind: EdgeKind;
  points: readonly XZ[];
  closed?: boolean;
  /** Only in the order of the points. */
  oneWay?: boolean;
  /** Height of the surface; two lines meet only where theirs agree, not where one passes above the other. */
  height: (x: number, z: number) => number;
  /** An open end joins the nearest line within this distance, metres. */
  reach?: number;
}

export interface WeaveOptions {
  transport: Transport;
  /** The way a piece really takes: around what stands on it, or null when nothing gets past. */
  passable?: (points: readonly XZ[]) => readonly XZ[] | null;
  /** The kind of a finished piece, when it depends on what lies under it. */
  kindOf?: (points: readonly XZ[], kind: EdgeKind) => EdgeKind;
  bridge: (x: number, z: number) => boolean;
}

/** Points nearer to each other than this are one node, metres. */
const MERGE = 0.6;
/** Two surfaces further apart than this do not meet: one is a bridge over the other. */
const STOREY = 0.6;
const CELL = 24;
const cellKey = (cx: number, cz: number) => cx * 4096 + cz;

export function pointAt(points: readonly XZ[], along: readonly number[], s: number): XZ {
  let i = 1;
  while (i < points.length - 1 && along[i]! < s) i += 1;
  const [a, b] = [points[i - 1]!, points[i]!];
  const span = along[i]! - along[i - 1]!;
  const t = span > 0 ? Math.max(0, Math.min(1, (s - along[i - 1]!) / span)) : 0;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function measure(points: readonly XZ[]): number[] {
  const along = [0];
  for (let i = 1; i < points.length; i += 1) along.push(along[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  return along;
}

/** The part of a line from `from` to `to` metres; backwards when `to` is smaller. */
export function sliceLine(points: readonly XZ[], along: readonly number[], from: number, to: number): XZ[] {
  const [low, high] = from < to ? [from, to] : [to, from];
  const inner = points.filter((_, i) => along[i]! > low + 1e-6 && along[i]! < high - 1e-6);
  const part = [pointAt(points, along, low), ...inner, pointAt(points, along, high)];
  return from < to ? part : part.reverse();
}

/** Every `step` metres along a line, both ends included. */
export function samples(points: readonly XZ[], step: number): XZ[] {
  const along = measure(points);
  const length = along.at(-1)!;
  const count = Math.max(1, Math.ceil(length / step));
  return Array.from({ length: count + 1 }, (_, i) => pointAt(points, along, (length * i) / count));
}

interface Piece {
  line: number;
  a: XZ;
  b: XZ;
  start: number;
  length: number;
}
interface Cut {
  along: number;
  node: number;
}

class Nodes {
  readonly list: GraphNode[] = [];
  private readonly cells = new Map<number, number[]>();
  at(x: number, y: number, z: number): number {
    const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        const near = this.cells.get(cellKey(cx + dx, cz + dz))?.find((id) => {
          const n = this.list[id]!;
          return Math.hypot(n.x - x, n.z - z) < MERGE && Math.abs(n.y - y) < STOREY;
        });
        if (near !== undefined) return near;
      }
    }
    const id = this.list.length;
    this.list.push({ id, x, y, z, out: [] });
    const key = cellKey(cx, cz);
    this.cells.set(key, [...(this.cells.get(key) ?? []), id]);
    return id;
  }
}

function piecesOf(lines: readonly { points: readonly XZ[]; along: readonly number[] }[]) {
  const pieces: Piece[] = [];
  const cells = new Map<number, Piece[]>();
  lines.forEach(({ points, along }, line) => {
    for (let i = 1; i < points.length; i += 1) {
      const [a, b] = [points[i - 1]!, points[i]!];
      const length = along[i]! - along[i - 1]!;
      if (length < 1e-6) continue;
      const piece = { line, a, b, start: along[i - 1]!, length };
      pieces.push(piece);
      const steps = Math.ceil(length / (CELL / 2));
      const keys = new Set<number>();
      for (let k = 0; k <= steps; k += 1) {
        const [x, z] = [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps];
        for (const dx of [-CELL / 2, 0, CELL / 2]) for (const dz of [-CELL / 2, 0, CELL / 2]) keys.add(cellKey(Math.floor((x + dx) / CELL), Math.floor((z + dz) / CELL)));
      }
      for (const key of keys) cells.set(key, [...(cells.get(key) ?? []), piece]);
    }
  });
  return { pieces, near: (x: number, z: number) => cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [], cells };
}

/** Where two pieces cross, as metres along each. */
function crossing(p: Piece, q: Piece): readonly [number, number] | null {
  const [px, pz] = [p.b[0] - p.a[0], p.b[1] - p.a[1]];
  const [qx, qz] = [q.b[0] - q.a[0], q.b[1] - q.a[1]];
  const cross = px * qz - pz * qx;
  if (Math.abs(cross) < 1e-9 * p.length * q.length) return null;
  const [dx, dz] = [q.a[0] - p.a[0], q.a[1] - p.a[1]];
  const t = (dx * qz - dz * qx) / cross;
  const u = (dx * pz - dz * px) / cross;
  const e = 1e-6;
  return t >= -e && t <= 1 + e && u >= -e && u <= 1 + e ? [p.start + t * p.length, q.start + u * q.length] : null;
}

function nearestOn(p: Piece, x: number, z: number) {
  const t = Math.max(0, Math.min(1, ((x - p.a[0]) * (p.b[0] - p.a[0]) + (z - p.a[1]) * (p.b[1] - p.a[1])) / p.length ** 2));
  const at: XZ = [p.a[0] + (p.b[0] - p.a[0]) * t, p.a[1] + (p.b[1] - p.a[1]) * t];
  return { at, along: p.start + t * p.length, distance: Math.hypot(at[0] - x, at[1] - z) };
}

/** Keeps the largest set of nodes from which every other one of the set can be reached, one-way roads respected. */
function connected(nodes: GraphNode[], edges: readonly GraphEdge[]): Set<number> {
  const forward = nodes.map((): number[] => []);
  const backward = nodes.map((): number[] => []);
  for (const e of edges) {
    forward[e.from]!.push(e.to);
    backward[e.to]!.push(e.from);
    if (e.oneWay) continue;
    forward[e.to]!.push(e.from);
    backward[e.from]!.push(e.to);
  }
  const reach = (start: number, next: readonly number[][]) => {
    const seen = new Set([start]);
    const open = [start];
    while (open.length > 0) {
      for (const n of next[open.pop()!]!) {
        if (seen.has(n)) continue;
        seen.add(n);
        open.push(n);
      }
    }
    return seen;
  };
  const left = new Set(nodes.map((n) => n.id));
  let best = new Set<number>();
  for (const { id } of nodes) {
    if (!left.has(id)) continue;
    const there = reach(id, forward);
    const back = reach(id, backward);
    const both = new Set([...there].filter((n) => back.has(n)));
    for (const n of both) left.delete(n);
    if (both.size > best.size) best = both;
  }
  return best;
}

/** Cuts lines where they meet on the same level and makes a graph of the pieces. */
export function weave(input: readonly Line[], { transport, passable, kindOf, bridge }: WeaveOptions): Graph {
  const lines = input.map((line) => {
    const points = line.closed ? [...line.points, line.points[0]!] : line.points;
    return { ...line, points, along: measure(points) };
  });
  const nodes = new Nodes();
  const cuts: Cut[][] = lines.map(() => []);
  const { cells, near } = piecesOf(lines);
  const links: { from: number; to: number; points: XZ[] }[] = [];

  const seen = new Set<string>();
  for (const cell of cells.values()) {
    cell.forEach((p, i) => {
      for (const q of cell.slice(i + 1)) {
        if (p.line === q.line) continue;
        const met = crossing(p, q);
        if (!met) continue;
        const key = `${p.line}:${met[0].toFixed(2)}:${q.line}:${met[1].toFixed(2)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const [x, z] = pointAt(lines[p.line]!.points, lines[p.line]!.along, met[0]);
        const [yp, yq] = [lines[p.line]!.height(x, z), lines[q.line]!.height(x, z)];
        if (Math.abs(yp - yq) >= STOREY) continue;
        const node = nodes.at(x, yp, z);
        cuts[p.line]!.push({ along: met[0], node });
        cuts[q.line]!.push({ along: met[1], node });
      }
    });
  }

  lines.forEach((line, index) => {
    if (line.closed) return;
    for (const [end, along] of [[line.points[0]!, 0], [line.points.at(-1)!, line.along.at(-1)!]] as const) {
      const node = nodes.at(end[0], line.height(end[0], end[1]), end[1]);
      cuts[index]!.push({ along, node });
      // An end joins one line of every kind near it: a park path leads to the next path and to the pavement.
      const best = new Map<EdgeKind, { distance: number; along: number; at: XZ; line: number }>();
      for (const p of near(end[0], end[1])) {
        if (p.line === index) continue;
        const { kind } = lines[p.line]!;
        const hit = nearestOn(p, end[0], end[1]);
        if (hit.distance <= (line.reach ?? 0) && hit.distance < (best.get(kind)?.distance ?? Infinity)) best.set(kind, { ...hit, line: p.line });
      }
      for (const hit of best.values()) {
        const target = lines[hit.line]!;
        const y = target.height(hit.at[0], hit.at[1]);
        if (Math.abs(y - nodes.list[node]!.y) >= STOREY * 2) continue;
        const other = nodes.at(hit.at[0], y, hit.at[1]);
        cuts[hit.line]!.push({ along: hit.along, node: other });
        if (other !== node) links.push({ from: node, to: other, points: [end, hit.at] });
      }
    }
  });

  const edges: GraphEdge[] = [];
  const add = (road: string, kind: EdgeKind, from: number, to: number, line: readonly XZ[], oneWay: boolean) => {
    const points = passable ? passable(line) : line;
    if (!points) return;
    const along = measure(points);
    edges.push({ id: edges.length, road, kind: kindOf?.(points, kind) ?? kind, transport, from, to, oneWay, bridge: samples(points, 4).some(([x, z]) => bridge(x, z)), points, along, length: along.at(-1)! });
  };
  lines.forEach((line, index) => {
    const sorted = cuts[index]!.sort((a, b) => a.along - b.along);
    if (sorted.length === 0) return;
    const total = line.along.at(-1)!;
    const pairs = sorted.slice(1).map((b, i) => [sorted[i]!, b] as const);
    for (const [a, b] of pairs) {
      if (b.along - a.along < MERGE && a.node === b.node) continue;
      if (b.along - a.along > 1e-6) add(line.id, line.kind, a.node, b.node, sliceLine(line.points, line.along, a.along, b.along), line.oneWay ?? false);
    }
    if (!line.closed) return;
    const [first, last] = [sorted[0]!, sorted.at(-1)!];
    if (total - last.along + first.along < MERGE && first.node === last.node && sorted.length > 1) return;
    const rest = [...sliceLine(line.points, line.along, last.along, total), ...sliceLine(line.points, line.along, 0, first.along)];
    const round = rest.filter((p, i) => i === 0 || Math.hypot(p[0] - rest[i - 1]![0], p[1] - rest[i - 1]![1]) > 1e-6);
    if (round.length > 1) add(line.id, line.kind, last.node, first.node, round, line.oneWay ?? false);
  });
  for (const l of links) add("link", "link", l.from, l.to, l.points, false);

  const main = connected(nodes.list, edges);
  const inside = (e: GraphEdge) => main.has(e.from) && main.has(e.to);
  const kept = prune(edges.filter(inside)).map((e, id) => ({ ...e, id }));
  for (const e of kept) {
    nodes.list[e.from]!.out.push(e.id);
    if (!e.oneWay) nodes.list[e.to]!.out.push(e.id);
  }
  return { transport, nodes: nodes.list, edges: kept, unconnected: edges.filter((e) => !inside(e)) };
}

/** Takes away the short ends that stick out beyond a corner of two pavements, or a road beyond the one it ends at. */
function prune(edges: readonly GraphEdge[]): GraphEdge[] {
  let list = [...edges];
  for (;;) {
    const degree = new Map<number, number>();
    for (const e of list) for (const n of [e.from, e.to]) degree.set(n, (degree.get(n) ?? 0) + 1);
    const next = list.filter((e) => e.length > 12 || e.kind === "drive" || (degree.get(e.from)! > 1 && degree.get(e.to)! > 1));
    if (next.length === list.length) return list;
    list = next;
  }
}
