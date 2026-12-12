import { describe, expect, it } from "vitest";
import { shouldStream, STREAM_HYSTERESIS } from "./streaming";

describe("shouldStream", () => {
  it("loads inside the radius and unloads only past radius + hysteresis", () => {
    expect(shouldStream(100, 150, false)).toBe(true);
    expect(shouldStream(160, 150, false)).toBe(false);
    expect(shouldStream(160, 150, true)).toBe(true); // stays resident near the edge
    expect(shouldStream(150 + STREAM_HYSTERESIS + 1, 150, true)).toBe(false);
  });
});
