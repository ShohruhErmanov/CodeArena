import { describe, expect, it } from "vitest";
import { ownedCarSpec } from "@/features/vehicles/config/ownedCars";
import { VEHICLES } from "@/features/vehicles/config/vehicles";
import { brakingLimit, corneringLimit, engineSpeedAt, pullLimit, tractionLimit } from "@/features/vehicles/physics/limits";
import { accelerate, brakeFrom, corner, roadOf } from "@/features/vehicles/validation/trials";
import { TRAFFIC_CARS } from "../config/trafficVehicles";
import { roadNetwork } from "../network/network";
import { hardestOn, paceOn } from "./roadState";
import { boxOf, overlap } from "./testing";
import { TrafficSimulation } from "./trafficSimulation";

const net = roadNetwork();
const ROADS = { dry: 1, rain: 0.82, snow: 0.36, ice: 0.13 } as const;

function city(grip: number, seconds: number, sight = Infinity, each: (sim: TrafficSimulation) => void = () => {}) {
  const sim = new TrafficSimulation(net, { seed: 11, count: 34, reach: 215, hidden: 185, interval: 1.2, shapes: TRAFFIC_CARS, weights: TRAFFIC_CARS.map((c) => c.weight), paints: 3 });
  sim.view = { x: 2, z: 120, dirX: 0, dirZ: 1 };
  sim.setRoad({ grip, sight });
  sim.populate();
  for (let i = 0; i < seconds * 30; i += 1) {
    sim.step();
    each(sim);
  }
  return sim;
}

describe("limits worked out from a profile", () => {
  const cars = [...VEHICLES, ownedCarSpec("bmw-m2", "m2")];
  it("agree with the same car driven in the simulation", () => {
    for (const spec of cars) {
      const v = 60 / 3.6;
      const simulated = (v * v) / (2 * brakeFrom(spec, 60));
      expect(simulated / brakingLimit(spec.profile, 1), spec.code).toBeGreaterThan(0.78);
      expect(simulated / brakingLimit(spec.profile, 1), spec.code).toBeLessThan(1.05);
      const held = corner(spec, 60).grip;
      expect((held * 9.81) / corneringLimit(spec.profile, 1), spec.code).toBeGreaterThan(0.75);
      expect((held * 9.81) / corneringLimit(spec.profile, 1), spec.code).toBeLessThan(1.1);
    }
  });

  it("know when the tyres and when the engine is the limit", () => {
    const [gentra] = VEHICLES;
    const on = (grip: number) => tractionLimit(gentra!.profile, gentra!.wheelbase, grip);
    expect(on(0.13)).toBeLessThan(pullLimit(gentra!.profile, 5));
    expect(on(1)).toBeGreaterThan(pullLimit(gentra!.profile, 20));
    // On ice nobody gets away faster than that.
    const seconds = accelerate(gentra!, { road: roadOf("ice") }).to30;
    expect(30 / 3.6 / seconds).toBeLessThan(on(0.1) * 1.1);
  });

  it("give every car of the traffic a sensible engine speed", () => {
    for (const { profile, wheelRadius, id } of TRAFFIC_CARS) for (let v = 0; v < 18; v += 1) for (const demand of [0, 0.4, 1]) {
      const rpm = engineSpeedAt(profile, wheelRadius, v, demand);
      expect(rpm, id).toBeGreaterThanOrEqual(profile.engine.idle);
      expect(rpm, id).toBeLessThan(profile.engine.redline);
    }
  });
});

describe("traffic and the weather", () => {
  it.each(Object.entries(ROADS))("neither collides nor brakes harder than the tyres allow: %s", (_, grip) => {
    let collisions = 0;
    let beyond = 0;
    let travelled = 0;
    city(grip, 150, Infinity, (sim) => {
      for (const [i, a] of sim.vehicles.entries()) {
        travelled += a.speed / 30;
        if (a.accel < -hardestOn(a.shape, grip) - 1e-6) beyond += 1;
        if (a.accel > 0 && a.speed > 0 && a.accel > tractionLimit(a.shape.profile!, a.shape.wheelbase, grip) + 1e-6) beyond += 1;
        for (const b of sim.vehicles.slice(i + 1)) if (overlap(boxOf(a), boxOf(b))) collisions += 1;
      }
    });
    expect(collisions).toBe(0);
    expect(beyond).toBe(0);
    expect(travelled).toBeGreaterThan(900 * paceOn(grip)); // it does not stand still either
  });

  it("drives slower and leaves more time to the car in front the less grip there is", () => {
    const measured = Object.values(ROADS).map((grip) => {
      let [top, time, n] = [0, 0, 0];
      city(grip, 90, Infinity, (sim) => {
        for (const v of sim.vehicles) {
          top = Math.max(top, v.speed);
          if (v.leader && v.speed > 2 && v.leader.gap < 25 && Math.abs(v.accel) < 0.3) [time, n] = [time + v.leader.gap / v.speed, n + 1];
        }
      });
      return { top, time: time / n };
    });
    for (let i = 1; i < measured.length; i += 1) {
      expect(measured[i]!.top).toBeLessThan(measured[i - 1]!.top);
      expect(measured[i]!.time).toBeGreaterThan(measured[i - 1]!.time);
    }
  });

  it("slows down when nobody sees far, and is the same again on the next dry day", () => {
    const top = (sight: number) => {
      let most = 0;
      city(1, 60, sight, (sim) => sim.vehicles.forEach((v) => (most = Math.max(most, v.speed))));
      return most;
    };
    expect(top(70)).toBeLessThan(top(Infinity) * 0.85);
    const sim = city(ROADS.ice, 5);
    sim.setRoad({ grip: 1, sight: Infinity });
    for (const v of sim.vehicles) expect(v.driver).toEqual(v.nature);
  });

  it("obeys red lights on snow and ice", () => {
    for (const grip of [ROADS.snow, ROADS.ice]) {
      let ran = 0;
      let passed = 0;
      const before = new Map<number, string>();
      city(grip, 200, Infinity, (sim) => {
        for (const v of sim.vehicles) {
          const was = before.get(v.id);
          before.set(v.id, v.lane.id);
          if (!was || was === v.lane.id || v.lane.kind !== "turn") continue;
          const arm = net.junctions.get(v.lane.junction)!.arms.find((a) => a.arrives === was);
          const light = arm && sim.signals.lightAt(arm.id);
          if (!light) continue;
          passed += 1;
          if (light === "RED" || light === "RED_AND_YELLOW") ran += 1;
        }
      });
      expect(passed).toBeGreaterThan(3);
      expect(ran).toBe(0);
    }
  });
});
