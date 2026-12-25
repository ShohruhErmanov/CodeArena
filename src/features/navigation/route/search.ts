import type { Graph, GraphEdge } from "../graph/graph";

/** A place on the network, and what it costs to get from it to the point that was asked for (or the other way). */
export interface Anchor {
  edge: GraphEdge;
  /** Metres from the beginning of the edge. */
  along: number;
  cost: number;
  /** Extra cost of leaving towards the end (`forward`) or the beginning of the edge: a car first has to turn around. */
  leaving?: { forward: number; backward: number };
}

/** A stretch of an edge, in the direction of travel. */
export interface Leg {
  edge: GraphEdge;
  from: number;
  to: number;
}
export interface Found {
  start: Anchor;
  end: Anchor;
  legs: Leg[];
  cost: number;
}

/** Metres that count as more: crossings are used, but not twice without need. Never below 1, or A* could miss the best way. */
const WEIGHT: Record<GraphEdge["kind"], number> = { main: 1, street: 1.08, drive: 1, roundabout: 1, sidewalk: 1, path: 1, crossing: 1.6, link: 1.25 };
const costOf = (edge: GraphEdge, metres: number) => metres * WEIGHT[edge.kind];

/** Smallest-first queue. */
export class Queue {
  private readonly items: number[] = [];
  private readonly costs: number[] = [];
  get size(): number {
    return this.items.length;
  }
  push(item: number, cost: number): void {
    let i = this.items.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.costs[parent]! <= cost) break;
      this.items[i] = this.items[parent]!;
      this.costs[i] = this.costs[parent]!;
      i = parent;
    }
    this.items[i] = item;
    this.costs[i] = cost;
  }
  pop(): { item: number; cost: number } {
    const top = { item: this.items[0]!, cost: this.costs[0]! };
    const item = this.items.pop()!;
    const cost = this.costs.pop()!;
    const { length } = this.items;
    let i = 0;
    while (length > 0) {
      let child = i * 2 + 1;
      if (child + 1 < length && this.costs[child + 1]! < this.costs[child]!) child += 1;
      if (child >= length || this.costs[child]! >= cost) {
        this.items[i] = item;
        this.costs[i] = cost;
        break;
      }
      this.items[i] = this.items[child]!;
      this.costs[i] = this.costs[child]!;
      i = child;
    }
    return top;
  }
}

/**
 * A*: the cheapest way from any of the starts to any of the ends. One-way edges are only used in their direction, edges of
 * `closed` roads not at all. The heuristic is the straight distance to the goal, so an end's own cost must not be smaller
 * than its distance from it.
 */
export function search(graph: Graph, starts: readonly Anchor[], ends: readonly Anchor[], goal: { x: number; z: number }, closed?: ReadonlySet<string>): Found | null {
  const GOAL = graph.nodes.length;
  const open = (e: GraphEdge) => !closed?.has(e.road);
  let best = Infinity;
  let result: Found | null = null;
  // Both on one edge: no crossroads on the way.
  for (const start of starts) {
    for (const end of ends) {
      const ahead = end.along >= start.along;
      if (start.edge !== end.edge || !open(start.edge) || (!ahead && start.edge.oneWay)) continue;
      const turn = start.leaving ? (ahead ? start.leaving.forward : start.leaving.backward) : 0;
      const cost = start.cost + turn + costOf(start.edge, Math.abs(end.along - start.along)) + end.cost;
      if (cost < best) [best, result] = [cost, { start, end, legs: [{ edge: start.edge, from: start.along, to: end.along }], cost }];
    }
  }

  const costs = new Float64Array(GOAL + 1).fill(Infinity);
  const via: ({ leg: Leg; node: number; start?: Anchor; end?: Anchor } | undefined)[] = [];
  const done = new Uint8Array(GOAL + 1);
  const queue = new Queue();
  const straight = (id: number) => (id === GOAL ? 0 : Math.hypot(graph.nodes[id]!.x - goal.x, graph.nodes[id]!.z - goal.z));
  const offer = (node: number, cost: number, step: NonNullable<(typeof via)[number]>) => {
    if (cost >= costs[node]! || cost >= best) return;
    costs[node] = cost;
    via[node] = step;
    queue.push(node, cost + straight(node));
  };
  for (const start of starts) {
    const { edge, along } = start;
    if (!open(edge)) continue;
    offer(edge.to, start.cost + (start.leaving?.forward ?? 0) + costOf(edge, edge.length - along), { leg: { edge, from: along, to: edge.length }, node: -1, start });
    if (!edge.oneWay) offer(edge.from, start.cost + (start.leaving?.backward ?? 0) + costOf(edge, along), { leg: { edge, from: along, to: 0 }, node: -1, start });
  }
  const arrivals = new Map<number, { leg: Leg; end: Anchor; cost: number }[]>();
  const arrive = (node: number, leg: Leg, end: Anchor) => arrivals.set(node, [...(arrivals.get(node) ?? []), { leg, end, cost: costOf(leg.edge, Math.abs(leg.to - leg.from)) + end.cost }]);
  for (const end of ends) {
    if (!open(end.edge)) continue;
    arrive(end.edge.from, { edge: end.edge, from: 0, to: end.along }, end);
    if (!end.edge.oneWay) arrive(end.edge.to, { edge: end.edge, from: end.edge.length, to: end.along }, end);
  }

  while (queue.size > 0) {
    const { item: node } = queue.pop();
    if (done[node]) continue;
    done[node] = 1;
    if (node === GOAL) break;
    const cost = costs[node]!;
    for (const a of arrivals.get(node) ?? []) offer(GOAL, cost + a.cost, { leg: a.leg, node, end: a.end });
    for (const id of graph.nodes[node]!.out) {
      const edge = graph.edges[id]!;
      if (!open(edge)) continue;
      const ahead = edge.from === node;
      offer(ahead ? edge.to : edge.from, cost + costOf(edge, edge.length), { leg: { edge, from: ahead ? 0 : edge.length, to: ahead ? edge.length : 0 }, node });
    }
  }
  if (!done[GOAL]) return result;
  const legs: Leg[] = [];
  let step = via[GOAL];
  const { end } = step!;
  let start: Anchor | undefined;
  while (step) {
    legs.unshift(step.leg);
    start = step.start;
    step = step.node < 0 ? undefined : via[step.node];
  }
  return { start: start!, end: end!, legs, cost: costs[GOAL]! };
}
