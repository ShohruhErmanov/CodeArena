import { describe, expect, it } from "vitest";
import { createContact, SUMMER_TYRE, SURFACES, type RoadContact } from "@/features/vehicles/physics/tyre";
import { ownedCarSpec } from "@/features/vehicles/config/ownedCars";
import { VEHICLES } from "@/features/vehicles/config/vehicles";
import type { StepSpec } from "@/features/vehicles/physics/vehiclePhysics";
import { brakeFrom } from "@/features/vehicles/validation/trials";
import { CALM, climateOf, stepClimate, type Climate } from "./climateState";
import { groundAt, readGround, streetGrip, wordOf } from "./roadSurface";
import { SCENARIOS, scenarioReport, type Scenario } from "./weather/scenarios";

const share = (c: RoadContact, name: (typeof SURFACES)[number]) => c.shares[SURFACES.indexOf(name)]!;
const settled = (scenario: Scenario): Climate => climateOf(scenarioReport(scenario, 0));
/** Contacts along the avenue that runs through the old city. */
const street = (now: Climate): RoadContact[] => {
  const found: RoadContact[] = [];
  for (let z = -140; z <= 140; z += 1.7)
    for (let x = -140; x <= 140; x += 23) {
      if (!groundAt(x, z).road) continue;
      const c = createContact();
      readGround(x, z, now, SUMMER_TYRE, c);
      found.push(c);
    }
  return found;
};
const mean = (list: RoadContact[], of: (c: RoadContact) => number) => list.reduce((a, c) => a + of(c), 0) / list.length;

describe("road under the tyres", () => {
  it("shares always add up, in every weather and on every ground", () => {
    for (const scenario of SCENARIOS)
      for (const [x, z] of [[0, 60], [3, 70], [250, 40], [60, 60], [-300, 210]] as const) {
        const c = createContact();
        readGround(x, z, settled(scenario), SUMMER_TYRE, c);
        expect(c.shares.reduce((a, b) => a + b, 0), `${scenario} ${x} ${z}`).toBeCloseTo(1, 6);
        expect(Math.min(...c.shares)).toBeGreaterThanOrEqual(0);
      }
  });

  it("is dry on a clear day, wet in rain, and holds less the worse the weather", () => {
    const grip = Object.fromEntries(SCENARIOS.map((s) => [s, mean(street(settled(s)), (c) => c.grip)])) as Record<Scenario, number>;
    expect(grip.clear).toBe(1);
    expect(grip.cloudy).toBe(1);
    expect(grip.lightRain).toBeLessThan(0.9);
    expect(grip.heavyRain).toBeLessThanOrEqual(grip.lightRain);
    expect(grip.snow).toBeLessThan(grip.heavyRain);
    expect(grip.heavySnow).toBeLessThan(grip.snow);
    expect(grip.ice).toBeLessThan(0.45);
    expect(mean(street(settled("heavyRain")), (c) => c.water)).toBeGreaterThan(mean(street(settled("lightRain")), (c) => c.water) * 3);
  });

  it("is not the same everywhere: puddles lie in the hollows", () => {
    const water = street(settled("heavyRain")).map((c) => c.water);
    expect(Math.max(...water)).toBeGreaterThan(Math.min(...water) * 1.8);
  });

  it("finds words for the dashboard", () => {
    expect(wordOf(street(settled("clear")))).toBe("dry");
    expect(wordOf(street(settled("lightRain")))).toBe("wet");
    expect(wordOf(street(settled("ice")))).toBe("ice");
    expect(wordOf(street(settled("heavySnow")))).toBe("snow");
  });

  it("turns lawns to mud in the rain", () => {
    let lawn: [number, number] | null = null;
    for (let x = 160; x < 400 && !lawn; x += 7) for (let z = 160; z < 400 && !lawn; z += 7) if (groundAt(x, z).ground === "grass") lawn = [x, z];
    const c = createContact();
    readGround(...lawn!, settled("heavyRain"), SUMMER_TYRE, c);
    expect(share(c, "mud")).toBeGreaterThan(0.3);
    readGround(...lawn!, CALM, SUMMER_TYRE, c);
    expect(share(c, "grass")).toBe(1);
  });

  it("freezes a wet road when the temperature falls, although nobody reports ice", () => {
    const now = { ...settled("heavyRain") };
    const frost: Climate = { ...settled("clear"), temperature: -5 };
    expect(now.ice).toBe(0);
    for (let t = 0; t < 90; t += 0.1) stepClimate(now, frost, 0.1);
    expect(now.ice).toBeGreaterThan(0.2);
    for (let t = 0; t < 900; t += 0.1) stepClimate(now, frost, 0.1);
    expect(now.ice).toBe(0); // dry cold does not make a road slippery
  });

  it("lets water run off sooner than the road dries", () => {
    const now = { ...settled("heavyRain") };
    const dry = settled("clear");
    for (let t = 0; t < 100; t += 0.1) stepClimate(now, dry, 0.1);
    expect(now.water).toBe(0);
    expect(now.wetness).toBeGreaterThan(0.4);
  });

  it("gives drivers one figure for the streets that agrees with what lies under their tyres", () => {
    for (const s of SCENARIOS) expect(Math.abs(streetGrip(settled(s), "summer") - mean(street(settled(s)), (c) => c.grip)), s).toBeLessThan(0.17);
    expect(streetGrip(CALM, "summer")).toBe(1);
    expect(streetGrip(settled("snow"), "winter")).toBeGreaterThan(streetGrip(settled("snow"), "summer"));
  });

  it("makes the same car need a longer way on the same street, season by season", () => {
    const stop = (spec: StepSpec, s: Scenario) => {
      const now = settled(s);
      return brakeFrom(spec, 50, { road: (x, z, out) => readGround(x, z + 20, now, SUMMER_TYRE, out) });
    };
    for (const spec of [VEHICLES[0]!, ownedCarSpec("bmw-m2", "m2")]) {
      const [summer, rain, snow, ice] = (["clear", "heavyRain", "heavySnow", "ice"] as const).map((s) => stop(spec, s));
      expect(rain!).toBeGreaterThan(summer!);
      expect(snow!).toBeGreaterThan(rain!);
      expect(ice!).toBeGreaterThan(summer! * 1.8);
    }
  });
});
