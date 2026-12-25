export interface Bird {
  x: number;
  y: number;
  z: number;
  /** Flies towards (sin heading, cos heading) on the x/z plane. */
  heading: number;
  speed: number;
  /** The speed it settles at in level flight; changes with every new target. */
  cruise: number;
  /** Vertical speed, metres per second. */
  climb: number;
  /** Roll into the turn; positive while the heading grows. */
  bank: number;
  /** Position in the wing beat, 0 to 1. */
  flapPhase: number;
  /** Wing beats per second at full effort. */
  flapRate: number;
  /** 0 while gliding, 1 while beating the wings fully. */
  flapEffort: number;
  /** Whether it beats its wings in level flight, and for how many more seconds. */
  beating: boolean;
  phaseLeft: number;
  /** Seconds flown; drives the slow weaving of its course. */
  age: number;
  /** Out of sight, for the night or while it rains hard. */
  hidden?: boolean;
  target: { x: number; z: number; above: number };
}
