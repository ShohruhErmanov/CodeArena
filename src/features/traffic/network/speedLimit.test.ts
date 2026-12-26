import { describe, expect, it } from "vitest";
import { KMH } from "./cityRoads";
import { roadNetwork } from "./network";
import { speedLimitAt } from "./speedLimit";

describe("speed limits for the player", () => {
  it("are those the traffic keeps to, on every lane", () => {
    let compared = 0;
    for (const lane of roadNetwork().lanes.values()) {
      if (lane.kind !== "road" || lane.path.length < 60) continue;
      const p = lane.path.pose(lane.path.length / 2);
      expect(speedLimitAt(p.x, p.z), lane.id).toBe(Math.round(lane.limit / KMH));
      compared += 1;
    }
    expect(compared).toBeGreaterThan(20);
  });

  it("are the city's on the avenue and there is none on the grass", () => {
    expect(speedLimitAt(2, 60)).toBe(40);
    expect(speedLimitAt(2, 320)).toBe(60);
    expect(speedLimitAt(60, 330)).toBeNull();
  });
});
