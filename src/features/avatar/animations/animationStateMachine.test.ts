import { describe, expect, it } from "vitest";
import { DEFAULT_CONTROLLER_CONFIG } from "@/features/character/controllers/characterController";
import {
  CLIP_REFERENCE_SPEED,
  clipTimeScale,
  JUMP_CLIP_DURATION,
  LOCOMOTION_THRESHOLDS as T,
  nextAnimationState,
  stepAnimationMachine,
  type AnimationMachine,
  type LocomotionSample,
} from "./animationStateMachine";

const ground = (speed: number, landTimer = 0): LocomotionSample => ({ grounded: true, speed, verticalSpeed: 0, airTime: 0, landTimer });
const air = (airTime: number, verticalSpeed = -1): LocomotionSample => ({ grounded: false, speed: 2, verticalSpeed, airTime, landTimer: 0 });
const settled = (state: AnimationMachine["state"]): AnimationMachine => ({ state, elapsed: 1 });

describe("nextAnimationState", () => {
  it("selects idle, walk and run by speed", () => {
    expect(nextAnimationState(settled("Idle"), ground(0))).toBe("Idle");
    expect(nextAnimationState(settled("Idle"), ground(2))).toBe("Walk");
    expect(nextAnimationState(settled("Walk"), ground(6))).toBe("Run");
    expect(nextAnimationState(settled("Run"), ground(0))).toBe("Idle");
  });

  it("uses hysteresis around the walk/run boundary", () => {
    const between = (T.runEnter + T.runExit) / 2;
    expect(nextAnimationState(settled("Walk"), ground(between))).toBe("Walk");
    expect(nextAnimationState(settled("Run"), ground(between))).toBe("Run");
  });

  it("holds a fresh locomotion state briefly to prevent flicker", () => {
    expect(nextAnimationState({ state: "Walk", elapsed: 0.02 }, ground(0))).toBe("Walk");
    expect(nextAnimationState({ state: "Walk", elapsed: T.minHold }, ground(0))).toBe("Idle");
  });

  it("shows the air pose on the first frame of a jump, even in a fresh state", () => {
    expect(nextAnimationState(settled("Run"), air(1 / 60, 8))).toBe("Jump");
    expect(nextAnimationState({ state: "Walk", elapsed: 0 }, air(1 / 60, 8))).toBe("Jump");
  });

  it("shows the air pose of a fall only after the air delay (ignores steps)", () => {
    expect(nextAnimationState(settled("Walk"), air(0.05))).toBe("Walk");
    expect(nextAnimationState(settled("Walk"), air(T.airDelay))).toBe("Jump");
  });

  it("plays Land after a real jump and then returns to locomotion", () => {
    expect(nextAnimationState(settled("Jump"), ground(0, 0.3))).toBe("Land");
    expect(nextAnimationState({ state: "Land", elapsed: 0.05 }, ground(0, 0.2))).toBe("Land");
    expect(nextAnimationState({ state: "Land", elapsed: 0.4 }, ground(0, 0))).toBe("Idle");
  });

  it("lets a moving landing blend into walking early", () => {
    expect(nextAnimationState({ state: "Land", elapsed: 0.05 }, ground(1.5, 0.2))).toBe("Land");
    expect(nextAnimationState({ state: "Land", elapsed: T.movingLandMin }, ground(1.5, 0.2))).toBe("Walk");
  });
});

describe("stepAnimationMachine", () => {
  it("reports changes and tracks elapsed time", () => {
    const machine: AnimationMachine = { state: "Idle", elapsed: 0 };
    expect(stepAnimationMachine(machine, ground(0), 0.2)).toBe(false);
    expect(machine.elapsed).toBeCloseTo(0.2);
    expect(stepAnimationMachine(machine, ground(1.5), 0.1)).toBe(true);
    expect(machine).toEqual({ state: "Walk", elapsed: 0 });
  });

  it("never flickers when speed jitters around the walk threshold", () => {
    const machine: AnimationMachine = { state: "Idle", elapsed: 1 };
    let changes = 0;
    for (let i = 0; i < 120; i += 1) {
      const speed = T.walkEnter + (i % 2 === 0 ? 0.05 : -0.1);
      if (stepAnimationMachine(machine, ground(speed), 1 / 60)) changes += 1;
    }
    expect(changes).toBe(1);
  });
});

describe("clipTimeScale", () => {
  it("scales locomotion playback with speed within limits", () => {
    expect(clipTimeScale("Walk", CLIP_REFERENCE_SPEED.Walk)).toBeCloseTo(1);
    expect(clipTimeScale("Run", CLIP_REFERENCE_SPEED.Run)).toBeCloseTo(1);
    expect(clipTimeScale("Walk", 100)).toBe(1.35);
    expect(clipTimeScale("Idle", 5)).toBe(1);
  });

  it("stretches the jump over the flight time", () => {
    const C = DEFAULT_CONTROLLER_CONFIG;
    expect(JUMP_CLIP_DURATION / clipTimeScale("Jump", 0)).toBeCloseTo((2 * C.jumpSpeed) / C.gravity);
  });
});
