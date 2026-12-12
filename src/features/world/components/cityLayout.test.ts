import { describe, expect, it } from "vitest";
import { generateCityBlocks } from "./cityLayout";

describe("generateCityBlocks", () => {
  it("is deterministic for a given seed", () => {
    expect(generateCityBlocks(40)).toEqual(generateCityBlocks(40));
    expect(generateCityBlocks(40, 1)).not.toEqual(generateCityBlocks(40, 2));
  });

  it("returns at most the requested count", () => {
    expect(generateCityBlocks(10)).toHaveLength(10);
    expect(generateCityBlocks(64).length).toBeLessThanOrEqual(64);
  });

  it("keeps the plaza and the avenues clear", () => {
    for (const block of generateCityBlocks(96)) {
      expect(Math.hypot(block.x, block.z)).toBeGreaterThanOrEqual(38);
      expect(Math.abs(block.x)).toBeGreaterThanOrEqual(14);
      expect(Math.abs(block.z)).toBeGreaterThanOrEqual(14);
      expect(block.height).toBeGreaterThan(0);
    }
  });
});
