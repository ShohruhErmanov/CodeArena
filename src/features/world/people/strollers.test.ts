import { describe, expect, it } from "vitest";
import { resolveCircle } from "@/features/character/physics/collision";
import { buildOpenWorld } from "../config/worldLayout";
import { AREA_ORDER, AREAS } from "../openworld/areas";
import { openGroundAt, surfaceKindAt } from "../openworld/terrain";
import { createCrowd, stepCrowd, type Viewer } from "./crowd";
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
});
