import { DEFAULT_CONTROLLER_CONFIG } from "../../character/controllers/characterController";
import type { AvatarClip } from "../types/avatar";

export interface ClipSettings {
  loop: boolean;
  /** Cross-fade duration when entering this clip, seconds. */
  fadeIn: number;
}

export const CLIP_SETTINGS: Record<AvatarClip, ClipSettings> = {
  Idle: { loop: true, fadeIn: 0.25 },
  Walk: { loop: true, fadeIn: 0.2 },
  Run: { loop: true, fadeIn: 0.18 },
  Jump: { loop: false, fadeIn: 0.1 },
  Land: { loop: false, fadeIn: 0.06 },
};

/**
 * Speeds (m/s) the Walk/Run clips were authored for (scripts/blender/person_avatar.py plants the feet at exactly these
 * speeds); playback rate scales from these, so the feet stay put at any speed in range.
 */
export const CLIP_REFERENCE_SPEED = { Walk: 1.3, Run: 3.5 } as const;

/** Authored length of the Jump clip, seconds. */
export const JUMP_CLIP_DURATION = 0.667;
/** Time a jump on level ground spends in the air, seconds. */
export const JUMP_AIR_TIME = (2 * DEFAULT_CONTROLLER_CONFIG.jumpSpeed) / DEFAULT_CONTROLLER_CONFIG.gravity;

export interface LocomotionSample {
  grounded: boolean;
  /** Horizontal speed, m/s. */
  speed: number;
  /** Vertical speed, m/s. Positive only after a jump, never when walking off an edge. */
  verticalSpeed: number;
  /** Seconds since leaving the ground (0 when grounded). */
  airTime: number;
  /** Seconds left in the landing window (0 when not landing). */
  landTimer: number;
}

export interface AnimationMachine {
  state: AvatarClip;
  /** Seconds spent in the current state. */
  elapsed: number;
}

export const LOCOMOTION_THRESHOLDS = {
  walkEnter: 0.3,
  walkExit: 0.15,
  runEnter: 2.6,
  runExit: 2.2,
  /** Ignore micro-falls (steps, plaza edge) shorter than this before showing the air pose. */
  airDelay: 0.12,
  /** A moving landing may cut the Land clip short after this long. */
  movingLandMin: 0.1,
  /** Minimum time in a locomotion state before switching again (anti-flicker). */
  minHold: 0.12,
} as const;

/**
 * Pure transition function: next clip for the current movement sample.
 * Hysteresis on every speed threshold plus a minimum hold time keep the clip
 * from flickering when speed hovers around a boundary.
 */
export function nextAnimationState(machine: AnimationMachine, sample: LocomotionSample): AvatarClip {
  const t = LOCOMOTION_THRESHOLDS;
  const { state, elapsed } = machine;

  if (!sample.grounded) {
    if (state === "Jump") return "Jump";
    // A jump shows at once; only falls wait out the delay.
    return sample.verticalSpeed > 0 || sample.airTime >= t.airDelay ? "Jump" : state;
  }

  if (sample.landTimer > 0) {
    const moving = sample.speed > t.walkEnter;
    if (state !== "Land") return state === "Jump" ? "Land" : state;
    if (!moving || elapsed < t.movingLandMin) return "Land";
  }

  let target: AvatarClip;
  if (state === "Run") target = sample.speed >= t.runExit ? "Run" : sample.speed >= t.walkExit ? "Walk" : "Idle";
  else if (state === "Walk") target = sample.speed >= t.runEnter ? "Run" : sample.speed >= t.walkExit ? "Walk" : "Idle";
  else target = sample.speed >= t.runEnter ? "Run" : sample.speed >= t.walkEnter ? "Walk" : "Idle";

  const fromLocomotion = state === "Idle" || state === "Walk" || state === "Run";
  if (fromLocomotion && target !== state && elapsed < t.minHold) return state;
  return target;
}

/** Advances the machine in place; returns true when the clip changed. */
export function stepAnimationMachine(machine: AnimationMachine, sample: LocomotionSample, dt: number): boolean {
  const next = nextAnimationState(machine, sample);
  if (next !== machine.state) {
    machine.state = next;
    machine.elapsed = 0;
    return true;
  }
  machine.elapsed += dt;
  return false;
}

/**
 * Playback rate for a clip at a given speed (feet roughly match ground speed).
 * Jump is stretched over the whole flight, so the legs reach for the ground at touchdown.
 */
export function clipTimeScale(clip: AvatarClip, speed: number): number {
  if (clip === "Walk") return clamp(speed / CLIP_REFERENCE_SPEED.Walk, 0.7, 1.35);
  if (clip === "Run") return clamp(speed / CLIP_REFERENCE_SPEED.Run, 0.8, 1.25);
  if (clip === "Jump") return JUMP_CLIP_DURATION / JUMP_AIR_TIME;
  return 1;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
