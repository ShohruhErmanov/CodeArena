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
  doorCommandsBetween,
  doorEase,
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
    expect(doorEase(door)).toBeGreaterThan(door.amount); // a push that slows down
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
    expect([pose.sit, pose.hands, pose.legLeft, pose.legRight, pose.yaw]).toEqual([1, 1, 1, 1, 0]);
    // Seated hips sit on the cushion the Blender probe found.
    expect(seated[1] + 0.925).toBeCloseTo(malibu.hip[1], 5);
  });

  it("opens the door before stepping in and closes it after; exits the other way round", () => {
    const tl = enterTimeline(malibu);
    expect(doorCommandsBetween(tl, 0, 0.5)).toEqual([true]);
    expect(doorCommandsBetween(tl, 0.5, 2.9)).toEqual([]);
    expect(doorCommandsBetween(tl, 2.9, tl.duration)).toEqual([false]);
    const out = exitTimeline(malibu);
    expect(doorCommandsBetween(out, 0, 0.1)).toEqual([true]);
    const pose = createDriverPose();
    sampleTimeline(out, out.duration, pose);
    expect(pose.sit).toBe(0);
    expect(pose.root).toEqual([...anchors(malibu).outside]);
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
