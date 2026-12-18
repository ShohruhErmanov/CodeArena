import type { QualityTier } from "./quality";

/** One step of automatic quality. `scale` multiplies the resolution. */
export interface QualityStep {
  tier: QualityTier;
  scale: number;
}

/** From best to cheapest. Only the step to Low replaces the canvas, because it switches shadows off. */
const LADDER: readonly QualityStep[] = [
  { tier: "high", scale: 1 },
  { tier: "medium", scale: 1 },
  { tier: "medium", scale: 0.75 },
  { tier: "low", scale: 1 },
  { tier: "low", scale: 0.75 },
];

/** Slower than 45 frames per second counts as slow. */
export const SLOW_FRAME = 1 / 45;
/** A step has helped if frames take at least this much less time than before it. */
const HELPED = 0.9;

export interface AutoQuality {
  /** Steps below what the device hints suggested. */
  drop: number;
  /** Frame time before the last step, while that step is still on trial. */
  before: number | null;
  /** No more changes until the visitor picks Auto again or reloads. */
  settled: boolean;
}

export const AUTO_START: AutoQuality = { drop: 0, before: null, settled: false };

const startIndex = (tier: QualityTier) => LADDER.findIndex((step) => step.tier === tier);

export function autoStep(suggested: QualityTier, drop: number): QualityStep {
  return LADDER[Math.min(startIndex(suggested) + drop, LADDER.length - 1)]!;
}

/**
 * Decides after each measured stretch of frames. A step that does not help is taken back: then the
 * limit is somewhere else (a 30 Hz screen, a power saver, the processor) and a plainer city would gain nothing.
 */
export function judgeFrames(auto: AutoQuality, suggested: QualityTier, frameTime: number): AutoQuality {
  if (auto.settled) return auto;
  if (auto.before !== null && frameTime > auto.before * HELPED) return { drop: auto.drop - 1, before: null, settled: true };
  if (frameTime <= SLOW_FRAME) return auto.before === null ? auto : { ...auto, before: null };
  if (startIndex(suggested) + auto.drop >= LADDER.length - 1) return { ...auto, before: null, settled: true };
  return { drop: auto.drop + 1, before: frameTime, settled: false };
}

const WINDOW = 120;
/** Longer gaps are a hidden tab or a stall, not the pace of the scene. */
const GAP = 0.25;

/** Collects frame times and gives back the 75th percentile of every full stretch: single hitches do not count. */
export class FrameSampler {
  private readonly times = new Float32Array(WINDOW);
  private count = 0;
  private wait: number;

  /** `settle`: seconds to ignore first, while files arrive and shaders compile. */
  constructor(private readonly settle: number) {
    this.wait = settle;
  }

  add(delta: number): number | null {
    if (delta > GAP) return null;
    if (this.wait > 0) {
      this.wait -= delta;
      return null;
    }
    this.times[this.count] = delta;
    this.count += 1;
    if (this.count < WINDOW) return null;
    this.count = 0;
    return this.times.slice().sort()[Math.floor(WINDOW * 0.75)]!;
  }

  restart(): void {
    this.count = 0;
    this.wait = this.settle;
  }
}
