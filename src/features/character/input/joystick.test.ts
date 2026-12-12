import { describe, expect, it } from "vitest";
import { joystickAxes, JOYSTICK_RADIUS } from "./joystick";

describe("joystickAxes", () => {
  it("returns zero inside the dead zone", () => {
    expect(joystickAxes(2, 2)).toEqual({ x: 0, y: 0 });
    expect(joystickAxes(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it("maps up on screen to forward (+y) and saturates at the rim", () => {
    const up = joystickAxes(0, -JOYSTICK_RADIUS * 3);
    expect(up.y).toBeCloseTo(1);
    expect(up.x).toBeCloseTo(0);
  });

  it("scales smoothly between dead zone and rim", () => {
    const half = joystickAxes(JOYSTICK_RADIUS / 2, 0);
    expect(half.x).toBeGreaterThan(0.3);
    expect(half.x).toBeLessThan(0.6);
  });
});
