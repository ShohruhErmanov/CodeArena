import { beforeEach, describe, expect, it } from "vitest";
import {
  consumeDriving,
  holdVirtualKey,
  consumeMovement,
  inputStore,
  isTypingTarget,
  pressKey,
  releaseAll,
  releaseKey,
  requestJump,
  resetInput,
  setInputEnabled,
  setJoystick,
  setSprintToggle,
} from "./inputStore";

describe("input store", () => {
  beforeEach(() => resetInput());

  it("maps WASD and arrows to movement axes", () => {
    pressKey("KeyW");
    pressKey("KeyD");
    const m = consumeMovement();
    expect(m.y).toBeCloseTo(Math.SQRT1_2);
    expect(m.x).toBeCloseTo(Math.SQRT1_2);
    releaseKey("KeyW");
    releaseKey("KeyD");
    pressKey("ArrowDown");
    expect(consumeMovement().y).toBe(-1);
  });

  it("cancels opposite keys", () => {
    pressKey("KeyA");
    pressKey("KeyD");
    expect(consumeMovement().x).toBe(0);
  });

  it("treats Space as an edge: one jump per press, consumed once", () => {
    pressKey("Space");
    expect(consumeMovement().jumpPressed).toBe(true);
    expect(consumeMovement().jumpPressed).toBe(false);
    pressKey("Space"); // key repeat while held
    expect(consumeMovement().jumpPressed).toBe(false);
    releaseKey("Space");
    pressKey("Space");
    expect(consumeMovement().jumpPressed).toBe(true);
  });

  it("sprints with Shift or the touch toggle", () => {
    pressKey("ShiftLeft");
    expect(consumeMovement().sprint).toBe(true);
    releaseKey("ShiftLeft");
    setSprintToggle(true);
    expect(consumeMovement().sprint).toBe(true);
  });

  it("combines and clamps keyboard and joystick to the unit circle", () => {
    setJoystick(3, 4);
    const fromStick = consumeMovement();
    expect(Math.hypot(fromStick.x, fromStick.y)).toBeCloseTo(1);
    pressKey("KeyW");
    const combined = consumeMovement();
    expect(Math.hypot(combined.x, combined.y)).toBeLessThanOrEqual(1 + 1e-9);
  });

  it("releases every key and the stick (window blur)", () => {
    pressKey("KeyW");
    setJoystick(0.5, 0.5);
    releaseAll();
    expect(consumeMovement()).toMatchObject({ x: 0, y: 0 });
    expect(inputStore.getState().keys.size).toBe(0);
  });

  it("ignores all movement while disabled (dialog open)", () => {
    setInputEnabled(false);
    pressKey("KeyW");
    requestJump();
    expect(consumeMovement()).toEqual({ x: 0, y: 0, sprint: false, jumpPressed: false, interactPressed: false });
    setInputEnabled(true);
    pressKey("KeyE");
    expect(consumeMovement().interactPressed).toBe(true);
  });

  it("ignores unbound keys", () => {
    pressKey("KeyQ");
    expect(inputStore.getState().keys.size).toBe(0);
  });
});

describe("driving input", () => {
  beforeEach(() => resetInput());

  it("maps W/S to throttle, A/D to steering (left positive) and holds Space as the handbrake", () => {
    pressKey("KeyW");
    pressKey("KeyA");
    pressKey("Space");
    expect(consumeDriving()).toMatchObject({ throttle: 1, steer: 1, handbrake: true });
    releaseKey("KeyW");
    releaseKey("KeyA");
    pressKey("KeyS");
    pressKey("KeyD");
    expect(consumeDriving()).toMatchObject({ throttle: -1, steer: -1, handbrake: true });
  });

  it("consumes E, C and R once each, and drops a jump queued while driving", () => {
    pressKey("KeyE");
    pressKey("KeyC");
    pressKey("KeyR");
    expect(consumeDriving()).toMatchObject({ interactPressed: true, cameraPressed: true, resetPressed: true });
    expect(consumeDriving()).toMatchObject({ interactPressed: false, cameraPressed: false, resetPressed: false });
    releaseKey("Space");
    pressKey("Space");
    consumeDriving();
    expect(consumeMovement().jumpPressed).toBe(false);
  });

  it("reads touch pedals through the same key codes, without doubling up", () => {
    holdVirtualKey("KeyW", true);
    pressKey("KeyW"); // the keyboard too: still one press
    expect(consumeDriving().throttle).toBe(1);
    holdVirtualKey("KeyW", false);
    expect(consumeDriving().throttle).toBe(0);
  });
});

describe("isTypingTarget", () => {
  it("recognises form fields and contenteditable", () => {
    expect(isTypingTarget({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: "TEXTAREA" } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: "CANVAS", isContentEditable: false } as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
