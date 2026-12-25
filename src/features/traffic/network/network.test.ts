import { describe, expect, it } from "vitest";
import { buildCollisionWorld } from "@/features/world/config/worldLayout";
import { openLayout } from "@/features/world/openworld/layout";
import { ROUNDABOUTS } from "@/features/world/openworld/plan";
import { surfaceKindAt } from "@/features/world/openworld/terrain";
import { roadNetwork } from "./network";
import { angleBetween } from "./path";
import { findRoute } from "./route";

const net = roadNetwork();
const lanes = [...net.lanes.values()];
const junctions = [...net.junctions.values()];

describe("road network", () => {
  it("covers every junction of the city", () => {
    const count = (shape: string) => junctions.filter((j) => j.shape === shape).length;
    expect(count("roundabout")).toBe(ROUNDABOUTS.length);
    expect(count("ring")).toBe(1);
    expect(count("four-way")).toBe(6);
    expect(count("three-way")).toBeGreaterThanOrEqual(25);
    expect(junctions.filter((j) => j.signals).length).toBeGreaterThanOrEqual(24);
  });

  it("joins lanes without gaps or kinks", () => {
    for (const lane of lanes) {
      expect(lane.next.length, lane.id).toBeGreaterThan(0);
      expect(lane.prev.length, lane.id).toBeGreaterThan(0);
      const end = lane.path.pose(lane.path.length);
      for (const id of lane.next) {
        const start = net.lanes.get(id)!.path.pose(0);
        expect(Math.hypot(end.x - start.x, end.z - start.z), `${lane.id} > ${id}`).toBeLessThan(0.35);
        expect(Math.abs(angleBetween(end.yaw, start.yaw)), `${lane.id} > ${id}`).toBeLessThan(0.2);
      }
    }
  });

  it("keeps to the right of the oncoming lane", () => {
    for (const lane of lanes.filter((l) => l.opposite)) {
      const p = lane.path.pose(lane.path.length / 2);
      const { side } = lane.path.project(p.x, p.z);
      expect(Math.abs(side)).toBeLessThan(0.01);
      const other = net.lanes.get(lane.opposite!)!.path;
      const near = other.pose(other.project(p.x, p.z).s);
      expect(lane.path.project(near.x, near.z).side, lane.id).toBeLessThan(-2);
    }
  });

  it("leads from every road to every other one", () => {
    const roads = lanes.filter((l) => l.kind === "road");
    const start = roads[0]!;
    for (const road of roads) {
      if (road === start) continue;
      expect(findRoute(net, start.id, road.id), road.id).not.toBeNull();
      expect(findRoute(net, road.id, start.id), road.id).not.toBeNull();
    }
  });

  it("runs over roads only, never through a building or another solid thing", () => {
    const world = buildCollisionWorld(Infinity);
    const solid = world.colliders.filter((c) => !c.id.startsWith("vehicle-") && !("moves" in c && c.moves));
    const problems: string[] = [];
    for (const lane of lanes) {
      for (let s = 0; s <= lane.path.length; s += 2) {
        const { x, z } = lane.path.pose(s);
        if (Math.max(Math.abs(x), Math.abs(z)) > 152 && surfaceKindAt(x, z) !== "road") problems.push(`${lane.id} ${s} is not on a road`);
        for (const c of solid) {
          const inside = c.kind === "cylinder" ? Math.hypot(c.x - x, c.z - z) < c.radius + 0.9 : x > c.minX - 0.9 && x < c.maxX + 0.9 && z > c.minZ - 0.9 && z < c.maxZ + 0.9 && (c.minY ?? 0) < 2;
          if (inside) problems.push(`${lane.id} ${s.toFixed(0)} hits ${c.id}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("can be driven: no turn is tighter than a car can steer", () => {
    for (const lane of lanes) for (let s = 1; s < lane.path.length - 1; s += 0.5) expect(1 / Math.max(1e-6, Math.abs(lane.path.curvature(s))), lane.id).toBeGreaterThan(3);
  });

  it("knows conflicts from both sides and gives exactly one of two crossing directions the right of way", () => {
    for (const lane of lanes) {
      for (const c of lane.conflicts) {
        const other = net.lanes.get(c.lane)!;
        expect(other.conflicts.some((d) => d.lane === lane.id), `${lane.id} x ${other.id}`).toBe(true);
        expect(lane.yieldsTo.has(other.id) && other.yieldsTo.has(lane.id)).toBe(false);
      }
    }
  });

  it("has a light at every arm of a signalled junction where the city already had one", () => {
    const arms = junctions.filter((j) => j.signals && j.id !== "plaza-ring").flatMap((j) => j.arms);
    for (const light of openLayout().props.filter((p) => p.piece === "Traffic_Light")) {
      const near = arms.find((a) => Math.hypot(a.pose.x - light.x, a.pose.z - light.z) < a.half + 2);
      expect(near, `${light.x} ${light.z}`).toBeDefined();
    }
  });

  it("puts a crossing on the lanes that people walk over", () => {
    for (const c of net.crossings.filter((x) => x.painted)) expect(c.lanes.length, c.id).toBeGreaterThan(0);
  });
});
