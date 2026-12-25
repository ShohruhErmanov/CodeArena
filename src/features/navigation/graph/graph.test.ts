import { describe, expect, it } from "vitest";
import { search, type Anchor } from "../route/search";
import { ROUNDABOUTS } from "@/features/world/openworld/plan";
import { surfaceAt } from "@/features/world/config/streets";
import { inOldCity, surfaceKindAt, waterAt } from "@/features/world/openworld/terrain";
import { around } from "./detour";
import { buildFooting } from "./footing";
import { samples, weave, type Graph, type Line } from "./graph";
import { buildRoadGraph } from "./roads";
import { buildWalkGraph } from "./walks";

const flat = () => 0;
const make = (lines: Line[]) => weave(lines, { transport: "car", bridge: () => false });
const street = (id: string, points: Line["points"], more: Partial<Line> = {}): Line => ({ id, kind: "street", points, height: flat, reach: 1, ...more });
const reach = (graph: Graph) => {
  const seen = new Set([graph.edges[0]!.from]);
  const open = [...seen];
  while (open.length > 0) {
    for (const id of graph.nodes[open.pop()!]!.out) {
      const e = graph.edges[id]!;
      for (const n of e.oneWay ? [e.to] : [e.from, e.to]) {
        if (seen.has(n)) continue;
        seen.add(n);
        open.push(n);
      }
    }
  }
  return seen;
};

describe("weave", () => {
  it("cuts roads where they cross and joins an end to the road it stops at", () => {
    const g = make([street("a", [[-50, 0], [50, 0]]), street("b", [[0, -50], [0, 50]]), street("c", [[20, 30], [20, 0.5]])]);
    const middle = g.nodes.find((n) => Math.hypot(n.x, n.z) < 0.1)!;
    expect(middle.out).toHaveLength(4);
    expect(g.nodes.find((n) => Math.hypot(n.x - 20, n.z) < 0.6)!.out).toHaveLength(3);
    expect(g.unconnected).toHaveLength(0);
  });
  it("does not join a bridge to the road that passes below it", () => {
    const over = street("bridge", [[0, -50], [0, 50]], { height: () => 5 });
    const g = make([street("a", [[-50, 0], [50, 0]]), street("a2", [[50, 0], [50, 40]]), over]);
    expect(g.nodes.some((n) => Math.hypot(n.x, n.z) < 0.1 && n.out.length > 2)).toBe(false);
    expect(g.unconnected.map((e) => e.road)).toEqual(["bridge"]);
  });
  it("leaves out roads that nothing leads to, and one-way roads with no way back", () => {
    const g = make([street("a", [[-50, 0], [50, 0]]), street("b", [[0, 0], [0, 50]]), street("island", [[200, 0], [250, 0]]), street("trap", [[50, 0], [50, 60]], { oneWay: true })]);
    expect(new Set(g.unconnected.map((e) => e.road))).toEqual(new Set(["island", "trap"]));
  });
  it("leads a way around something that stands on it, and gives up where nothing gets past", () => {
    const pole = (x: number, z: number) => Math.hypot(x - 10, z) < 1;
    const way = around([[0, 0], [20, 0]], pole)!;
    expect(samples(way, 0.3).some(([x, z]) => pole(x, z))).toBe(false);
    expect(around([[0, 0], [20, 0]], (x) => Math.abs(x - 10) < 1)).toBeNull();
  });
});

describe("search", () => {
  const ring: Line = { id: "ring", kind: "roundabout", points: [[10, 0], [0, -10], [-10, 0], [0, 10]], closed: true, oneWay: true, height: flat };
  const g = make([ring, street("east", [[10, 0], [60, 0]]), street("south", [[0, 10], [0, 60]]), street("detour", [[60, 0], [60, 60], [0, 60]])]);
  const at = (road: string, along: number, cost = 0): Anchor => ({ edge: g.edges.find((e) => e.road === road)!, along, cost });
  it("goes round a one-way circle in its direction only", () => {
    // From the east to the south is a quarter against the traffic, three quarters with it.
    const found = search(g, [at("east", 10)], [at("south", 10)], { x: 0, z: 20 })!;
    expect(found.legs.filter((l) => l.edge.road === "ring").reduce((s, l) => s + l.edge.length, 0)).toBeCloseTo(3 * Math.hypot(10, 10), 5);
    for (const l of found.legs) if (l.edge.oneWay) expect(l.to).toBeGreaterThan(l.from);
  });
  it("goes around a closed road, and says so when none is left", () => {
    const found = search(g, [at("east", 10)], [at("south", 10)], { x: 0, z: 20 }, new Set(["ring"]))!;
    expect(found.legs.map((l) => l.edge.road)).toContain("detour");
    expect(search(g, [at("east", 10)], [at("south", 10)], { x: 0, z: 20 }, new Set(["ring", "detour"]))).toBeNull();
  });
  it("finds the cheapest way, compared with trying everything", () => {
    const lines = Array.from({ length: 6 }, (_, i) => [street(`h${i}`, [[-1, i * 17], [86, i * 17 + (i % 2) * 6]]), street(`v${i}`, [[i * 17, -1], [i * 17 + (i % 3) * 5, 92]])]).flat();
    const grid = make(lines);
    const cost = (from: number) => {
      const best = new Map([[from, 0]]);
      for (let round = 0; round < grid.nodes.length; round += 1) {
        for (const e of grid.edges) {
          for (const [a, b] of [[e.from, e.to], [e.to, e.from]] as const) if ((best.get(a) ?? Infinity) + e.length * 1.08 < (best.get(b) ?? Infinity) - 1e-9) best.set(b, best.get(a)! + e.length * 1.08);
        }
      }
      return best;
    };
    const start = grid.edges[0]!;
    const all = cost(start.from);
    // Crossings a few centimetres apart are one node, so the estimate may be off by as much.
    for (const end of grid.edges.slice(1)) {
      const goal = grid.nodes[end.from]!;
      expect(search(grid, [{ edge: start, along: 0, cost: 0 }], [{ edge: end, along: 0, cost: 0 }], goal)!.cost).toBeLessThan(all.get(end.from)! + 0.05);
    }
  });
});

describe("the city's networks", () => {
  const car = buildRoadGraph();
  const footing = buildFooting();
  const walk = buildWalkGraph(footing);
  const kind = (x: number, z: number) => (inOldCity(x, z) ? surfaceAt(x, z) : surfaceKindAt(x, z));
  // Two surfaces meet in a line that belongs to neither: a hand's breadth beside it counts.
  const onRoad = (x: number, z: number) => [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].some(([dx, dz]) => kind(x + dx!, z + dz!) === "road");

  it("has no road that cannot be reached, in the old city and around it", () => {
    for (const g of [car, walk]) {
      expect(g.unconnected.map((e) => e.road)).toEqual([]);
      expect(reach(g).size).toBe(g.nodes.filter((n) => n.out.length > 0).length);
    }
    const roads = new Set(car.edges.map((e) => e.road));
    for (const id of ["plaza-ring", "learning-north", "company-east", "tech-east", "inner-ring", "outer-ring", "garden-street", "cottage-street", "harbour-street"]) expect(roads, id).toContain(id);
  });
  it("keeps cars on carriageways", () => {
    for (const e of car.edges) {
      if (e.kind === "drive" || e.kind === "link") continue;
      for (const [x, z] of samples(e.points, 3)) expect(onRoad(x, z), `${e.road} at ${x.toFixed()}, ${z.toFixed()}`).toBe(true);
    }
  });
  it("goes round every roundabout anticlockwise, one way", () => {
    for (const r of [{ x: 0, z: 0 }, ...ROUNDABOUTS]) {
      const circle = car.edges.filter((e) => e.kind === "roundabout" && Math.hypot(e.points[0]![0] - r.x, e.points[0]![1] - r.z) < 30);
      expect(circle.length).toBeGreaterThanOrEqual(4);
      for (const e of circle) {
        expect(e.oneWay).toBe(true);
        const [[ax, az], [bx, bz]] = [e.points[0]!, e.points[1]!];
        // With z to the south, this sign is anticlockwise as seen from above.
        expect((ax - r.x) * (bz - r.z) - (az - r.z) * (bx - r.x)).toBeLessThan(0);
      }
    }
  });
  it("lets walkers over water only on bridges, and through nothing solid", () => {
    const bridges = new Set<string>();
    for (const e of walk.edges) {
      for (const [x, z] of samples(e.points, 1)) {
        if (waterAt(x, z)) {
          expect(kind(x, z), `${e.road} at ${x.toFixed()}, ${z.toFixed()}`).not.toBeNull();
          bridges.add(e.road);
        }
        expect(footing.walled(x, z), `${e.road} at ${x.toFixed()}, ${z.toFixed()}`).toBe(false);
      }
    }
    for (const id of ["willow-footbridge", "lantern-footbridge", "park-footbridge", "east-avenue"]) expect(bridges).toContain(id);
    expect(walk.edges.some((e) => e.kind === "crossing")).toBe(true);
  });
});
