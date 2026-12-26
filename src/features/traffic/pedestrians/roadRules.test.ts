import { describe, expect, it } from "vitest";
import { createCrowd, stepCrowd, type Viewer } from "@/features/world/people/crowd";
import type { Person } from "@/features/world/people/person";
import { createStrollers, openLinks, stepStrollers } from "@/features/world/people/strollers";
import { getVehicleRuntimes } from "@/features/vehicles/runtime";
import { placeTraffic, trafficBody } from "@/features/world/people/streetCars";
import { roadNetwork, type Crossing } from "../network/network";
import { boxOf, TEST_SHAPES } from "../simulation/testing";
import { TrafficSimulation } from "../simulation/trafficSimulation";
import { PedestrianRules } from "./roadRules";

const net = roadNetwork();
const parked = getVehicleRuntimes().map((r) => ({ id: r.id, circles: r.colliders.map((c) => ({ x: c.x, z: c.z, r: c.radius })) }));

const on = (c: Crossing, p: Person) => {
  const [dx, dz] = [p.x - c.x, p.z - c.z];
  return { along: dx * c.ux + dz * c.uz, inside: Math.abs(dx * c.ux + dz * c.uz) < c.half - 0.15 && Math.abs(-dx * c.uz + dz * c.ux) < c.depth };
};

/** Traffic and people of one place, together for some minutes. */
function live(viewer: Viewer, minutes: number, open: boolean) {
  const sim = new TrafficSimulation(net, { seed: 9, count: 32, reach: 240, hidden: 0, interval: 0.5, shapes: TEST_SHAPES, weights: [3, 1, 2], paints: 4 });
  sim.view = { x: viewer.x, z: viewer.z, dirX: 0, dirZ: 1 };
  sim.setParked(parked);
  sim.populate(0);
  const rules = new PedestrianRules(sim);
  const crowd = createCrowd(60, 21, viewer);
  const strollers = createStrollers();
  const report = { hit: [] as string[], steppedOnRed: 0, crossed: 0, longestStep: 0, yielded: 0, waited: 0, ran: 0 };
  const inside = new Map<Person, string>();
  for (let i = 0; i < minutes * 60 * 30; i += 1) {
    sim.step();
    const before = crowd.people.map((p) => [p.x, p.z] as const);
    // As in the running city: people see the cars. Being touched by one that drives counts as being hit.
    const cars = sim.vehicles.map((v) => {
      const body = placeTraffic(trafficBody(v), v);
      body.onHit = () => void report.hit.push(`${v.lane.id} ${v.speed.toFixed(1)}`);
      return body;
    });
    if (open) stepStrollers(crowd, strollers, viewer, 1 / 30, rules, cars);
    else stepCrowd(crowd, viewer, 1 / 30, cars, rules);
    report.ran += crowd.people.filter((p) => p.alert.flight?.run).length / 30;
    report.waited += [...sim.walkers.values()].flat().filter((w) => w.waiting).length / 30;
    report.yielded += sim.vehicles.filter((v) => v.state === "YIELDING_TO_PEDESTRIAN").length / 30;
    crowd.people.forEach((p, k) => {
      if (p.activity === "away" || p.opacity < 0.3) return;
      if (Math.hypot(p.x - before[k]![0], p.z - before[k]![1]) < 1) report.longestStep = Math.max(report.longestStep, Math.hypot(p.x - before[k]![0], p.z - before[k]![1]));
      let where = "";
      for (const c of net.crossings) {
        if (Math.abs(c.x - p.x) + Math.abs(c.z - p.z) > 12 || !on(c, p).inside) continue;
        where = c.id;
        if (inside.get(p) === c.id) continue;
        const light = sim.signals.walkAt(c);
        if (p.activity === "walk" && inside.has(p) && light && light.light === "RED") report.steppedOnRed += 1;
      }
      if (!where && inside.get(p)) report.crossed += 1;
      inside.set(p, where);
      for (const v of sim.vehicles) {
        const b = boxOf(v, 0);
        const [dx, dz] = [p.x - b.x, p.z - b.z];
        const along = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw);
        const side = Math.abs(dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw));
        if (v.speed > 0.3 && along < b.front && along > -b.rear && side < b.half) report.hit.push(`${v.lane.id} ${v.speed.toFixed(1)} at ${where || "no crossing"} ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
      }
    });
  }
  return { ...report, hit: [...new Set(report.hit)] };
}

describe("pedestrians and traffic", () => {
  it("cross safely in the old city, at their light or in a gap", () => {
    const r = live({ x: 0, z: 36, vx: 0, vz: 0, lookX: 0, lookZ: 1 }, 5, false);
    expect(r.hit).toEqual([]);
    // Everyday traffic frightens nobody.
    expect(r.ran).toBeLessThan(4);
    expect(r.steppedOnRed).toBe(0);
    expect(r.crossed).toBeGreaterThan(10);
    expect(r.waited).toBeGreaterThan(5);
    expect(r.yielded).toBeGreaterThan(1);
    expect(r.longestStep).toBeLessThan(0.2);
  }, 120_000);

  it("cross the roads of the open world at the painted crossings", () => {
    const r = live({ x: -120, z: 300, vx: 0, vz: 0, lookX: 0, lookZ: 1 }, 5, true);
    expect(r.hit).toEqual([]);
    // Everyday traffic frightens nobody.
    expect(r.ran).toBeLessThan(4);
    expect(r.steppedOnRed).toBe(0);
    expect(r.crossed).toBeGreaterThan(10);
    expect(r.longestStep).toBeLessThan(0.2);
  }, 120_000);

  it("find a crossing at most corners of the open world", () => {
    const rules = new PedestrianRules(new TrafficSimulation(net, { seed: 1, count: 0, reach: 0, hidden: 0, interval: 1, shapes: TEST_SHAPES, weights: [1, 1, 1], paints: 1 }));
    const links = [...openLinks(rules).values()];
    expect(links.filter((l) => l.start.length + l.end.length > 0).length / links.length).toBeGreaterThan(0.5);
  });
});
