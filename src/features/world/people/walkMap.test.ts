import { describe, expect, it } from "vitest";
import { BUILDINGS } from "../config/buildings";
import { buildCollisionWorld } from "../config/worldLayout";
import { getPlaces, routeTo } from "./places";
import { BODY_RADIUS, getWalkMap } from "./walkMap";

const map = getWalkMap();
const world = buildCollisionWorld(Infinity);

describe("walk map", () => {
  it("knows pavement, road, crossings and solid things", () => {
    expect(map.isWalkable(6.4, 60)).toBe(true);
    expect(map.isWalkable(0, 60)).toBe(false);
    expect(map.isRoad(0, 60)).toBe(true);
    expect(map.isWalkable(0, 34.4)).toBe(true); // zebra
    expect(map.roomAt(0, 34.4)).toBe(0); // nobody stops on it
    expect(map.isWalkable(0, 0)).toBe(false); // inside the tower
    expect(map.isWalkable(26, 26)).toBe(false); // grass
    expect(map.isPassable(26, 26)).toBe(true);
  });

  it("keeps every walkable cell clear of everything solid", () => {
    const touching = Array.from(map.cells).filter((cell) => {
      const { x, z } = map.positionOf(cell);
      return map.keepOutOfSolids(x, z).collided;
    });
    expect(touching).toEqual([]);
  });

  it("finds a way between all places, and a door for every building", () => {
    const places = getPlaces();
    expect(places.filter((p) => p.kind === "door")).toHaveLength(BUILDINGS.length);
    expect(places.filter((p) => p.kind === "gate")).toHaveLength(8);
    expect(places.filter((p) => p.kind === "spot").length).toBeGreaterThan(20);
    const route = routeTo(places[0]!);
    expect(places.filter((p) => !map.isReachable(route, p.x, p.z)).map((p) => p.id)).toEqual([]);
  });

  it("leads from one end of the city to a door and cuts a corner by half a step at most", () => {
    const door = getPlaces().find((p) => p.id === "door-open-source-lab")!;
    let { x, z } = getPlaces().find((p) => p.kind === "gate" && p.z > 100)!;
    let arrived = false;
    for (let i = 0; i < 2000 && !arrived; i += 1) {
      const aim = map.ahead(routeTo(door), x, z, 6)!;
      const distance = Math.hypot(aim.x - x, aim.z - z);
      arrived = aim.arrived && distance < 0.6;
      const step = Math.min(0.5, distance);
      if (distance > 0) {
        x += ((aim.x - x) / distance) * step;
        z += ((aim.z - z) / distance) * step;
      }
      expect(map.nearestWalkable(x, z, 0.5)).not.toBeNull();
      expect(map.isRoad(x, z)).toBe(false);
    }
    expect(arrived).toBe(true);
    expect(world.colliders.length).toBeGreaterThan(100);
    expect(BODY_RADIUS).toBeLessThan(0.35);
  });
});
