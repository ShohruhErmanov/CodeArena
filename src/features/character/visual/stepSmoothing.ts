/**
 * Eases the drawn height over kerbs and the plaza edge. The simulation snaps to the new
 * ground in one step; the drawn character keeps its old height as an offset that fades out.
 */
export interface StepSmoother {
  /** Metres added to the drawn height. */
  offset: number;
}

const DECAY = 16; // 1/s: a 0.3 m step is 95% done after about 0.19 s

/** Call when a grounded step moved the character from one surface height to another. */
export function absorbStep(smoother: StepSmoother, fromY: number, toY: number): void {
  smoother.offset += fromY - toY;
}

export function decayStep(smoother: StepSmoother, dt: number): number {
  smoother.offset *= Math.exp(-DECAY * dt);
  if (Math.abs(smoother.offset) < 0.0005) smoother.offset = 0;
  return smoother.offset;
}
