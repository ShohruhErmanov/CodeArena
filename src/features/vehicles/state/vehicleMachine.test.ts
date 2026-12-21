import { describe, expect, it } from "vitest";
import { VEHICLES } from "../config/vehicles";
import {
  advance,
  anchors,
  beginEnter,
  beginExit,
  commandDoor,
  createDoor,
  createDriverMachine,
  createDriverPose,
  doorEase,
  HIPS_ABOVE_ROOT,
  enterTimeline,
  exitTimeline,
  EXIT_SPEED,
  nextCameraMode,
  sampleTimeline,
  stepDoor,
} from "./vehicleMachine";

const malibu = VEHICLES.find((v) => v.code === "malibu")!;

describe("driver state machine", () => {
  it("walks on foot → entering → seated → exiting → on foot", () => {
    const m = createDriverMachine();
    expect(beginEnter(m, "malibu", { occupied: false, grounded: true })).toBeNull();
    expect(m.phase).toBe("entering");
    expect(advance(m, 1, 3)).toBe("entering");
    expect(advance(m, 2.1, 3)).toBe("seated");
    expect(beginExit(m, { speed: 0, clear: true })).toBeNull();
    expect(m.phase).toBe("exiting");
    expect(advance(m, 5, 2.6)).toBe("onFoot");
    expect(m.vehicleId).toBeNull();
  });

  it("refuses invalid transitions and unsafe exits", () => {
    const m = createDriverMachine();
    expect(beginExit(m, { speed: 0, clear: true })).toBe("busy");
    expect(beginEnter(m, "malibu", { occupied: true, grounded: true })).toBe("occupied");
    expect(beginEnter(m, "malibu", { occupied: false, grounded: false })).toBe("airborne");
    beginEnter(m, "malibu", { occupied: false, grounded: true });
    expect(beginEnter(m, "gentra", { occupied: false, grounded: true })).toBe("busy"); // one car at a time
    expect(beginExit(m, { speed: 0, clear: true })).toBe("busy"); // not while getting in
    advance(m, 10, 3);
    expect(beginExit(m, { speed: EXIT_SPEED + 0.5, clear: true })).toBe("moving");
    expect(beginExit(m, { speed: -(EXIT_SPEED + 0.5), clear: true })).toBe("moving");
    expect(beginExit(m, { speed: 0, clear: false })).toBe("blocked");
    expect(m.phase).toBe("seated");
  });

  it("cycles cameras, skipping the cockpit for a car without a cabin", () => {
    expect(nextCameraMode("thirdPerson", true)).toBe("cockpit");
    expect(nextCameraMode("cockpit", true)).toBe("cinematic");
    expect(nextCameraMode("cinematic", true)).toBe("thirdPerson");
    expect(nextCameraMode("thirdPerson", false)).toBe("cinematic");
  });
});

describe("door", () => {
  it("goes closed → opening → open → closing → closed and eases both ways", () => {
    const door = createDoor();
    commandDoor(door, true);
    expect(door.phase).toBe("opening");
    stepDoor(door, 0.4, 0.8, 0.7);
    expect(doorEase(door)).toBeCloseTo(0.5, 5);
    stepDoor(door, 1, 0.8, 0.7);
    expect(door.phase).toBe("open");
    commandDoor(door, false);
    expect(door.phase).toBe("closing");
    stepDoor(door, 0.35, 0.8, 0.7);
    expect(doorEase(door)).toBeLessThan(1);
    stepDoor(door, 1, 0.8, 0.7);
    expect([door.phase, door.amount]).toEqual(["closed", 0]);
  });
});

describe("choreography", () => {
  it("gets in from the spot beside the door and ends seated at the measured seat", () => {
    const tl = enterTimeline(malibu);
    const pose = createDriverPose();
    const { seated, outside } = anchors(malibu);
    sampleTimeline(tl, 0, pose);
    expect(pose.root).toEqual([...outside]);
    expect(pose.sit).toBe(0);
    sampleTimeline(tl, tl.duration, pose);
    expect(pose.root).toEqual([...seated]);
    expect([pose.sit, pose.hands, pose.legLeft, pose.legRight, pose.yaw, pose.door]).toEqual([1, 1, 1, 1, 0, 0]);
    // Seated hips sit on the cushion the Blender probe found.
    expect(seated[1] + HIPS_ABOVE_ROOT).toBeCloseTo(malibu.hip[1], 5);
    // The head (0.838 m above the hips upright on the player character, reclined ~17°) stays under the measured
    // inner roof (1.425 m).
    expect(malibu.hip[1] + 0.838 * Math.cos(0.3)).toBeLessThan(1.4);
  });

  it("starts moving the door only with a hand on it, and has it open whenever the body passes through", () => {
    for (const tl of [enterTimeline(malibu), exitTimeline(malibu)]) {
      const pose = createDriverPose();
      let previous = 0;
      let wasMoving = false;
      for (let t = 0; t <= tl.duration; t += 1 / 60) {
        sampleTimeline(tl, t, pose);
        const moving = Math.abs(pose.door - previous) > 1e-4;
        const hand = Math.max(pose.outerLeft, pose.pushRight, pose.innerLeft);
        // A still door is set in motion by a hand; once let go it may swing on by itself.
        if (moving && !wasMoving) expect(hand, `t=${t.toFixed(2)}`).toBeGreaterThan(0.5);
        if (pose.sit > 0.05 && pose.sit < 0.95) expect(pose.door).toBeGreaterThan(0.99);
        previous = pose.door;
        wasMoving = moving;
      }
      sampleTimeline(tl, tl.duration, pose);
      expect(pose.door).toBe(0);
    }
    const pose = createDriverPose();
    const out = exitTimeline(malibu);
    sampleTimeline(out, out.duration, pose);
    expect(pose.sit).toBe(0);
    expect(pose.root).toEqual([...anchors(malibu).outside]);
  });

  it("never lets the door swing through the person standing beside it", () => {
    for (const spec of VEHICLES) {
      const length = Math.hypot(spec.door.outerHandle[0], spec.door.outerHandle[2] - 0.22);
      for (const tl of [enterTimeline(spec), exitTimeline(spec)]) {
        const pose = createDriverPose();
        for (let t = 0; t <= tl.duration; t += 1 / 60) {
          sampleTimeline(tl, t, pose);
          if (pose.sit > 0.02) continue; // inside the opening or seated: the door is open or the body is in the car
          const dx = pose.root[0] - spec.door.pivot[0];
          const dz = pose.root[2] - spec.door.pivot[2];
          const personAngle = Math.atan2(dx, -dz); // 0 along the closed door, growing as it opens
          const doorAngle = -spec.door.openAngle * pose.door;
          // The door's slab lies at doorAngle; a body (radius 0.22) closer to the hinge than the door is long and
          // within a few degrees of that slab would be cut by it.
          const across = Math.hypot(dx, dz) * Math.sin(Math.abs(personAngle - doorAngle));
          const along = Math.hypot(dx, dz) * Math.cos(personAngle - doorAngle);
          const inside = along > 0 && along < length + 0.05 && across < 0.22;
          expect(inside, `${spec.code} t=${t.toFixed(2)}`).toBe(false);
        }
      }
    }
  });

  it("moves smoothly: no jump between consecutive frames", () => {
    const tl = enterTimeline(malibu);
    const a = createDriverPose();
    const b = createDriverPose();
    for (let t = 0; t < tl.duration; t += 1 / 60) {
      sampleTimeline(tl, t, a);
      sampleTimeline(tl, t + 1 / 60, b);
      const step = Math.hypot(b.root[0] - a.root[0], b.root[1] - a.root[1], b.root[2] - a.root[2]);
      expect(step).toBeLessThan(0.06);
      expect(Math.abs(b.yaw - a.yaw)).toBeLessThan(0.1);
    }
  });
});
