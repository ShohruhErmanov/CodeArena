import { describe, expect, it } from "vitest";
import { STREET_HEIGHTS } from "@/features/world/config/streets";
import { buildCollisionWorld, drawnHeight, PLAZA_DECK_HEIGHT, surfaceLiftAt, TECH_WALKWAY, visualGroundHeight } from "@/features/world/config/worldLayout";
import { groundHeightAt } from "../physics/collision";
import { createBodyLean, LEAN_LIMITS, stepBodyLean } from "./bodyLean";
import { CAMERA_FADE, cameraFadeOpacity } from "./cameraFade";
import { CONTACT_SHADOW_RADIUS, contactShadowAt, createContactShadowGeometry } from "./contactShadow";
import { absorbStep, decayStep } from "./stepSmoothing";
import { DEFAULT_FOLLOW_CAMERA } from "../camera/followCamera";
import { CLOSE, followRate } from "../camera/zoom";
import { DEFAULT_CONTROLLER_CONFIG } from "../controllers/characterController";

const DT = 1 / 60;

describe("step smoothing", () => {
  it("keeps the drawn height continuous over a step and then settles on the new surface", () => {
    const smoother = { offset: 0 };
    absorbStep(smoother, 0, PLAZA_DECK_HEIGHT);
    expect(PLAZA_DECK_HEIGHT + smoother.offset).toBeCloseTo(0);
    let last = 0;
    for (let i = 0; i < 60; i += 1) {
      const height = PLAZA_DECK_HEIGHT + decayStep(smoother, DT);
      expect(height).toBeGreaterThanOrEqual(last);
      last = height;
    }
    expect(smoother.offset).toBe(0);
  });
});

describe("body lean", () => {
  const run = (from: { speed: number; yaw: number }, to: { speed: number; yaw: number; grounded: boolean }, seconds: number) => {
    const lean = createBodyLean(from);
    let pitch = 0;
    let roll = 0;
    for (let i = 0; i < seconds / DT; i += 1) {
      stepBodyLean(lean, to, DT);
      if (Math.abs(lean.pitch) > Math.abs(pitch)) pitch = lean.pitch;
      if (Math.abs(lean.roll) > Math.abs(roll)) roll = lean.roll;
    }
    return { lean, pitch, roll };
  };

  it("tips forward on a start, back on a stop, and returns upright", () => {
    const start = run({ speed: 0, yaw: 0 }, { speed: 6.4, yaw: 0, grounded: true }, 2);
    expect(start.pitch).toBeGreaterThan(0.02);
    expect(start.lean.pitch).toBeCloseTo(0, 4);
    expect(run({ speed: 6.4, yaw: 0 }, { speed: 0, yaw: 0, grounded: true }, 2).pitch).toBeLessThan(-0.02);
  });

  it("leans into the turn, also across the ±π seam, and stays inside the limits", () => {
    expect(run({ speed: 6.4, yaw: 0 }, { speed: 6.4, yaw: 1.5, grounded: true }, 2).roll).toBeLessThan(-0.02);
    expect(run({ speed: 6.4, yaw: 3 }, { speed: 6.4, yaw: -3, grounded: true }, 2).roll).toBeLessThan(0);
    const hard = run({ speed: 0, yaw: 0 }, { speed: 60, yaw: 3, grounded: true }, 2);
    expect(Math.abs(hard.roll)).toBeLessThanOrEqual(LEAN_LIMITS.roll);
    expect(Math.abs(hard.pitch)).toBeLessThanOrEqual(LEAN_LIMITS.pitch);
  });

  it("stays upright in the air and when turning on the spot", () => {
    expect(run({ speed: 0, yaw: 0 }, { speed: 6.4, yaw: 1, grounded: false }, 1).roll).toBeCloseTo(0);
    expect(run({ speed: 0, yaw: 0 }, { speed: 0, yaw: 2, grounded: true }, 1).roll).toBeCloseTo(0);
  });
});

describe("camera fade", () => {
  it("never fades at distances the player can choose and is gone before the near plane reaches the head", () => {
    expect(cameraFadeOpacity(DEFAULT_FOLLOW_CAMERA.minDistance)).toBe(1);
    expect(cameraFadeOpacity(CAMERA_FADE.end)).toBe(0);
    expect(CAMERA_FADE.end).toBeGreaterThan(CLOSE.near + 0.2);
    expect(cameraFadeOpacity(0.7)).toBeGreaterThan(0);
    // Running at the camera shortens the distance by the camera's lag.
    const { runSpeed } = DEFAULT_CONTROLLER_CONFIG;
    expect(cameraFadeOpacity(DEFAULT_FOLLOW_CAMERA.minDistance - runSpeed / Math.min(28, followRate(DEFAULT_FOLLOW_CAMERA.minDistance)))).toBe(1);
  });
});

describe("contact shadow", () => {
  it("is strongest on the ground and gone at the top of a fall", () => {
    expect(contactShadowAt(0)).toEqual({ strength: 1, scale: 1 });
    expect(contactShadowAt(1).strength).toBeLessThan(0.3);
    expect(contactShadowAt(5).strength).toBe(0);
  });

  it("fades to nothing at the rim", () => {
    const geometry = createContactShadowGeometry();
    const position = geometry.getAttribute("position");
    const color = geometry.getAttribute("color");
    for (let i = 0; i < position.count; i += 1) {
      const radius = Math.hypot(position.getX(i), position.getZ(i));
      if (radius < 0.001) expect(color.getW(i)).toBe(1);
      if (radius > CONTACT_SHADOW_RADIUS - 0.001) expect(color.getW(i)).toBeCloseTo(0);
    }
    geometry.dispose();
  });
});

describe("drawn ground height", () => {
  const world = buildCollisionWorld(0);

  it("stands on avenues and walkways without changing the collision ground", () => {
    expect(surfaceLiftAt(0, 60)).toBe(STREET_HEIGHTS.road);
    expect(surfaceLiftAt(-60, 3)).toBe(STREET_HEIGHTS.road);
    expect(surfaceLiftAt(6, 60)).toBe(STREET_HEIGHTS.walk);
    expect(surfaceLiftAt(27, 27)).toBe(0);
    expect(surfaceLiftAt(TECH_WALKWAY.x, TECH_WALKWAY.z)).toBe(TECH_WALKWAY.height);
    expect(groundHeightAt(world, 0, 60)).toBe(0);
    expect(visualGroundHeight(world, 6, 60)).toBe(STREET_HEIGHTS.walk);
    expect(visualGroundHeight(world, 0, 10)).toBe(PLAZA_DECK_HEIGHT);
  });

  it("never lowers the character", () => {
    expect(drawnHeight({ x: 6, y: 0, z: 60 })).toBe(STREET_HEIGHTS.walk);
    expect(drawnHeight({ x: 0, y: 1.2, z: 60 })).toBe(1.2);
    expect(drawnHeight({ x: 0, y: 0.3, z: 10 })).toBe(0.3);
  });
});
