import type { AvatarClip } from "../types/avatar";

/**
 * The gait clips of the player's character and the numbers they were made with (scripts/blender/lib/ca_gait.py, sources
 * in docs/3d/HUMAN_GAIT.md; tests/assets/gait.test.ts compares them with the GLB). Phase 0 of every clip is the left
 * heel strike, so clips are mixed at the same phase.
 */
export type GaitClip = "Stroll" | "Walk" | "Jog" | "Run";

export interface Gait {
  /** Speed at which the feet stand still on the ground, m/s. */
  speed: number;
  /** Metres covered by one stride (two steps). */
  stride: number;
  /** Share of the stride a foot is on the ground. */
  stance: number;
}

export const GAITS: Readonly<Record<GaitClip, Gait>> = {
  Stroll: { speed: 0.9, stride: 1.2, stance: 0.65 },
  Walk: { speed: 1.6, stride: 1.6, stance: 0.608 },
  Jog: { speed: 2.7, stride: 1.98, stance: 0.38 },
  Run: { speed: 4.2, stride: 2.8, stance: 0.316 },
};

export const GAIT_CLIPS = Object.keys(GAITS) as GaitClip[];

/** The two clips each moving state of the animation machine is mixed from, slow one first. */
export const GAIT_PAIRS = { Walk: ["Stroll", "Walk"], Run: ["Jog", "Run"] } as const;

export const isMoving = (state: AvatarClip | GaitClip): state is keyof typeof GAIT_PAIRS => state === "Walk" || state === "Run";

export interface GaitMix {
  slow: number;
  fast: number;
  /** Standing pose mixed in below the slowest walk: it shortens the steps, as people do, instead of slowing them down. */
  still: number;
}

/** How much of each clip a state shows at a speed. The three shares add up to one. */
export function gaitMix(state: keyof typeof GAIT_PAIRS, speed: number): GaitMix {
  const [slow, fast] = GAIT_PAIRS[state].map((clip) => GAITS[clip].speed) as [number, number];
  if (state === "Walk" && speed < slow) {
    const step = Math.sqrt(Math.max(0, speed) / slow);
    return { slow: step, fast: 0, still: 1 - step };
  }
  const share = Math.min(1, Math.max(0, (speed - slow) / (fast - slow)));
  return { slow: 1 - share, fast: share, still: 0 };
}

/** Faster than this many times a clip's own rhythm the legs do not go; the foot lock takes up the rest. */
const RHYTHM_LIMIT = 1.4;

/**
 * Strides per second at a speed for the mix on screen: exactly the speed over the mixed stride length, so the planted
 * foot moves back as fast as the body moves forward.
 */
export function strideRate(speed: number, weights: Readonly<Record<GaitClip, number>>, standing: number): number {
  let length = 0;
  let rhythm = 0;
  let moving = 0;
  for (const clip of GAIT_CLIPS) {
    const weight = weights[clip];
    moving += weight;
    length += weight * GAITS[clip].stride;
    rhythm += (weight * GAITS[clip].speed) / GAITS[clip].stride;
  }
  if (moving === 0 || speed <= 0) return 0;
  return Math.min(speed / (length / (moving + standing)), (RHYTHM_LIMIT * rhythm) / moving);
}

/** Whether a foot carries the body: flat on the ground until its heel has risen and only the toes push. */
export function footIsDown(phase: number, stance: number): boolean {
  return phase >= 0.05 && phase <= stance - 0.05;
}
