import { describe, expect, it } from "vitest";
import { SIGNAL_TIMING } from "../config/signalTiming";
import { lensesOf, mayPass, SignalController, type VehicleLight } from "./controller";

const moving = (light: VehicleLight) => light !== "RED" && light !== "RED_AND_YELLOW";
const fresh = () => new SignalController(SIGNAL_TIMING);

describe("signal controller", () => {
  it("goes through the standard's order with the configured times", () => {
    const c = fresh();
    const seen: [VehicleLight, number][] = [];
    for (let t = 0; t < 57; t += 0.05) {
      const light = c.light(0);
      if (seen.at(-1)?.[0] !== light) seen.push([light, 0]);
      seen.at(-1)![1] += 0.05;
      c.step(0.05);
    }
    expect(seen.map((s) => s[0])).toEqual(["GREEN", "GREEN_FLASHING", "YELLOW", "RED", "RED_AND_YELLOW", "GREEN"]);
    const [green, flashing, yellow, red, both] = seen.map((s) => s[1]) as [number, number, number, number, number];
    expect(green).toBeCloseTo(17, 0);
    expect(flashing).toBeCloseTo(3, 0);
    expect(yellow).toBeCloseTo(3, 0);
    expect(red).toBeCloseTo(1.5 + 1 + 20 + 3 + 1.5, 0);
    expect(both).toBeCloseTo(1, 0);
  });

  it("never lets two groups go together, and keeps everybody at red between them", () => {
    const c = fresh();
    let last = 0;
    let sinceMoving = 0;
    for (let i = 0; i < 20_000; i += 1) {
      const groups = [0, 1].filter((g) => moving(c.light(g)));
      expect(groups.length).toBeLessThan(2);
      if (groups.length === 1) {
        if (groups[0] !== last) expect(sinceMoving).toBeGreaterThanOrEqual(SIGNAL_TIMING.allRed + SIGNAL_TIMING.redYellow - 0.1);
        last = groups[0]!;
        sinceMoving = 0;
      } else sinceMoving += 0.05;
      c.step(0.05);
    }
  });

  it("waits longer at all-red while somebody is inside, but not for ever", () => {
    const c = fresh();
    while (c.stage !== "ALL_RED_CLEARANCE") c.step(0.05, true);
    let waited = 0;
    while (c.stage === "ALL_RED_CLEARANCE") {
      c.step(0.05, true);
      waited += 0.05;
    }
    expect(waited).toBeCloseTo(SIGNAL_TIMING.allRed + SIGNAL_TIMING.clearance, 0);
  });

  it("counts down exactly to the change", () => {
    for (const group of [0, 1]) {
      const c = fresh();
      for (let i = 0; i < 1400; i += 1) {
        const [before, left] = [c.light(group), c.secondsLeft(group)!];
        const go = (l: VehicleLight) => l === "GREEN" || l === "GREEN_FLASHING";
        c.step(0.05);
        if (go(before) !== go(c.light(group))) expect(left).toBeLessThan(0.11);
        else expect(c.secondsLeft(group)!).toBeCloseTo(left - 0.05, 1);
      }
    }
  });

  it("gives people green only while the traffic across them is red, with time to finish", () => {
    const c = fresh();
    const clearance = 9;
    let walked = 0;
    for (let i = 0; i < 4000; i += 1) {
      if (c.mayWalk(0, clearance)) {
        walked += 1;
        expect(c.light(0)).toBe("RED");
        expect(c.secondsLeft(0)!).toBeGreaterThan(clearance);
      }
      if (c.pedestrian(0, clearance) !== "RED") expect(c.light(0)).toBe("RED");
      c.step(0.05);
    }
    expect(walked).toBeGreaterThan(500);
  });

  it("burns the lenses of its state", () => {
    expect(lensesOf("RED", 0)).toEqual({ red: true, yellow: false, green: false });
    expect(lensesOf("RED_AND_YELLOW", 0)).toEqual({ red: true, yellow: true, green: false });
    expect(lensesOf("GREEN_FLASHING", 0.2).green).toBe(true);
    expect(lensesOf("GREEN_FLASHING", 0.7).green).toBe(false);
    expect(lensesOf("YELLOW", 0)).toEqual({ red: false, yellow: true, green: false });
  });

  it("can be switched off and to red for everybody, and starts again from red", () => {
    const c = fresh();
    c.setMode("all-red");
    c.step(60);
    expect([c.light(0), c.light(1), c.pedestrian(0, 5)]).toEqual(["RED", "RED", "RED"]);
    c.setMode("flashing-yellow");
    expect([c.light(0), c.light(1), c.pedestrian(0, 5)]).toEqual(["YELLOW_FLASHING", "YELLOW_FLASHING", "OFF"]);
    c.setMode("normal");
    expect([c.light(0), c.light(1)]).toEqual(["RED", "RED"]);
  });

  it("lets a vehicle pass at yellow only when it cannot stop", () => {
    expect(mayPass("YELLOW", true)).toBe(false);
    expect(mayPass("YELLOW", false)).toBe(true);
    expect(mayPass("RED", false)).toBe(false);
    expect(mayPass("RED_AND_YELLOW", true)).toBe(false);
    expect(mayPass("GREEN_FLASHING", true)).toBe(true);
  });
});
