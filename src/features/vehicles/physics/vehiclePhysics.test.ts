import { describe, expect, it } from "vitest";
import { boxCollider, type CollisionWorld } from "@/features/character/physics/collision";
import { VEHICLES } from "../config/vehicles";
import { createVehicleState, footprint, gripOf, groundSpeed, haltVehicle, MAX_REVERSE, ORDER, REVERSE_DELAY, steerLimit, stepVehicle, wheelX, wheelZ, worldFor, type VehicleInput } from "./vehiclePhysics";
import { getVehicle, interpolateView, snapshot } from "../runtime";
import { roadOf, rolling } from "../validation/trials";

const spec = VEHICLES.find((v) => v.code === "malibu")!;
const STEP = 1 / 60;
const open: CollisionWorld = { colliders: [], walkables: [], bounds: { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 } };

function drive(input: Partial<VehicleInput>, seconds: number, state = createVehicleState(0, 0, 0), world = open) {
  const full: VehicleInput = { throttle: 0, steer: 0, handbrake: false, ...input };
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepVehicle(state, full, spec, STEP, world);
  return state;
}

describe("vehicle physics", () => {
  it("builds up speed: nothing at once, and less and less the faster it is", () => {
    const s = createVehicleState(0, 0, 0);
    stepVehicle(s, { throttle: 1, steer: 0, handbrake: false }, spec, STEP, open);
    expect(s.speed).toBeGreaterThanOrEqual(0);
    expect(s.speed).toBeLessThan(0.05);
    const gained = [0, 1, 2, 3].map(() => {
      const before = s.speed;
      drive({ throttle: 1 }, 4, s);
      return s.speed - before;
    });
    expect(gained[0]!).toBeGreaterThan(gained[1]!);
    expect(gained[1]!).toBeGreaterThan(gained[2]!);
    expect(gained[2]!).toBeGreaterThan(gained[3]!);
    expect(s.z).toBeGreaterThan(100); // heading 0 drives along +Z
  });

  it("brakes progressively to a stop, then reverses only after S is held at a standstill", () => {
    const s = drive({ throttle: 1 }, 4);
    const moving = s.speed;
    // The foot leaves one pedal and presses the other: a fifth of a second later the car slows down, not at once.
    drive({ throttle: -1 }, 0.2, s);
    expect(s.speed).toBeLessThan(moving);
    expect(s.speed).toBeGreaterThan(moving - 2);
    drive({ throttle: -1 }, 5, s);
    expect(s.speed).toBeLessThan(-1);
    drive({ throttle: -1 }, 20, s);
    expect(s.speed).toBeGreaterThanOrEqual(-MAX_REVERSE);
    const fresh = createVehicleState(0, 0, 0);
    drive({ throttle: -1 }, REVERSE_DELAY * 0.8, fresh);
    expect(fresh.speed).toBe(0);
  });

  it("rolls out to a full stop without creeping or jitter", () => {
    const s = drive({ throttle: 1 }, 1.5);
    drive({}, 60, s);
    expect(s.speed).toBe(0);
    const { x, z, yaw } = s;
    drive({}, 2, s);
    expect([s.x, s.z, s.yaw]).toEqual([x, z, yaw]);
  });

  it("goes where its tyres take it, not simply where it points", () => {
    const s = rolling(spec, 18);
    drive({ steer: 1 }, 1.5, s);
    expect(Math.abs(s.chassis.slide)).toBeGreaterThan(0.1);
    // ... and straight on again the slide is gone.
    drive({ throttle: 0.4 }, 2, s);
    expect(Math.abs(s.chassis.slide)).toBeLessThan(0.02);
  });

  it("steers less at speed and returns the wheel to centre", () => {
    const { profile } = spec;
    expect(steerLimit(profile, 0, spec.wheelbase)).toBe(profile.steering.lock);
    expect(steerLimit(profile, 25, spec.wheelbase)).toBeLessThan(profile.steering.lock / 3);
    const s = drive({ throttle: 0.5, steer: 1 }, 1);
    expect(s.steer).toBeGreaterThan(0);
    expect(s.yaw).toBeGreaterThan(0); // left turn: toward the car's +X
    drive({ throttle: 0.5 }, 1, s);
    expect(s.steer).toBe(0);
  });

  it("builds a turn up through the car's inertia instead of snapping into it", () => {
    const s = rolling(spec, 14);
    s.steer = 0.08; // wheels already turned: only the body's response is measured
    stepVehicle(s, { throttle: 0, steer: 0.4, handbrake: false }, spec, STEP, open);
    const first = s.yawRate;
    expect(first).toBeGreaterThan(0);
    drive({ throttle: 0.2, steer: 0.4 }, 0.8, s);
    expect(s.yawRate).toBeGreaterThan(first * 4);
  });

  it("turns within a street at full lock", () => {
    const s = createVehicleState(0, 0, 0);
    let [most, least] = [0, 0];
    for (let i = 0; i < 60 * 40 && s.yaw < Math.PI * 2; i += 1) {
      stepVehicle(s, { throttle: s.speed < 2 ? 0.2 : 0, steer: 1, handbrake: false }, spec, STEP, open);
      [most, least] = [Math.max(most, s.x), Math.min(least, s.x)];
    }
    expect(most - least).toBeGreaterThan(8);
    expect(most - least).toBeLessThan(13);
  });

  it("stops at a wall instead of passing through it, and can back away", () => {
    const wall: CollisionWorld = { ...open, colliders: [boxCollider("wall", [0, 12], [10, 1], 5)] };
    const s = drive({ throttle: 1 }, 6, createVehicleState(0, 0, 0), wall);
    expect(s.z + spec.length / 2).toBeLessThanOrEqual(11.5 + 0.2);
    expect(Math.abs(s.speed)).toBeLessThan(1);
    drive({ throttle: -1 }, 3, s, wall);
    expect(s.z + spec.length / 2).toBeLessThan(11);
  });

  it("does not jump through a thin wall at 200 km/h, and feels the blow", () => {
    const wall: CollisionWorld = { ...open, colliders: [boxCollider("wall", [0, 40], [10, 0.3], 5)] };
    const s = drive({}, 1.2, rolling(spec, 55), wall);
    expect(s.z).toBeLessThan(40);
    expect(s.impact).toBeGreaterThan(0);
    expect(Math.abs(s.speed)).toBeLessThan(12);
  });

  it("scrapes along a wall and keeps most of its speed", () => {
    const wall: CollisionWorld = { ...open, colliders: [boxCollider("wall", [4, 100], [1, 200], 5)] };
    const s = rolling(spec, 15);
    s.yaw = 0.12;
    drive({}, 2, s, wall);
    expect(s.x).toBeLessThan(3.5);
    expect(groundSpeed(s)).toBeGreaterThan(8);
  });

  it("ignores its own footprint colliders but not another car's", () => {
    const own = { kind: "cylinder" as const, id: "vehicle-malibu-0", x: 0, z: 0, radius: 1, height: 1.5 };
    const other = { kind: "cylinder" as const, id: "vehicle-gentra-0", x: 0, z: 8, radius: 1, height: 1.5 };
    const world: CollisionWorld = { ...open, colliders: [own, other] };
    const view = worldFor(world, "vehicle-malibu-");
    expect(view.colliders.map((c) => c.id)).toEqual(["vehicle-gentra-0"]);
    expect(worldFor(world, "vehicle-malibu-")).toBe(view); // cached
    const s = drive({ throttle: 1 }, 4, createVehicleState(0, 0, 0), view);
    expect(s.z).toBeLessThan(8 - 1);
  });

  it("dips the nose under braking, squats under power and leans out of a turn, a few degrees at most", () => {
    const s = drive({ throttle: 1 }, 1);
    expect(s.pitch).toBeLessThan(0);
    drive({ throttle: 1 }, 3, s);
    drive({ throttle: -1 }, 0.6, s);
    expect(s.pitch).toBeGreaterThan(0.005);
    expect(s.pitch).toBeLessThan(0.06);
    // ... and the load moves with it.
    const [fl, , rl] = s.chassis.wheels;
    expect(fl.load).toBeGreaterThan(rl.load * 1.8);
    const t = rolling(spec, 15);
    drive({ throttle: 0.3, steer: 1 }, 1.5, t);
    expect(t.roll).toBeGreaterThan(0.03);
    expect(t.roll).toBeLessThan(0.12);
    expect(t.chassis.wheels[1].load).toBeGreaterThan(t.chassis.wheels[0].load * 1.5); // the outer wheels carry it
  });

  it("keeps the weight of the car on its four wheels", () => {
    const s = drive({ throttle: 0.5 }, 6);
    const sum = s.chassis.wheels.reduce((a, w) => a + w.load, 0);
    expect(sum / (spec.profile.mass * 9.81)).toBeGreaterThan(0.85);
    expect(sum / (spec.profile.mass * 9.81)).toBeLessThan(1.15);
  });

  it("turns the wheels as fast as the road goes by, and holds them still when they lock", () => {
    const s = drive({ throttle: 0.4 }, 5);
    for (const wheel of s.chassis.wheels) expect(wheel.omega * spec.wheelRadius).toBeCloseTo(s.speed, 0);
    const slid = rolling(spec, 15);
    for (let i = 0; i < 30; i += 1) stepVehicle(slid, { throttle: 0, steer: 0, handbrake: true }, spec, STEP, open);
    expect(slid.chassis.wheels[2].omega).toBe(0);
    expect(slid.chassis.wheels[0].omega).toBeGreaterThan(20);
  });

  it("stays where it is on a slope with the handbrake on, but slides down a slope of ice", () => {
    const hill: CollisionWorld = { ...open };
    const s = createVehicleState(0, 0, 0);
    s.incline = 0.14;
    const halt = { throttle: 0, steer: 0, handbrake: true };
    for (let i = 0; i < 120; i += 1) {
      s.incline = 0.14;
      stepVehicle(s, halt, spec, STEP, hill);
    }
    expect(s.z).toBeLessThan(0.02);
    const ice = roadOf("ice");
    for (let i = 0; i < 120; i += 1) {
      s.incline = 0.14;
      stepVehicle(s, halt, spec, STEP, hill, undefined, ice);
    }
    expect(s.z).toBeGreaterThan(0.3);
    expect(gripOf(s, spec.profile)).toBeCloseTo(0.1, 1);
  });

  it("ends in the same place at 30, 60 or 144 frames a second (fixed steps with an accumulator)", () => {
    const run = (fps: number) => {
      const s = createVehicleState(0, 0, 0);
      let acc = 0;
      let steps = 0;
      while (steps < 120) {
        acc += 1 / fps;
        while (acc >= STEP - 1e-9 && steps < 120) {
          stepVehicle(s, { throttle: 1, steer: 0.4, handbrake: false }, spec, STEP, open);
          acc -= STEP;
          steps += 1;
        }
      }
      return s;
    };
    const a = run(30);
    for (const fps of [60, 144]) {
      const b = run(fps);
      expect(b.x).toBeCloseTo(a.x, 9);
      expect(b.z).toBeCloseTo(a.z, 9);
    }
  });

  it("draws between fixed steps, so a fast car glides instead of stepping", () => {
    const car = getVehicle("malibu")!;
    car.state.x = 10;
    car.state.yaw = Math.PI - 0.01;
    snapshot(car.state, car.prev);
    car.state.x = 10.5;
    car.state.yaw = -Math.PI + 0.01; // across the ±π seam
    car.state.chassis.wheels[2].spin = 0.4;
    interpolateView(car, 0.5);
    expect(car.view.x).toBeCloseTo(10.25, 9);
    expect(Math.abs(Math.abs(car.view.yaw) - Math.PI)).toBeLessThan(1e-9);
    expect(car.view.spins).toEqual([0, 0, 0.2, 0]);
  });

  it("rides over a kerb on its springs: a jolt that settles, never past the bump stops", () => {
    const kerb = (_x: number, z: number) => (z > 8 ? 0.12 : 0);
    const s = rolling(spec, 6);
    let [jolt, step] = [0, 0];
    for (let t = 0; t < 4; t += STEP) {
      const before = s.y;
      stepVehicle(s, { throttle: 0.2, steer: 0, handbrake: false }, spec, STEP, open, kerb);
      step = Math.max(step, s.y - before);
      jolt = Math.max(jolt, Math.abs(s.heave));
    }
    expect(s.y).toBeCloseTo(0.12, 5);
    expect(step).toBeLessThan(0.1);
    expect(jolt).toBeGreaterThan(0.015);
    expect(jolt).toBeLessThanOrEqual(spec.profile.suspension.travel);
    haltVehicle(s);
    for (let t = 0; t < 3; t += STEP) stepVehicle(s, { throttle: 0, steer: 0, handbrake: false }, spec, STEP, open, kerb);
    expect(Math.abs(s.heave)).toBeLessThan(0.001);
  });

  it("stands with every wheel on its own ground, and leans when two of them are on the pavement", () => {
    const kerb = (x: number) => (x > 0.2 ? 0.12 : 0);
    const s = createVehicleState(0, 0, 0);
    for (let t = 0; t < 3; t += STEP) stepVehicle(s, { throttle: 0, steer: 0, handbrake: true }, spec, STEP, open, kerb);
    ORDER.forEach((_, i) => expect(s.y + s.chassis.wheels[i]!.lift).toBeCloseTo(kerb(wheelX(s, spec, i)), 4));
    expect(s.roll).toBeGreaterThan(0.04); // the left side stands higher
    expect(wheelZ(s, spec, 0)).toBeGreaterThan(wheelZ(s, spec, 2));
  });

  it("keeps its height on a steady slope and its wheels on the ground", () => {
    const hill = (_x: number, z: number) => z * 0.1;
    const s = createVehicleState(0, 0, 0);
    for (let t = 0; t < 6; t += STEP) stepVehicle(s, { throttle: 1, steer: 0, handbrake: false }, spec, STEP, open, hill);
    expect(s.y).toBeCloseTo(hill(0, s.z), 1);
    expect(Math.abs(s.heave)).toBeLessThan(0.05);
  });

  it("describes the footprint as circles inside the car's length", () => {
    const { radius, offsets } = footprint(spec);
    expect(radius * 2).toBeLessThanOrEqual(spec.width);
    expect(Math.max(...offsets) + radius).toBeCloseTo(spec.length / 2, 5);
  });
});
