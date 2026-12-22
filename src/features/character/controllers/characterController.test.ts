import { describe, expect, it } from "vitest";
import { boxCollider, type CollisionWorld } from "../physics/collision";
import {
  cameraRelativeDirection,
  createCharacterState,
  DEFAULT_CONTROLLER_CONFIG as C,
  horizontalSpeed,
  stepCharacter,
  type MoveInput,
} from "./characterController";

const DT = 1 / 60;
const NONE: MoveInput = { x: 0, y: 0, sprint: false, jumpPressed: false };

function flatWorld(extra: Partial<CollisionWorld> = {}): CollisionWorld {
  return {
    colliders: [],
    walkables: [],
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 },
    ...extra,
  };
}

function run(seconds: number, fn: () => void): void {
  for (let i = 0; i < Math.round(seconds / DT); i += 1) fn();
}

describe("cameraRelativeDirection", () => {
  it("moves away from a camera behind the character (+Z camera → forward is -Z)", () => {
    const d = cameraRelativeDirection({ x: 0, y: 1 }, 0);
    expect(d.x).toBeCloseTo(0);
    expect(d.z).toBeCloseTo(-1);
  });

  it("strafes right relative to the camera and normalises diagonals", () => {
    const right = cameraRelativeDirection({ x: 1, y: 0 }, 0);
    expect(right.x).toBeCloseTo(1);
    const diagonal = cameraRelativeDirection({ x: 1, y: 1 }, Math.PI / 3);
    expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(1);
  });

  it("rotates with the camera yaw", () => {
    const d = cameraRelativeDirection({ x: 0, y: 1 }, Math.PI / 2); // camera on +X looking -X
    expect(d.x).toBeCloseTo(-1);
    expect(d.z).toBeCloseTo(0);
  });
});

describe("stepCharacter: ground movement", () => {
  it("accelerates smoothly to walk speed and decelerates to a stop", () => {
    const world = flatWorld();
    const s = createCharacterState(0, 0, 0, world);
    stepCharacter(s, { ...NONE, y: 1 }, 0, DT, world);
    expect(horizontalSpeed(s)).toBeGreaterThan(0);
    expect(horizontalSpeed(s)).toBeLessThan(C.walkSpeed); // not instant
    run(1, () => stepCharacter(s, { ...NONE, y: 1 }, 0, DT, world));
    expect(horizontalSpeed(s)).toBeCloseTo(C.walkSpeed, 5);
    expect(s.z).toBeLessThan(-1.2);
    run(1, () => stepCharacter(s, NONE, 0, DT, world));
    expect(horizontalSpeed(s)).toBe(0);
  });

  it("sprints at run speed", () => {
    const world = flatWorld();
    const s = createCharacterState(0, 0, 0, world);
    run(1, () => stepCharacter(s, { ...NONE, y: 1, sprint: true }, 0, DT, world));
    expect(horizontalSpeed(s)).toBeCloseTo(C.runSpeed, 5);
  });

  it("turns the model toward the movement direction", () => {
    const world = flatWorld();
    const s = createCharacterState(0, 0, 0, world);
    run(1, () => stepCharacter(s, { ...NONE, x: 1 }, 0, DT, world)); // move +X
    expect(s.yaw).toBeCloseTo(Math.PI / 2, 2);
  });

  it("keeps facing when input stops", () => {
    const world = flatWorld();
    const s = createCharacterState(0, 0, 1.2, world);
    run(0.5, () => stepCharacter(s, NONE, 0, DT, world));
    expect(s.yaw).toBe(1.2);
  });
});

describe("stepCharacter: jumping and gravity", () => {
  it("jumps, falls back under gravity and reports the landing", () => {
    const world = flatWorld();
    const s = createCharacterState(0, 0, 0, world);
    const first = stepCharacter(s, { ...NONE, jumpPressed: true }, 0, DT, world);
    expect(first.jumped).toBe(true);
    expect(s.grounded).toBe(false);
    let peak = 0;
    let landed = false;
    run(2, () => {
      const events = stepCharacter(s, NONE, 0, DT, world);
      peak = Math.max(peak, s.y);
      landed ||= events.landed;
    });
    const expectedPeak = (C.jumpSpeed * C.jumpSpeed) / (2 * C.gravity);
    expect(peak).toBeGreaterThan(expectedPeak * 0.9);
    expect(peak).toBeLessThan(expectedPeak * 1.1);
    expect(landed).toBe(true);
    expect(s.grounded).toBe(true);
    expect(s.y).toBe(0);
  });

  it("cannot jump again while airborne (no double jump)", () => {
    const world = flatWorld();
    const s = createCharacterState(0, 0, 0, world);
    stepCharacter(s, { ...NONE, jumpPressed: true }, 0, DT, world);
    run(0.25, () => stepCharacter(s, NONE, 0, DT, world));
    const vyBefore = s.vy;
    const events = stepCharacter(s, { ...NONE, jumpPressed: true }, 0, DT, world);
    expect(events.jumped).toBe(false);
    expect(s.vy).toBeLessThan(vyBefore);
  });

  it("buffers a jump pressed just before touchdown", () => {
    const world = flatWorld();
    const s = createCharacterState(0, 0, 0, world);
    stepCharacter(s, { ...NONE, jumpPressed: true }, 0, DT, world);
    let jumpedAgain = false;
    let pressed = false;
    run(2, () => {
      // Press once, about 0.08 s above the ground on the way down.
      const press = !pressed && s.vy < 0 && s.y < 0.22;
      if (press) pressed = true;
      jumpedAgain ||= stepCharacter(s, { ...NONE, jumpPressed: press }, 0, DT, world).jumped;
    });
    expect(pressed).toBe(true);
    expect(jumpedAgain).toBe(true);
  });

  it("does not report a landing for a tiny hop under the landing threshold", () => {
    const world = flatWorld();
    const s = createCharacterState(0, 0, 0, world);
    s.grounded = false;
    s.y = 0.05;
    let landed = false;
    run(0.2, () => (landed ||= stepCharacter(s, NONE, 0, DT, world).landed));
    expect(s.grounded).toBe(true);
    expect(landed).toBe(false);
  });
});

describe("stepCharacter: collision and terrain", () => {
  it("cannot walk through a building", () => {
    const world = flatWorld({ colliders: [boxCollider("wall", [0, -5], [20, 2], 10)] });
    const s = createCharacterState(0, 0, 0, world);
    run(4, () => stepCharacter(s, { ...NONE, y: 1, sprint: true }, 0, DT, world));
    // Wall spans z -6…-4; the character stops at its face minus its radius.
    expect(s.z).toBeGreaterThanOrEqual(-4 + C.radius - 1e-6);
  });

  it("slides along a wall when moving diagonally into it", () => {
    const world = flatWorld({ colliders: [boxCollider("wall", [0, -5], [40, 2], 10)] });
    const s = createCharacterState(0, 0, 0, world);
    run(3, () => stepCharacter(s, { ...NONE, x: 1, y: 1 }, 0, DT, world));
    expect(s.x).toBeGreaterThan(3);
    expect(s.z).toBeGreaterThanOrEqual(-4 + C.radius - 1e-6);
  });

  it("steps up onto the raised plaza deck without leaving the ground", () => {
    const world = flatWorld({ walkables: [{ x: 0, z: -10, radius: 5, height: 0.3 }] });
    const s = createCharacterState(0, 0, 0, world);
    let airborne = false;
    run(5, () => {
      stepCharacter(s, { ...NONE, y: 1 }, 0, DT, world);
      airborne ||= !s.grounded;
    });
    expect(airborne).toBe(false);
    expect(s.y).toBe(0.3);
  });

  it("stays inside the world bounds", () => {
    const world = flatWorld({ bounds: { minX: -5, maxX: 5, minZ: -5, maxZ: 5 } });
    const s = createCharacterState(0, 0, 0, world);
    run(5, () => stepCharacter(s, { ...NONE, y: 1, sprint: true }, 0, DT, world));
    expect(s.z).toBeGreaterThanOrEqual(-5 + C.radius - 1e-6);
  });

  it("ignores obstacles low enough to step over", () => {
    const world = flatWorld({ colliders: [boxCollider("curb", [0, -3], [10, 1], 0.2)] });
    const s = createCharacterState(0, 0, 0, world);
    run(3, () => stepCharacter(s, { ...NONE, y: 1 }, 0, DT, world));
    expect(s.z).toBeLessThan(-4);
  });
});
