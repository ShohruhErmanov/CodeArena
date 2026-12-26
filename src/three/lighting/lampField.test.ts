import { DataUtils } from "three";
import { describe, expect, it } from "vitest";
import { createLampField, FIELD_HALF, lampLight } from "./lampField";

const read = (data: Uint16Array, x: number, z: number, channel: 0 | 1) => {
  const pixel = (v: number) => Math.floor(((v + FIELD_HALF) / (2 * FIELD_HALF)) * 1024);
  return DataUtils.fromHalfFloat(data[(pixel(z) * 1024 + pixel(x)) * 2 + channel]!);
};

describe("light of the street lamps", () => {
  it("falls off with distance, slower for a higher lamp, and ends", () => {
    expect(lampLight(0, 5)).toBe(1);
    expect(lampLight(4, 5)).toBeLessThan(lampLight(2, 5));
    expect(lampLight(4, 3)).toBeLessThan(lampLight(4, 6));
    expect(lampLight(15, 5)).toBe(0);
  });

  it("puts every lamp where it stands, with the height of its ground, and adds up where pools meet", () => {
    const { data } = createLampField([{ x: 100, z: -200, ground: 3, height: 5.6 }, { x: 108, z: -200, ground: 3, height: 5.6 }]).image as { data: Uint16Array };
    expect(read(data, 100, -200, 0)).toBeGreaterThan(0.9);
    expect(read(data, 100, -200, 1)).toBeCloseTo(3);
    expect(read(data, 104, -200, 0)).toBeGreaterThan(lampLight(4, 5.6) * 1.7);
    expect(read(data, -100, 200, 0)).toBe(0);
  });
});
