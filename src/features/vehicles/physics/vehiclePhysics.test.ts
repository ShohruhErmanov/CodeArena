import { describe, expect, it } from "vitest";
import { boxCollider, type CollisionWorld } from "@/features/character/physics/collision";
import { VEHICLES } from "../config/vehicles";
import { createVehicleState, footprint, REVERSE_DELAY, steerLimit, stepVehicle, worldFor, type VehicleInput } from "./vehiclePhysics";
import { getVehicle, interpolateView, snapshot } from "../runtime";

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
  it("accelerates smoothly toward, and never past, top speed", () => {
    const s = createVehicleState(0, 0, 0);
    stepVehicle(s, { throttle: 1, steer: 0, handbrake: false }, spec, STEP, open);
    expect(s.speed).toBeGreaterThan(0);
    expect(s.speed).toBeLessThan(0.2); // no instant speed
    drive({ throttle: 1 }, 40, s);
    // Engine pull fades and drag grows: the speed settles (here about 80 km/h) below the cap.
    const settled = s.speed;
    drive({ throttle: 1 }, 10, s);
    expect(s.speed - settled).toBeLessThan(0.2);
    expect(s.speed).toBeLessThanOrEqual(spec.tuning.maxSpeed);
    expect(s.speed).toBeGreaterThan(18);
    expect(s.z).toBeGreaterThan(100); // heading 0 drives along +Z
  });

  it("brakes progressively to a stop, then reverses only after S is held at a standstill", () => {
    const s = drive({ throttle: 1 }, 4);
    const moving = s.speed;
    stepVehicle(s, { throttle: -1, steer: 0, handbrake: false }, spec, STEP, open);
    expect(s.speed).toBeLessThan(moving);
    expect(s.speed).toBeGreaterThan(moving - 0.3);
    drive({ throttle: -1 }, 3, s);
    // Stopped first; reverse engaged after the delay and stays under the reverse limit.
    expect(s.speed).toBeLessThan(0);
    expect(s.speed).toBeGreaterThanOrEqual(-spec.tuning.maxReverse);
    const fresh = createVehicleState(0, 0, 0);
    drive({ throttle: -1 }, REVERSE_DELAY * 0.8, fresh);
    expect(fresh.speed).toBe(0);
  });

  it("coasts to a full stop without creeping or jitter", () => {
    const s = drive({ throttle: 1 }, 1.5);
    drive({}, 30, s);
    expect(s.speed).toBe(0);
    const x = s.x;
    const z = s.z;
    drive({}, 2, s);
    expect([s.x, s.z]).toEqual([x, z]);
  });

  it("steers less at speed (tyre grip) and returns the wheel to centre", () => {
    expect(steerLimit(spec.tuning, 0, spec.wheelbase)).toBe(spec.tuning.maxSteer);
    const fast = steerLimit(spec.tuning, 25, spec.wheelbase);
    expect(fast).toBeLessThan(spec.tuning.maxSteer / 3);
    // Lateral acceleration at the limit stays within grip.
    expect((25 * 25 * Math.tan(fast)) / spec.wheelbase).toBeLessThanOrEqual(spec.tuning.grip + 1e-6);
    const s = drive({ throttle: 0.5, steer: 1 }, 1);
    expect(s.steer).toBeGreaterThan(0);
    expect(s.yaw).toBeGreaterThan(0); // left turn: toward the car's +X
    drive({ throttle: 0.5 }, 1, s);
    expect(s.steer).toBe(0);
  });

  it("builds a turn up through the car's yaw inertia instead of snapping into it", () => {
    const s = drive({ throttle: 1 }, 3);
    const v = s.speed;
    const input = { throttle: 0, steer: 0.1 / steerLimit(spec.tuning, v, spec.wheelbase), handbrake: false };
    s.steer = 0.1; // wheels already turned: only the body's response is measured
    const wanted = ((v / spec.wheelbase) * Math.tan(0.1)) / (1 + spec.tuning.understeer * v * v);
    stepVehicle(s, input, spec, STEP, open);
    expect(s.yawRate).toBeGreaterThan(0);
    expect(s.yawRate).toBeLessThan(wanted * 0.2);
    for (let i = 0; i < 36; i += 1) {
      s.speed = v;
      stepVehicle(s, input, spec, STEP, open);
    }
    expect(s.yawRate).toBeGreaterThan(wanted * 0.85);
    expect(s.yawRate).toBeLessThanOrEqual(wanted * 1.001);
  });

  it("understeers at speed: the same wheel angle turns the car less", () => {
    const yawRateAt = (speed: number) => {
      const s = createVehicleState(0, 0, 0);
      s.speed = speed;
      s.steer = 0.05;
      for (let i = 0; i < 120; i += 1) {
        s.speed = speed;
        s.steer = 0.05;
        stepVehicle(s, { throttle: 0, steer: 0.05 / steerLimit(spec.tuning, speed, spec.wheelbase), handbrake: false }, spec, STEP, open);
      }
      return s.yawRate / ((speed / spec.wheelbase) * Math.tan(0.05));
    };
    expect(yawRateAt(4)).toBeGreaterThan(0.95);
    expect(yawRateAt(20)).toBeLessThan(0.65);
  });

  it("has a sensible turning circle at full lock", () => {
    const radius = spec.wheelbase / Math.tan(spec.tuning.maxSteer);
    expect(radius).toBeGreaterThan(4);
    expect(radius).toBeLessThan(6.5);
  });

  it("stops at a wall instead of passing through it, and can back away", () => {
    const wall: CollisionWorld = { ...open, colliders: [boxCollider("wall", [0, 12], [10, 1], 5)] };
    const s = drive({ throttle: 1 }, 6, createVehicleState(0, 0, 0), wall);
    const nose = s.z + spec.length / 2;
    expect(nose).toBeLessThanOrEqual(11.5 + 0.2);
    expect(Math.abs(s.speed)).toBeLessThan(1);
    expect(s.sinceImpact).toBeLessThan(6);
    drive({ throttle: -1 }, 2, s, wall);
    expect(s.z + spec.length / 2).toBeLessThan(11);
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

  it("dips the nose under braking and leans out of a turn, a few degrees at most", () => {
    const s = drive({ throttle: 1 }, 5);
    drive({ throttle: -1 }, 0.3, s);
    expect(s.pitch).toBeGreaterThan(0);
    const t = drive({ throttle: 1 }, 3);
    drive({ throttle: 0.3, steer: 1 }, 1.5, t);
    expect(Math.abs(t.roll)).toBeGreaterThan(0.005);
    expect(Math.abs(t.roll)).toBeLessThan(0.09);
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
    interpolateView(car, 0.5);
    expect(car.view.x).toBeCloseTo(10.25, 9);
    expect(Math.abs(Math.abs(car.view.yaw) - Math.PI)).toBeLessThan(1e-9);
  });

  it("rides over a kerb on its springs: a jolt that settles, never past the bump stops", () => {
    const kerb = (_x: number, z: number) => (z > 8 ? 0.12 : 0);
    const s = createVehicleState(0, 0, 0);
    s.speed = 6;
    let jolt = 0;
    let step = 0;
    for (let t = 0; t < 4; t += STEP) {
      const before = s.y;
      stepVehicle(s, { throttle: 0.2, steer: 0, handbrake: false }, spec, STEP, open, kerb);
      step = Math.max(step, s.y - before);
      jolt = Math.max(jolt, Math.abs(s.heave));
    }
    expect(s.y).toBeCloseTo(0.12, 5);
    expect(step).toBeLessThan(0.1);
    expect(jolt).toBeGreaterThan(0.02);
    expect(jolt).toBeLessThanOrEqual(spec.tuning.suspension.travel);
    s.speed = 0;
    for (let t = 0; t < 3; t += STEP) stepVehicle(s, { throttle: 0, steer: 0, handbrake: false }, spec, STEP, open, kerb);
    expect(Math.abs(s.heave)).toBeLessThan(0.001);
  });

  it("keeps its height on a steady slope and its wheels on the ground", () => {
    const hill = (_x: number, z: number) => z * 0.1;
    const s = createVehicleState(0, 0, 0);
    for (let t = 0; t < 6; t += STEP) stepVehicle(s, { throttle: 1, steer: 0, handbrake: false }, spec, STEP, open, hill);
    expect(s.y).toBeCloseTo(hill(0, s.z), 3);
    expect(Math.abs(s.heave)).toBeLessThan(0.05);
  });

  it("describes the footprint as circles inside the car's length", () => {
    const { radius, offsets } = footprint(spec);
    expect(radius * 2).toBeLessThanOrEqual(spec.width);
    expect(Math.max(...offsets) + radius).toBeCloseTo(spec.length / 2, 5);
  });
});
