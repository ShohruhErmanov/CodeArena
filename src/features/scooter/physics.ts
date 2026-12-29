import { RIDE, WHEELBASE } from "./config/scooter";

export interface RideState {
  /** Middle between the wheels, on the ground. */
  x: number;
  z: number;
  /** Heading, radians, 0 = +Z, positive to the left. */
  yaw: number;
  /** Forwards, m/s. */
  speed: number;
  /** Turn of the handlebar, radians, positive to the left. */
  steer: number;
  /** Lean into the bend, radians, positive to the left. */
  lean: number;
  /** Of this step, m/s². */
  accel: number;
}

export interface RideInput {
  /** -1…1: forward, or brake (and at a stand, back). */
  throttle: number;
  /** -1…1, positive to the left. */
  steer: number;
}

const approach = (from: number, to: number, step: number) => (from < to ? Math.min(to, from + step) : Math.max(to, from - step));

/** The handlebar turns as far as the rider would dare at this speed. */
export function steerLimit(speed: number): number {
  return Math.min(RIDE.maxSteer, Math.atan((WHEELBASE * RIDE.cornering) / Math.max(speed * speed, 0.01)));
}

function drive(speed: number, throttle: number, dt: number): number {
  if (throttle > 0) {
    if (speed < 0) return Math.min(0, speed + RIDE.braking * dt);
    // The motor pulls evenly and lets go shortly before its top speed.
    const pull = RIDE.acceleration * throttle * Math.min(1, (RIDE.topSpeed - speed) / 1.5);
    return Math.min(RIDE.topSpeed, speed + pull * dt);
  }
  if (throttle < 0) {
    if (speed > 0) return Math.max(0, speed + RIDE.braking * throttle * dt);
    return approach(speed, RIDE.backSpeed * throttle, 1.5 * dt);
  }
  return approach(speed, 0, (speed < 0 ? 2 : RIDE.coasting) * dt);
}

/** One step on open ground: two wheels that roll where they point, and a body that leans against the bend. */
export function stepRide(state: RideState, input: RideInput, dt: number): void {
  const before = state.speed;
  state.speed = drive(before, input.throttle, dt);
  state.accel = (state.speed - before) / dt;

  const limit = steerLimit(state.speed);
  state.steer = Math.max(-limit, Math.min(limit, approach(state.steer, input.steer * limit, RIDE.steerRate * dt)));

  const turn = (state.speed * Math.tan(state.steer)) / WHEELBASE;
  state.yaw += turn * dt;
  state.x += Math.sin(state.yaw) * state.speed * dt;
  state.z += Math.cos(state.yaw) * state.speed * dt;
  const balance = Math.atan((state.speed * turn) / 9.81);
  state.lean += (balance - state.lean) * (1 - Math.exp(-7 * dt));
}
