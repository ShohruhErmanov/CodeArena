import { describe, expect, it } from "vitest";
import { BUILDINGS } from "../config/buildings";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";
import { QUALITY_PROFILES } from "../config/quality";
import { shouldStream, STREAM_HYSTERESIS } from "./streaming";

describe("shouldStream", () => {
  it("loads inside the radius and unloads only past radius + hysteresis", () => {
    expect(shouldStream(100, 150, false)).toBe(true);
    expect(shouldStream(160, 150, false)).toBe(false);
    expect(shouldStream(160, 150, true)).toBe(true); // stays resident near the edge
    expect(shouldStream(150 + STREAM_HYSTERESIS + 1, 150, true)).toBe(false);
  });
});

describe("stream reach while walking", () => {
  const loadedAt = (x: number, z: number, reach: number) =>
    DISTRICT_ORDER.filter((id) => {
      const { position, navigation } = DISTRICTS[id];
      return shouldStream(Math.hypot(x - position[0], z - position[1]), Math.min(navigation.streamRadius, reach), false);
    });

  it("always has the district around every arrival point and door", () => {
    for (const { tier, streamReach } of Object.values(QUALITY_PROFILES)) {
      for (const id of DISTRICT_ORDER) expect(loadedAt(...DISTRICTS[id].navigation.entryPoint, streamReach), `${tier} ${id}`).toContain(id);
      for (const building of BUILDINGS) {
        const [x, z] = [building.center[0], building.center[1] + building.size[1] / 2 + 3];
        expect(loadedAt(x, z, streamReach), `${tier} ${building.id}`).toContain(building.districtId);
      }
    }
  });

  it("leaves the far districts out at the start on Low and Medium, and loads all seven on High", () => {
    const [x, z] = DISTRICTS["central-plaza"].navigation.entryPoint;
    const near = ["central-plaza", "competition", "company", "marketplace", "backend"];
    expect(loadedAt(x, z, QUALITY_PROFILES.low.streamReach)).toEqual(near);
    expect(loadedAt(x, z, QUALITY_PROFILES.medium.streamReach)).toEqual(near);
    expect(loadedAt(x, z, QUALITY_PROFILES.high.streamReach)).toEqual([...DISTRICT_ORDER]);
  });
});
