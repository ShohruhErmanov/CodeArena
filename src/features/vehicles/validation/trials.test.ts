import { describe, expect, it } from "vitest";
import { ownedCarSpec } from "../config/ownedCars";
import { VEHICLES } from "../config/vehicles";
import { createVehicleState } from "../physics/vehiclePhysics";
import { floating, floatSpeed, SURFACES, WINTER_TYRE } from "../physics/tyre";
import { accelerate, brakeFrom, corner, roadOf, rolling, step, type TrialOptions } from "./trials";

const OWNED = ["bmw-x5", "bmw-m2", "bmw-m3-e36", "mercedes-amg-gt", "mercedes-300-sl", "mercedes-g-class"] as const;
const cars = [...VEHICLES, ...OWNED.map((code) => ownedCarSpec(code, code))];
const car = (code: string) => cars.find((c) => c.code === code)!;
const NO_AIDS = { abs: false, tcs: false, esc: false };

describe("against published tests", () => {
  // The real figures come from different testers, tyres and roads: a third either way is what this model claims, no more.
  it.each(cars.filter((c) => c.profile.published.to100 ?? c.profile.published.to60mph).map((c) => [c.code, c] as const))("%s accelerates like the real one", (_code, spec) => {
    const { to100, to60mph } = spec.profile.published;
    const mine = accelerate(spec);
    const ratio = to100 ? mine.to100 / to100 : mine.to60mph / to60mph!;
    expect(ratio).toBeGreaterThan(0.8);
    expect(ratio).toBeLessThan(1.33);
  });

  it.each(cars.filter((c) => c.profile.published.top).map((c) => [c.code, c] as const))("%s reaches about its real top speed", (_code, spec) => {
    expect(accelerate(spec).top / spec.profile.published.top!).toBeGreaterThan(0.92);
    expect(accelerate(spec).top / spec.profile.published.top!).toBeLessThan(1.09);
  });

  it("brakes and corners like the cars whose tests were found", () => {
    for (const code of ["malibu", "tahoe"]) expect(brakeFrom(car(code), 112.65) / car(code).profile.published.brake70mph!, code).toBeCloseTo(1, 1);
    expect(brakeFrom(car("bmw-m2"), 96.56) / 34.4).toBeCloseTo(1, 1);
    for (const code of ["malibu", "tahoe", "bmw-m2"]) expect(Math.abs(corner(car(code), 60).grip - car(code).profile.published.skidpad!), code).toBeLessThan(0.06);
  });
});

describe("the same car on different roads", () => {
  const gentra = car("gentra");
  const stop = (surface: (typeof SURFACES)[number], options = {}) => brakeFrom(gentra, 60, { road: roadOf(surface), ...options });

  it("needs a longer way to stop the less grip there is", () => {
    const [dry, wet, gravel, snow, ice] = (["dry", "wet", "gravel", "snow", "ice"] as const).map((s) => stop(s));
    expect(dry!).toBeLessThan(wet!);
    expect(wet!).toBeLessThan(gravel!);
    expect(gravel!).toBeLessThan(snow!);
    expect(snow!).toBeLessThan(ice!);
    expect(snow! / dry!).toBeGreaterThan(2.2);
    expect(ice! / dry!).toBeGreaterThan(5);
  });

  it("corners with less, too, and pulls away more slowly", () => {
    const grip = (["dry", "wet", "snow", "ice"] as const).map((s) => corner(gentra, 50, { road: roadOf(s) }).grip);
    for (let i = 1; i < grip.length; i += 1) expect(grip[i]!).toBeLessThan(grip[i - 1]!);
    expect(accelerate(gentra, { road: roadOf("snow") }).to30).toBeGreaterThan(accelerate(gentra).to30 * 1.6);
  });

  it("stops sooner on snow with winter tyres", () => {
    expect(brakeFrom(gentra, 50, { road: roadOf("snow", 0, WINTER_TYRE) })).toBeLessThan(brakeFrom(gentra, 50, { road: roadOf("snow") }) * 0.92);
  });

  it("stops sooner and stays steerable with anti-lock brakes on a wet road", () => {
    expect(stop("wet")).toBeLessThan(stop("wet", { aids: NO_AIDS }) * 0.92);
    const turned = (aids = { abs: true, tcs: true, esc: true }) => {
      const s = rolling(gentra, 18);
      for (let i = 0; i < 90; i += 1) step(s, gentra, { throttle: -1, steer: 1 }, { aids });
      return Math.abs(s.x);
    };
    expect(turned()).toBeGreaterThan(turned(NO_AIDS) * 1.5);
  });

  it("floats on deep water only when it is fast", () => {
    expect(floating(20, 32, 0.3)).toBe(0); // the tread drains a thin film
    expect(floating(14, 32, 3)).toBe(0);
    expect(floating(32, 32, 3)).toBeGreaterThan(0.5);
    expect(floatSpeed(35, 2.5)).toBeGreaterThan(floatSpeed(28, 2.5)); // more pressure, later
    expect(floatSpeed(32, 1)).toBeGreaterThan(floatSpeed(32, 5));
    expect(brakeFrom(gentra, 120, { road: roadOf("wet", 3) })).toBeGreaterThan(brakeFrom(gentra, 120, { road: roadOf("wet", 0.3) }) * 1.15);
  });
});

describe("losing grip", () => {
  const m3 = car("bmw-m3-e36");
  const m2 = car("bmw-m2");
  const powerInBend = (spec: typeof m3, aids: typeof NO_AIDS) => {
    const s = rolling(spec, 40 / 3.6);
    let most = 0;
    for (let i = 0; i < 150; i += 1) {
      step(s, spec, { throttle: i > 60 ? 1 : 0, steer: 1 }, { aids });
      most = Math.max(most, Math.abs(Math.atan2(s.chassis.slide, Math.abs(s.speed))));
    }
    return most * (180 / Math.PI);
  };

  it("pushes wide at the front in an ordinary car that is steered too hard", () => {
    const { front, rear, drift } = corner(car("gentra"), 60);
    expect(front).toBeGreaterThan(1);
    expect(front).toBeGreaterThan(rear);
    expect(drift).toBeLessThan(6);
  });

  it("lets the rear out under power with rear-wheel drive, and stability control keeps it in", () => {
    expect(powerInBend(m2, NO_AIDS)).toBeGreaterThan(20);
    expect(powerInBend(m2, { abs: true, tcs: true, esc: true })).toBeLessThan(10);
    expect(powerInBend(m3, NO_AIDS)).toBeGreaterThan(20);
  });

  it.each(cars.map((c) => [c.code, c] as const))("keeps the %s in hand with its aids: full throttle in a bend, a lifted foot, a change of lane, dry, wet and on snow", (_code, spec) => {
    const most = (kmh: number, seconds: number, road: TrialOptions["road"], pedals: (t: number) => Parameters<typeof step>[2]) => {
      const s = rolling(spec, kmh / 3.6);
      let angle = 0;
      for (let t = 0; t < seconds; t += 1 / 60) {
        step(s, spec, pedals(t), { road });
        if (Math.abs(s.speed) > 2) angle = Math.max(angle, Math.abs(Math.atan2(s.chassis.slide, Math.abs(s.speed))) * (180 / Math.PI));
      }
      return angle;
    };
    for (const surface of ["dry", "wet", "snow"] as const) {
      const road = roadOf(surface);
      expect(most(30, 4, road, (t) => ({ throttle: 1, steer: t > 0.3 ? 1 : 0 })), `${surface}: throttle`).toBeLessThan(16);
      expect(most(80, 3, road, (t) => ({ throttle: t > 0.8 ? -0.6 : 0.3, steer: 1 })), `${surface}: lift`).toBeLessThan(18);
      expect(most(90, 4, road, (t) => ({ throttle: 0.4, steer: t < 0.5 ? 0 : t < 1 ? 1 : t < 1.6 ? -1 : 0 })), `${surface}: lane`).toBeLessThan(12);
    }
  });

  it("never slides without a cause: straight on nothing happens, however long", () => {
    for (const surface of SURFACES) {
      const s = createVehicleState(0, 0, 0);
      for (let i = 0; i < 60 * 12; i += 1) step(s, m2, { throttle: 1 }, { road: roadOf(surface), aids: NO_AIDS });
      expect(Math.abs(s.x), surface).toBeLessThan(0.01);
      expect(Math.abs(s.yaw), surface).toBeLessThan(0.01);
    }
  });

  it("comes out of a handbrake slide when the brake is let go", () => {
    const s = rolling(car("gentra"), 14);
    let most = 0;
    for (let i = 0; i < 60 * 6; i += 1) {
      step(s, car("gentra"), { steer: i < 30 ? 1 : 0, handbrake: i > 12 && i < 36 });
      most = Math.max(most, Math.abs(s.chassis.slide));
    }
    expect(most).toBeGreaterThan(1.5);
    expect(Math.abs(s.chassis.slide)).toBeLessThan(0.05);
  });

  it("spins its driven wheels on ice only without traction control", () => {
    const spin = (aids: typeof NO_AIDS) => {
      const s = createVehicleState(0, 0, 0);
      let most = 0;
      for (let i = 0; i < 240; i += 1) {
        step(s, car("gentra"), { throttle: 1 }, { road: roadOf("ice"), aids });
        most = Math.max(most, s.chassis.wheels[0].sliding);
      }
      return most;
    };
    expect(spin(NO_AIDS)).toBeGreaterThan(8);
    expect(spin({ abs: true, tcs: true, esc: true })).toBeLessThan(2.5);
  });
});
