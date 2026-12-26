/**
 * Small body lean from speed changes and turns. Drawn only: it never feeds back into movement.
 * It compares speed and heading with a lagging copy, which also filters the fixed-step updates.
 */
export interface BodyLean {
  speed: number;
  yaw: number;
  /** Rotation about the model's X axis, radians. Positive tips forward. */
  pitch: number;
  /** Rotation about the model's Z axis, radians. Negative tips to the character's left. */
  roll: number;
  /** Turn of the head into the bend ahead of the body, radians. Positive looks to the character's left. */
  look: number;
}

export interface LeanSample {
  speed: number;
  yaw: number;
  grounded: boolean;
}

export const LEAN_LIMITS = { pitch: 0.07, roll: 0.11, look: 0.45 } as const;

const FOLLOW = 9; // 1/s, how fast the lagging copy catches up
const SETTLE = 12; // 1/s, how fast the lean itself moves
const PITCH_PER_SPEED = 0.03; // rad per m/s of speed difference
const ROLL_PER_TURN = 0.06; // rad per (rad of heading difference × m/s)
const LOOK_PER_TURN = 0.55; // rad per rad of heading difference

export function createBodyLean(sample: Pick<LeanSample, "speed" | "yaw">): BodyLean {
  return { speed: sample.speed, yaw: sample.yaw, pitch: 0, roll: 0, look: 0 };
}

export function stepBodyLean(lean: BodyLean, sample: LeanSample, dt: number): void {
  const turn = Math.atan2(Math.sin(sample.yaw - lean.yaw), Math.cos(sample.yaw - lean.yaw));
  const pitch = sample.grounded ? clamp((sample.speed - lean.speed) * PITCH_PER_SPEED, LEAN_LIMITS.pitch) : 0;
  const roll = sample.grounded ? clamp(-turn * sample.speed * ROLL_PER_TURN, LEAN_LIMITS.roll) : 0;

  const look = clamp(turn * LOOK_PER_TURN, LEAN_LIMITS.look);

  const follow = 1 - Math.exp(-FOLLOW * dt);
  lean.speed += (sample.speed - lean.speed) * follow;
  lean.yaw += turn * follow;
  const settle = 1 - Math.exp(-SETTLE * dt);
  lean.pitch += (pitch - lean.pitch) * settle;
  lean.roll += (roll - lean.roll) * settle;
  lean.look += (look - lean.look) * settle;
}

function clamp(value: number, limit: number): number {
  return Math.min(limit, Math.max(-limit, value));
}
