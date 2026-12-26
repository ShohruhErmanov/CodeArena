import { describe, expect, it } from "vitest";
import { resolveCircle } from "@/features/character/physics/collision";
import { buildOpenWorld } from "../config/worldLayout";
import { AREA_ORDER, AREAS } from "../openworld/areas";
import { openGroundAt, surfaceKindAt } from "../openworld/terrain";
import { createCrowd, stepCrowd, type Viewer } from "./crowd";
import type { CarBody } from "./cars";
import { CONTACT } from "./contact";
import { isDown } from "./reactions";
import { createStrollers, endStroll, isOut, openLanes, stepStrollers } from "./strollers";

const viewer = (x: number, z: number): Viewer => ({ x, z, vx: 0, vz: 0, lookX: 0, lookZ: 1 });

describe("people in the open world", () => {
  it("has free ways near the entry of every new area", () => {
    for (const id of AREA_ORDER) {
      const [x, z] = AREAS[id].entry;
      expect([id, openLanes().some((l) => l.points.some((p) => Math.hypot(p[0] - x, p[1] - z) < 40))]).toEqual([id, true]);
    }
  });
  it("walks around the player, never on a road or through something solid", () => {
    const world = buildOpenWorld(0);
    for (const id of ["waterfront", "central-park", "shopping"] as const) {
      const here = viewer(...AREAS[id].entry);
      const crowd = createCrowd(20, 5, viewer(0, 20));
      const strollers = createStrollers();
      expect(isOut(strollers, here)).toBe(true);
      const start = new Map<number, number>();
      for (let i = 0; i < 60 * 12; i += 1) {
        stepStrollers(crowd, strollers, here, 1 / 60);
        for (const p of crowd.people) {
          if (p.opacity < 0.5) continue;
          if (!start.has(p.id)) start.set(p.id, i);
          expect(surfaceKindAt(p.x, p.z)).not.toBe("road");
          if (i % 20 === 0) expect(resolveCircle(world, p.x, p.z, 0.2, openGroundAt(p.x, p.z), 0.35).collided).toBe(false);
        }
      }
      expect([id, start.size > 10]).toEqual([id, true]);
    }
  });
  it("gives the streets of the old city back", () => {
    const crowd = createCrowd(20, 5, viewer(0, 20));
    const strollers = createStrollers();
    for (let i = 0; i < 60; i += 1) stepStrollers(crowd, strollers, viewer(246, 14), 1 / 60);
    endStroll(crowd, strollers);
    for (let i = 0; i < 120; i += 1) stepCrowd(crowd, viewer(0, 20), 1 / 60);
    const out = crowd.people.filter((p) => p.activity !== "away");
    expect(out.length).toBeGreaterThan(5);
    expect(out.every((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < 150)).toBe(true);
  });

  it("keeps people out of each other, out of the player and out of a car that is driven through them", () => {
    const here = viewer(...AREAS.shopping.entry);
    const crowd = createCrowd(44, 7, viewer(0, 20));
    const strollers = createStrollers();
    const car: CarBody = { id: "own", x: 0, z: 0, yaw: 0, speed: 0, turn: 0, half: 0.9, front: 2.2, rear: 2.2, braking: 0, careful: false };
    let [hits, ran, nearest, toPlayer, inCar, longest] = [0, 0, Infinity, Infinity, 0, 0];
    car.onHit = () => (hits += 1);
    const downFor = new Map<number, number>();
    for (let i = 0; i < 30 * 60; i += 1) {
      // Every ten seconds the car takes aim at somebody else, from 25 m away.
      const out = crowd.people.filter((p) => p.activity === "walk" && p.opacity > 0.5);
      if (i % 300 === 60) {
        const p = out[i % out.length]!;
        Object.assign(car, { x: p.x - 25 * Math.sin(i), z: p.z - 25 * Math.cos(i), yaw: i, speed: i % 600 === 60 ? 14 : 3 });
      }
      car.x += (Math.sin(car.yaw) * car.speed) / 30;
      car.z += (Math.cos(car.yaw) * car.speed) / 30;
      const before = crowd.people.map((p) => [p.x, p.z, p.opacity] as const);
      stepStrollers(crowd, strollers, here, 1 / 30, null, [car]);
      const now = crowd.people.filter((p) => strollers.walks.has(p));
      for (const p of now) {
        const was = before[p.id]!;
        if (i > 0 && was[2] > 0.1) longest = Math.max(longest, Math.hypot(p.x - was[0], p.z - was[1]));
        if (p.alert.flight) ran += 1;
        downFor.set(p.id, isDown(p.alert) ? (downFor.get(p.id) ?? 0) + 1 / 30 : 0);
        expect(downFor.get(p.id)).toBeLessThan(6);
        toPlayer = Math.min(toPlayer, Math.hypot(p.x - here.x, p.z - here.z));
        for (const o of now) if (o.id > p.id) nearest = Math.min(nearest, Math.hypot(o.x - p.x, o.z - p.z));
        const [dx, dz] = [p.x - car.x, p.z - car.z];
        inCar = Math.max(inCar, Math.min(2.2 - Math.abs(dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw)), 0.9 - Math.abs(dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw))));
      }
    }
    expect(nearest).toBeGreaterThan(CONTACT.apart - 0.12);
    expect(toPlayer).toBeGreaterThan(CONTACT.playerRadius + 0.2);
    expect(inCar).toBeLessThan(0.15);
    expect(longest).toBeLessThan(0.9);
    expect(ran).toBeGreaterThan(20);
    expect(hits).toBeLessThan(4);
  });
});
