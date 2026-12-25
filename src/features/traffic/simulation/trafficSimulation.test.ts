import { describe, expect, it } from "vitest";
import { getVehicleRuntimes } from "@/features/vehicles/runtime";
import { roadNetwork } from "../network/network";
import { TrafficSimulation, type TrafficOptions } from "./trafficSimulation";
import { boxOf, hitsParked, overlap, TEST_SHAPES } from "./testing";
import type { TrafficVehicle } from "./vehicle";

const net = roadNetwork();
const parked = getVehicleRuntimes().map((r) => ({ id: r.id, circles: r.colliders.map((c) => ({ x: c.x, z: c.z, r: c.radius })) }));
/** Without options: an empty city that is seen as a whole, so nothing comes or goes. */
const make = (over: Partial<TrafficOptions> = {}) => {
  const sim = new TrafficSimulation(net, { seed: 3, count: 0, reach: 1e6, hidden: 1e6, interval: 0.5, shapes: TEST_SHAPES, weights: [3, 1, 2], paints: 4, ...over });
  sim.view = { x: 0, z: -1e4, dirX: 0, dirZ: 1 };
  return sim;
};
const run = (sim: TrafficSimulation, seconds: number, each: () => void = () => {}) => {
  for (let i = 0; i < seconds * 30; i += 1) {
    sim.step();
    each();
  }
};

/** Lane ids of a way through a junction, by the sides it comes from and leaves to. */
function way(junction: string, from: string, to: string): { arrive: string; turn: string; leave: string } {
  const j = net.junctions.get(junction)!;
  const arm = (side: string) => j.arms.find((a) => a.id === `${junction}/${side}`)!;
  return { arrive: arm(from).arrives!, turn: `${junction}|${from}>${to}`, leave: arm(to).leaves! };
}
const FOUR = "market-street+south-avenue";
const TEE = "inner-ring+school-street";
const EQUAL = "garden-street+linden-street";
function start(sim: TrafficSimulation, junction: string, from: string, to: string, before: number, speed = 8): TrafficVehicle {
  const w = way(junction, from, to);
  return sim.place(w.arrive, net.lanes.get(w.arrive)!.path.length - before, [w.turn, w.leave], speed);
}
/** Runs until the light of an arm shows something. */
function until(sim: TrafficSimulation, arm: string, light: string) {
  for (let i = 0; i < 3000 && sim.signals.lightAt(arm) !== light; i += 1) sim.step();
}

describe("traffic at lights", () => {
  it("stops smoothly in front of the line at red and goes at green", () => {
    const sim = make();
    until(sim, `${FOUR}/n`, "RED");
    const v = start(sim, FOUR, "n", "s", 60, 10);
    let hardest = 0;
    let waited = 0;
    run(sim, 40, () => {
      hardest = Math.min(hardest, v.accel);
      const light = sim.signals.lightAt(`${FOUR}/n`);
      if (v.lane.kind === "road" && v.route[0]?.kind === "turn" && v.speed < 0.1) {
        waited += 1;
        const left = v.lane.path.length - v.s;
        expect(left).toBeGreaterThan(0);
        expect(left).toBeLessThan(1.5);
        if (light === "RED") expect(["WAITING_AT_RED", "SPAWNING"]).toContain(v.state);
      }
    });
    expect(waited).toBeGreaterThan(60);
    expect(hardest).toBeGreaterThan(-3.6);
    expect(v.lane.id).toBe(way(FOUR, "n", "s").leave);
  });

  it("queues behind each other and leaves one after the other", () => {
    const sim = make();
    until(sim, `${FOUR}/n`, "RED");
    const cars = [20, 35, 50, 65].map((before) => start(sim, FOUR, "n", "s", before, 6));
    const gaps: number[] = [];
    run(sim, 12);
    for (let i = 1; i < cars.length; i += 1) gaps.push(cars[i - 1]!.s - cars[i - 1]!.shape.length - cars[i]!.s);
    for (const gap of gaps) {
      expect(gap).toBeGreaterThan(1.2);
      expect(gap).toBeLessThan(4.5);
    }
    expect(cars[3]!.state).toBe("WAITING_IN_QUEUE");
    const left: number[] = [];
    run(sim, 45, () => {
      for (const v of cars) if (v.lane.id === way(FOUR, "n", "s").leave && !left.includes(v.id)) left.push(v.id);
    });
    expect(left).toEqual(cars.map((v) => v.id));
  });

  it("lets oncoming traffic pass before turning left", () => {
    const sim = make();
    until(sim, `${FOUR}/n`, "GREEN");
    const left = start(sim, FOUR, "n", "e", 12, 6);
    const oncoming = [18, 34, 50].map((b) => start(sim, FOUR, "s", "n", b, 9));
    run(sim, 14, () => {
      for (const o of oncoming) expect(overlap(boxOf(left), boxOf(o))).toBe(false);
      if (left.lane.id.endsWith("n>e") && left.s > 8) for (const o of oncoming.slice(0, 2)) expect(o.lane.id === `${FOUR}|s>n` && o.s < 6).toBe(false);
    });
    expect(left.lane.id).toBe(way(FOUR, "n", "e").leave);
  });

  it("turns right and left at a T-junction and names the state after it", () => {
    for (const [from, to, state] of [["n", "w", "TURNING_RIGHT"], ["n", "e", "TURNING_LEFT"], ["w", "e", "DRIVING_STRAIGHT"]] as const) {
      const sim = make();
      until(sim, `${TEE}/${from}`, "GREEN");
      const v = start(sim, TEE, from, to, 14, 5);
      const seen = new Set<string>();
      const lanes = new Set<string>();
      run(sim, 14, () => {
        seen.add(v.state);
        lanes.add(v.lane.id);
      });
      expect(seen).toContain(state);
      expect(lanes).toContain(way(TEE, from, to).leave);
    }
  });

  it("does not drive into a junction when the road behind it is full", () => {
    const sim = make();
    until(sim, `${FOUR}/n`, "GREEN");
    const exit = way(FOUR, "n", "s").leave;
    const stuck = sim.place(exit, 6, [net.lanes.get(exit)!.next[0]!, net.lanes.get(net.lanes.get(exit)!.next[0]!)!.next[0]!]);
    const v = start(sim, FOUR, "n", "s", 25, 6);
    run(sim, 8, () => {
      stuck.speed = 0;
      stuck.s = 6;
    });
    expect(v.lane.kind).toBe("road");
    expect(v.hold).toBe("exit");
  });
});

describe("traffic without lights", () => {
  it("sorts itself out where four drivers meet with equal rights", () => {
    const sim = make();
    const cars = [["n", "s"], ["e", "w"], ["s", "n"], ["w", "e"]].map(([a, b]) => start(sim, EQUAL, a!, b!, 20, 7));
    run(sim, 45, () => {
      for (const [i, a] of cars.entries()) for (const b of cars.slice(i + 1)) expect(overlap(boxOf(a), boxOf(b))).toBe(false);
    });
    for (const v of cars) expect(v.lane.kind === "road" && v.trail.some((l) => l.junction === EQUAL && l.kind === "turn") || !sim.vehicles.includes(v) || v.travelled > 60).toBe(true);
  });

  it("brakes for the player on the road and drives on afterwards", () => {
    const sim = make();
    const v = start(sim, FOUR, "n", "s", 95, 11);
    const p = v.lane.path.pose(v.s + 40);
    sim.obstacles = [{ x: p.x, z: p.z, r: 0.35, vx: 0, vz: 0 }];
    let hardest = 0;
    run(sim, 12, () => (hardest = Math.min(hardest, v.accel)));
    expect(v.speed).toBeLessThan(0.1);
    expect(hardest).toBeGreaterThan(-5);
    const gap = Math.hypot(v.lane.path.pose(v.s).x - p.x, v.lane.path.pose(v.s).z - p.z);
    expect(gap).toBeGreaterThan(1);
    expect(gap).toBeLessThan(6);
    sim.obstacles = [];
    run(sim, 3);
    expect(v.speed).toBeGreaterThan(2);
  });

  it("makes an emergency stop when somebody steps out right in front", () => {
    const sim = make();
    const v = start(sim, FOUR, "n", "s", 95, 11);
    run(sim, 1);
    const p = v.lane.path.pose(v.s + 13);
    sim.obstacles = [{ x: p.x, z: p.z, r: 0.35, vx: 0, vz: 0 }];
    const seen = new Set<string>();
    run(sim, 4, () => seen.add(v.state));
    expect(seen).toContain("EMERGENCY_BRAKING");
    expect(v.speed).toBeLessThan(0.1);
    expect(Math.hypot(v.lane.path.pose(v.s).x - p.x, v.lane.path.pose(v.s).z - p.z)).toBeGreaterThan(0.35);
  });

  it("lets people on a crossing finish", () => {
    const sim = make();
    const crossing = net.crossings.find((c) => c.arm === `${EQUAL}/n` && c.painted)!;
    const v = start(sim, EQUAL, "n", "s", 35, 8);
    const walker = { along: -crossing.half, way: 1 as const, waiting: false };
    sim.walkers.set(crossing.id, [walker]);
    const seen = new Set<string>();
    // The car keeps to its own half of the crossing: nobody may be there while it drives over it.
    const lane = net.lanes.get(crossing.lanes.find((id) => id.startsWith(`${EQUAL}|n>s`))!)!;
    const p = lane.path.pose(lane.crossings[0]!.from);
    const mine = (p.x - crossing.x) * crossing.ux + (p.z - crossing.z) * crossing.uz;
    run(sim, 9, () => {
      walker.along += 0.8 / 30;
      seen.add(v.state);
      if (v.lane.kind === "turn" && v.s < 5) expect(Math.abs(walker.along - mine)).toBeGreaterThan(1.3);
    });
    expect(seen).toContain("YIELDING_TO_PEDESTRIAN");
    sim.walkers.clear();
    run(sim, 8);
    expect(v.travelled).toBeGreaterThan(45);
  });
});

describe("the traffic of the city", () => {
  // Every situation of the city at once: the whole network, dense, for minutes.
  const soak = (seed: number, view: { x: number; z: number }, reach: number, count: number, minutes: number) => {
    const sim = make({ seed, count, reach, hidden: 0 });
    sim.view = { ...view, dirX: 0, dirZ: 1 };
    sim.setParked(parked);
    sim.populate(0);
    const problems: string[] = [];
    const on = new Map<number, string>();
    let distance = 0;
    let longest = 0;
    let step = 0;
    run(sim, minutes * 60, () => {
      step += 1;
      for (const v of sim.vehicles) {
        const last = on.get(v.id);
        if (last !== v.lane.id) {
          on.set(v.id, v.lane.id);
          const arm = net.junctions.get(v.lane.junction)?.arms.find((a) => a.arrives !== null && a.arrives === last);
          if (arm && v.lane.kind === "turn" && ["RED", "RED_AND_YELLOW"].includes(sim.signals.lightAt(arm.id) ?? "")) problems.push(`${v.id} drove through red at ${arm.id}`);
        }
        distance += v.speed / 30;
        longest = Math.max(longest, v.still);
        if (v.accel < -6 && v.speed > 0.5) problems.push(`${v.id} brakes with ${v.accel} at ${v.speed} on ${v.lane.id} ${v.s} ${v.hold} ${JSON.stringify(v.leader)} age ${v.age}`);
      }
      if (step % 6 !== 0) return;
      const boxes = sim.vehicles.map((v) => boxOf(v));
      boxes.forEach((a, i) => {
        const hit = hitsParked(a, parked);
        if (hit) problems.push(`${sim.vehicles[i]!.lane.id} touches ${hit}`);
        for (let k = i + 1; k < boxes.length; k += 1) if (overlap(a, boxes[k]!)) problems.push(`${sim.vehicles[i]!.lane.id} hits ${sim.vehicles[k]!.lane.id}`);
      });
    });
    return { sim, problems: [...new Set(problems)], longest, mean: distance / (sim.options.count * minutes * 60) };
  };

  it("drives through the whole city without a collision or a red light run", () => {
    const { problems, mean, longest } = soak(5, { x: 0, z: 0 }, 5000, 90, 3);
    expect(problems).toEqual([]);
    expect(mean).toBeGreaterThan(4);
    expect(longest).toBeLessThan(120);
  }, 60_000);

  it("keeps the middle of the city moving, parked cars and all", () => {
    const { problems, mean, longest } = soak(8, { x: 0, z: 0 }, 240, 32, 5);
    expect(problems).toEqual([]);
    expect(mean).toBeGreaterThan(3.5);
    expect(longest).toBeLessThan(150);
  }, 60_000);

  it("repeats exactly with the same seed", () => {
    const poses = [1, 2].map(() => soak(4, { x: 0, z: 0 }, 300, 20, 0.5).sim.vehicles.map((v) => [v.id, v.pose.x, v.pose.z]));
    expect(poses[0]).toEqual(poses[1]);
  });

  it("lets new vehicles appear only where nobody looks, on free road, and keeps the number", () => {
    const sim = make({ count: 24, reach: 260, hidden: 180 });
    sim.view = { x: 0, z: 200, dirX: 0, dirZ: 1 };
    sim.setParked(parked);
    const known = new Set<number>();
    run(sim, 60, () => {
      for (const v of sim.vehicles) {
        if (known.has(v.id)) continue;
        known.add(v.id);
        const [dx, dz] = [v.pose.x - sim.view.x, v.pose.z - sim.view.z];
        const distance = Math.hypot(dx, dz);
        expect(distance).toBeLessThan(262);
        // The place is chosen for the front axle; the middle of the car lies up to two metres behind it.
        expect(distance > 176 || (distance > 42 && dz < distance * 0.28)).toBe(true);
        expect(v.lane.kind).toBe("road");
        for (const o of sim.vehicles) if (o !== v) expect(overlap(boxOf(v), boxOf(o))).toBe(false);
      }
    });
    expect(sim.vehicles.length).toBeGreaterThan(18);
    expect(sim.vehicles.length).toBeLessThanOrEqual(24);
  });
});
