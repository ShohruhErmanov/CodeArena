import { beforeAll, describe, expect, it } from "vitest";
import { buildCollisionWorld } from "../config/worldLayout";
import { createCrowd, CROWD, stepCrowd, type Crowd, type Viewer } from "./crowd";
import type { Activity, Person } from "./person";
import { BODY_RADIUS, getWalkMap } from "./walkMap";

const STEP = 0.05;
const MINUTES = 4;
const solids = buildCollisionWorld(Infinity).colliders.filter((c) => c.height > 0.3);
const map = getWalkMap();

/** How deep a body stands in the worst building or piece of furniture, metres. */
function depthInSolids(p: Person): number {
  let depth = 0;
  for (const c of solids) {
    const away = c.kind === "box"
      ? Math.hypot(Math.max(0, c.minX - p.x, p.x - c.maxX), Math.max(0, c.minZ - p.z, p.z - c.maxZ))
      : Math.hypot(p.x - c.x, p.z - c.z) - c.radius;
    if (away < BODY_RADIUS) depth = Math.max(depth, BODY_RADIUS - away);
  }
  return depth;
}

interface Report {
  nearest: number;
  nearestToPlayer: number;
  deepest: number;
  onRoad: number;
  samples: number;
  longestStep: number;
  shownSuddenly: number;
  nearby: number[];
  seen: Set<Activity>;
  gestures: number;
  enteredDoors: number;
  stuck: number;
  slidingFeet: number;
  walkingOnTheSpot: number;
  paces: number[];
}

/** Lets a crowd live for a few minutes and writes down everything that must never happen. */
function watch(seed: number, player: (t: number, v: Viewer) => void): Report {
  const viewer: Viewer = { x: 0, z: 23, vx: 0, vz: 0, lookX: 0, lookZ: -1 };
  const crowd: Crowd = createCrowd(44, seed, viewer);
  const report: Report = {
    nearest: Infinity, nearestToPlayer: Infinity, deepest: 0, onRoad: 0, samples: 0, longestStep: 0, shownSuddenly: 0, nearby: [], seen: new Set(),
    gestures: 0, enteredDoors: 0, stuck: 0, slidingFeet: 0, walkingOnTheSpot: 0, paces: [],
  };
  const steps = (MINUTES * 60) / STEP;
  for (let s = 0; s < steps; s += 1) {
    const before = crowd.people.map((p) => ({ x: p.x, z: p.z, activity: p.activity, opacity: p.opacity, gait: p.gait, gesture: p.gesture }));
    player(s * STEP, viewer);
    stepCrowd(crowd, viewer, STEP);
    const out = crowd.people.filter((p) => p.activity !== "away");
    for (let i = 0; i < out.length; i += 1) {
      for (let j = i + 1; j < out.length; j += 1) {
        const dx = out[i]!.x - out[j]!.x;
        const dz = out[i]!.z - out[j]!.z;
        report.nearest = Math.min(report.nearest, Math.sqrt(dx * dx + dz * dz));
      }
    }
    crowd.people.forEach((p, i) => {
      const was = before[i]!;
      report.seen.add(p.activity);
      if (p.gesture && !was.gesture) report.gestures += 1;
      if (p.activity === "enter" && was.activity !== "enter") report.enteredDoors += 1;
      if (p.activity === "fade" && was.activity !== "fade" && p.stuck >= 3) report.stuck += 1;
      if (p.activity === "away") return;
      report.samples += 1;
      report.nearestToPlayer = Math.min(report.nearestToPlayer, Math.hypot(p.x - viewer.x, p.z - viewer.z));
      const covered = Math.hypot(p.x - was.x, p.z - was.z);
      if (was.opacity > 0.1) report.longestStep = Math.max(report.longestStep, covered);
      if (Math.abs(p.opacity - was.opacity) > 0.1) report.shownSuddenly += 1;
      if (p.activity !== "enter" && p.activity !== "leave") {
        if (map.isRoad(p.x, p.z)) report.onRoad += 1;
        if (s % 10 === 0) report.deepest = Math.max(report.deepest, depthInSolids(p));
      }
      // The walk clip may only run while the body moves, and must run when it does.
      if (covered < 1e-6 && p.gait !== was.gait) report.walkingOnTheSpot += 1;
      if (p.pace > 0.8 && p.moving < 0.5) report.slidingFeet += 1;
      if (p.activity === "walk" && s % 40 === 0) report.paces.push(p.pace);
    });
    if (s % 100 === 0) report.nearby.push(out.filter((p) => p.opacity > 0.5 && Math.hypot(p.x - viewer.x, p.z - viewer.z) < 90).length);
  }
  report.paces.sort((a, b) => a - b);
  return report;
}

const reports: Report[] = [];
beforeAll(() => {
  reports.push(
    watch(11, () => {}),
    // Walks around the plaza and looks where it goes.
    watch(12, (t, v) => {
      const angle = t * 0.05;
      v.vx = Math.cos(angle) * 28 * 0.05;
      v.vz = -Math.sin(angle) * 28 * 0.05;
      v.x = Math.sin(angle) * 28;
      v.z = Math.cos(angle) * 28;
      v.lookX = Math.cos(angle);
      v.lookZ = -Math.sin(angle);
    }),
  );
}, 60_000);

describe("crowd", () => {
  it("keeps people out of each other and out of the player", () => {
    for (const r of reports) {
      expect(r.nearest).toBeGreaterThan(CROWD.apart - 0.1);
      expect(r.nearestToPlayer).toBeGreaterThan(BODY_RADIUS + CROWD.playerRadius - 0.1);
    }
  });

  it("keeps people out of walls and furniture, and off the road", () => {
    for (const r of reports) {
      expect(r.deepest).toBeLessThan(0.06);
      expect(r.onRoad / r.samples).toBeLessThan(0.002);
    }
  });

  it("never lets anybody jump or pop up", () => {
    for (const r of reports) {
      expect(r.longestStep).toBeLessThan(0.2);
      expect(r.shownSuddenly).toBe(0);
    }
  });

  it("lets people walk, stop, talk, and use doors, and hardly ever get stuck", () => {
    const seen = new Set(reports.flatMap((r) => [...r.seen]));
    for (const activity of ["walk", "stop", "talk", "enter", "leave"] as const) expect(seen.has(activity), activity).toBe(true);
    for (const r of reports) {
      expect(r.gestures).toBeGreaterThan(3);
      expect(r.enteredDoors).toBeGreaterThan(10);
      expect(r.stuck).toBeLessThan(10);
    }
  });

  it("keeps the streets around the player peopled", () => {
    for (const r of reports) expect(Math.min(...r.nearby)).toBeGreaterThan(22);
  });

  it("has people around a player who has just travelled", () => {
    const viewer: Viewer = { x: 0, z: 23, vx: 0, vz: 0, lookX: 0, lookZ: -1 };
    const crowd = createCrowd(32, 3, viewer);
    for (let i = 0; i < 100; i += 1) stepCrowd(crowd, viewer, STEP);
    Object.assign(viewer, { x: -40, z: -90 });
    stepCrowd(crowd, viewer, STEP);
    const near = crowd.people.filter((p) => p.opacity > 0.9 && Math.hypot(p.x - viewer.x, p.z - viewer.z) < CROWD.appear.to + 2);
    expect(near.length).toBeGreaterThan(24);
    for (const p of crowd.people) if (p.activity === "walk") expect(map.nearestWalkable(p.x, p.z, 1)).not.toBeNull();
  });

  it("moves the feet only with the body, at different speeds", () => {
    for (const r of reports) {
      expect(r.walkingOnTheSpot).toBe(0);
      expect(r.slidingFeet / r.samples).toBeLessThan(0.001);
      const at = (share: number) => r.paces[Math.floor(r.paces.length * share)]!;
      expect(at(0.9) - at(0.1)).toBeGreaterThan(0.25);
      expect(at(0.5)).toBeGreaterThan(1);
      expect(at(0.5)).toBeLessThan(1.6);
    }
  });

  it("gives every seed the same city and groups that walk together", () => {
    const viewer: Viewer = { x: 0, z: 23, vx: 0, vz: 0, lookX: 0, lookZ: -1 };
    const [a, b] = [createCrowd(30, 5, viewer), createCrowd(30, 5, viewer)];
    for (let i = 0; i < 200; i += 1) {
      stepCrowd(a, viewer, STEP);
      stepCrowd(b, viewer, STEP);
    }
    expect(a.people.map((p) => [p.x, p.z])).toEqual(b.people.map((p) => [p.x, p.z]));
    const followers = a.people.filter((p) => p.leader && p.activity === "walk" && p.leader.activity === "walk");
    expect(followers.length).toBeGreaterThan(2);
    for (const p of followers) expect(Math.hypot(p.x - p.leader!.x, p.z - p.leader!.z)).toBeLessThan(6);
  });
});
