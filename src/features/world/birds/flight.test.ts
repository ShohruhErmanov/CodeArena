import { describe, expect, it } from "vitest";
import { DEFAULT_FOLLOW_CAMERA } from "@/features/character/camera/followCamera";
import { QUALITY_PROFILES } from "../config/quality";
import { buildCollisionWorld } from "../config/worldLayout";
import { PERIMETER } from "../openworld/plan";
import { inOldCity, landHeight, outside } from "../openworld/terrain";
import { openLayout } from "../openworld/layout";
import { FAIR } from "./conditions";
import { createFlock, FLIGHT, stepFlock, thinFlock, type Flock } from "./flight";
import { SAFE_HEIGHT } from "./safeHeight";

const COUNT = QUALITY_PROFILES.high.birdCount;
const SEEDS = [1, 2, 3, 20261220];

function fly(flock: Flock, seconds: number, fps: number, check: () => void): void {
  for (let i = 0; i < seconds * fps; i += 1) {
    stepFlock(flock, 1 / fps);
    check();
  }
}

function closestPair({ birds }: Flock): number {
  let closest = Infinity;
  for (const a of birds) {
    for (const b of birds) {
      if (a === b) break;
      closest = Math.min(closest, (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
    }
  }
  return Math.sqrt(closest);
}

/** What a bird at the lowest safe height could come within 2 m of; the tower has its own check. */
const solids = [...buildCollisionWorld(Infinity).colliders, ...openLayout().colliders.filter((c) => c.kind !== "segment" && /block|tower/.test(c.id))].filter((c) => c.id !== "developer-tower" && c.height > SAFE_HEIGHT.min - 2);

/** Height of the tallest of them within a wing's reach of (x, z). */
function tallestBelow(x: number, z: number): number {
  let tallest = 0;
  for (const c of solids) {
    if (c.height <= tallest || c.kind === "segment") continue;
    const dx = c.kind === "box" ? Math.max(0, c.minX - x, x - c.maxX) : x - c.x;
    const dz = c.kind === "box" ? Math.max(0, c.minZ - z, z - c.maxZ) : z - c.z;
    const reach = c.kind === "box" ? 2 : c.radius + 2;
    if (dx * dx + dz * dz < reach * reach) tallest = c.height;
  }
  return tallest;
}

describe("bird flight", () => {
  it("stays above the player, the walking camera and street furniture, inside the world", () => {
    const { maxDistance, maxPitch, pivotHeight } = DEFAULT_FOLLOW_CAMERA;
    expect(SAFE_HEIGHT.min).toBeGreaterThan(maxDistance * Math.sin(maxPitch) + pivotHeight + 1);
    const { colliders } = buildCollisionWorld(Infinity);
    expect(Math.max(...colliders.filter((c) => c.id.startsWith("prop")).map((c) => c.height))).toBeLessThan(SAFE_HEIGHT.min - 3);
  });

  it("can climb as fast as the safe height rises", () => {
    expect(FLIGHT.climbRate).toBeGreaterThan(FLIGHT.speed.max * SAFE_HEIGHT.slope);
  });

  it.each(SEEDS)("keeps to its area, clear of roofs, the tower and other birds for five minutes (seed %i)", (seed) => {
    const flock = createFlock(COUNT, seed);
    let farthest = -Infinity;
    let nearestTower = Infinity;
    let overRoofs = Infinity;
    let lowest = Infinity;
    let closest = closestPair(flock);
    fly(flock, 300, 30, () => {
      for (const b of flock.birds) {
        farthest = Math.max(farthest, outside(PERIMETER, b.x, b.z));
        nearestTower = Math.min(nearestTower, Math.hypot(b.x - FLIGHT.tower.x, b.z - FLIGHT.tower.z));
        lowest = Math.min(lowest, b.y - (inOldCity(b.x, b.z) ? 0 : landHeight(b.x, b.z)));
        overRoofs = Math.min(overRoofs, b.y - tallestBelow(b.x, b.z));
      }
      closest = Math.min(closest, closestPair(flock));
    });
    expect(farthest).toBeLessThanOrEqual(-FLIGHT.area.limit + 0.5);
    expect(nearestTower).toBeGreaterThanOrEqual(FLIGHT.tower.keepOut - 1e-6);
    expect(lowest).toBeGreaterThanOrEqual(SAFE_HEIGHT.min - 1);
    expect(overRoofs).toBeGreaterThan(2);
    expect(closest).toBeGreaterThanOrEqual(FLIGHT.spacing.min);
  });

  it("gives birds different speeds, heights and wing beats", () => {
    const { birds } = createFlock(COUNT, 1);
    for (const pick of ["speed", "y", "flapPhase"] as const) expect(new Set(birds.map((b) => b[pick])).size).toBe(COUNT);
    for (const b of birds) {
      expect(b.speed).toBeGreaterThanOrEqual(FLIGHT.speed.min);
      expect(b.speed).toBeLessThanOrEqual(FLIGHT.speed.max);
    }
  });

  it("changes speed, height and course on the way, within its limits", () => {
    const flock = createFlock(COUNT, 4);
    const seen = flock.birds.map(() => ({ speed: [Infinity, 0], y: [Infinity, 0], quarters: new Set<number>() }));
    fly(flock, 120, 30, () => {
      flock.birds.forEach((b, i) => {
        const s = seen[i]!;
        s.speed = [Math.min(s.speed[0]!, b.speed), Math.max(s.speed[1]!, b.speed)];
        s.y = [Math.min(s.y[0]!, b.y), Math.max(s.y[1]!, b.y)];
        s.quarters.add(Math.floor(b.heading / (Math.PI / 2)));
      });
    });
    for (const s of seen) {
      expect(s.speed[0]).toBeGreaterThanOrEqual(FLIGHT.speed.min);
      expect(s.speed[1]).toBeLessThanOrEqual(FLIGHT.speed.max);
      expect(s.speed[1]! - s.speed[0]!).toBeGreaterThan(1);
      expect(s.y[1]! - s.y[0]!).toBeGreaterThan(5);
      expect(s.quarters.size).toBeGreaterThan(2);
    }
  });

  it("alternates between beating its wings and gliding", () => {
    const flock = createFlock(COUNT, 6);
    const changes = flock.birds.map(() => ({ gliding: false, count: 0 }));
    fly(flock, 60, 30, () => {
      flock.birds.forEach((b, i) => {
        const c = changes[i]!;
        if (c.gliding ? b.flapEffort > 0.9 : b.flapEffort < 0.1) {
          c.gliding = !c.gliding;
          c.count += 1;
        }
      });
    });
    for (const c of changes) expect(c.count).toBeGreaterThan(3);
  });

  it("is the same for the same seed and different for another", () => {
    const run = (seed: number) => {
      const flock = createFlock(COUNT, seed);
      fly(flock, 10, 60, () => {});
      return flock.birds;
    };
    expect(run(7)).toEqual(run(7));
    expect(run(7)).not.toEqual(run(8));
  });

  it("turns and moves smoothly, even after a stall", () => {
    const flock = createFlock(COUNT, 5);
    for (const delta of [1 / 60, 1 / 30, 5]) {
      const before = flock.birds.map((b) => ({ ...b }));
      stepFlock(flock, delta);
      const dt = Math.min(delta, 0.1);
      flock.birds.forEach((b, i) => {
        const was = before[i]!;
        expect(Math.hypot(b.x - was.x, b.z - was.z)).toBeLessThanOrEqual(FLIGHT.speed.max * dt + 1e-6);
        const turned = Math.atan2(Math.sin(b.heading - was.heading), Math.cos(b.heading - was.heading));
        expect(Math.abs(turned)).toBeLessThanOrEqual(FLIGHT.turnRate * dt + 1e-6);
      });
    }
  });

  it("glides while sinking and beats its wings while climbing", () => {
    const settle = (from: number, above: number, seconds: number) => {
      const flock = createFlock(1, 3);
      const bird = flock.birds[0]!;
      bird.y = from;
      bird.target = { x: -bird.x, z: -bird.z, above };
      fly(flock, seconds, 60, () => {});
      return bird.flapEffort;
    };
    expect(settle(70, 1, 3)).toBeLessThan(0.2);
    expect(settle(16, 12, 1.5)).toBeGreaterThan(0.8);
  });

  it("covers the whole world, and keeps some birds over the player", () => {
    const flock = createFlock(COUNT, 9, { x: 0, z: 0 });
    const seen = new Set<string>();
    let near = 0;
    let samples = 0;
    for (let i = 0; i < 400 * 15; i += 1) {
      stepFlock(flock, 1 / 15, { x: 0, z: 0 });
      for (const b of flock.birds) {
        seen.add(`${Math.sign(Math.trunc(b.x / 170))}:${Math.sign(Math.trunc(b.z / 170))}`);
        near += Math.hypot(b.x, b.z) < 220 ? 1 : 0;
        samples += 1;
      }
    }
    // The old city and all eight sides around it.
    expect(seen.size).toBe(9);
    expect(near / samples).toBeGreaterThan(0.3);
  });

  it("sends most storks home at night and in storms, out of sight, but never all", () => {
    const flock = createFlock(COUNT, 3);
    thinFlock(flock, { ...FAIR, night: 1 }, { x: 5000, z: 0 });
    const out = flock.birds.filter((b) => !b.hidden).length;
    expect(out).toBeGreaterThan(3);
    expect(out).toBeLessThan(COUNT / 2);
    thinFlock(flock, FAIR, { x: 5000, z: 0 });
    expect(flock.birds.every((b) => !b.hidden)).toBe(true);
    // Nobody vanishes before the player's eyes.
    const bird = flock.birds.at(-1)!;
    thinFlock(flock, { ...FAIR, night: 1 }, { x: bird.x, z: bird.z });
    expect(bird.hidden).toBe(false);
  });
});
