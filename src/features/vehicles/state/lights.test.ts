import { describe, expect, it } from "vitest";
import { BLINK_PERIOD, createLevels, createLights, flashing, lampLevels, stepLights, switchLights } from "./lights";

const still = { braking: false, reversing: false, door: 0 };

describe("car lights", () => {
  it("switches headlights with the tail lights, and brake lights with the brake only", () => {
    const lights = createLights();
    switchLights(lights, "headlights");
    expect(lampLevels(lights, still, createLevels())).toMatchObject({ head: 1, tail: 1, brake: 0, reverse: 0 });
    switchLights(lights, "headlights");
    expect(lampLevels(lights, { ...still, braking: true }, createLevels())).toMatchObject({ head: 0, tail: 0, brake: 1 });
  });

  it("flashes one side at once, both with the hazard lights, and never two signals together", () => {
    const lights = createLights();
    switchLights(lights, "indicateLeft");
    expect(lampLevels(lights, still, createLevels())).toMatchObject({ left: 1, right: 0 });
    stepLights(lights, 0, BLINK_PERIOD * 0.6);
    expect(flashing(lights)).toBe(false);
    switchLights(lights, "indicateRight");
    expect(lampLevels(lights, still, createLevels())).toMatchObject({ left: 0, right: 1 });
    switchLights(lights, "hazard");
    expect(lampLevels(lights, still, createLevels())).toMatchObject({ left: 1, right: 1 });
    switchLights(lights, "hazard");
    expect(lights.indicator).toBe("off");
  });

  it("cancels a turn signal after the turn, not before it and not for a turn the other way", () => {
    const lights = createLights();
    switchLights(lights, "indicateLeft");
    stepLights(lights, 0, 1);
    stepLights(lights, -0.4, 1);
    stepLights(lights, 0, 1);
    expect(lights.indicator).toBe("left");
    stepLights(lights, 0.4, 1);
    expect(lights.indicator).toBe("left");
    stepLights(lights, 0.01, 1);
    expect(lights.indicator).toBe("off");
  });

  it("lights the cabin while the door is open", () => {
    expect(lampLevels(createLights(), { ...still, door: 1 }, createLevels()).cabin).toBe(1);
    expect(lampLevels(createLights(), still, createLevels()).cabin).toBe(0);
  });
});
