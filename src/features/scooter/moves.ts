import { BESIDE, MODEL, type Point } from "./config/scooter";

/**
 * Getting on and off, as keyframes in the scooter's frame (left +X, front +Z). Heights of feet are of the sole above the
 * ground beside the wheels. One foot always stands while the other one moves.
 */
export interface MoveFrame {
  /** The body: where the avatar's feet plane is. */
  root: [number, number, number];
  footLeft: [number, number, number];
  footRight: [number, number, number];
  /** 0…1: the hands on the grips. */
  handLeft: number;
  handRight: number;
  /** 0…1: how far the pose is ours and not the clip's. */
  legs: number;
  /** 0 folded … 1 standing on it. */
  stand: number;
  /** Looking down at the feet, 0…1. */
  gaze: number;
}

interface Step {
  from: number;
  to: number;
  at: Point;
  lift: number;
}
type Track = ReadonlyArray<readonly [time: number, value: number]>;

export interface Move {
  duration: number;
  root: ReadonlyArray<readonly [time: number, at: Point]>;
  start: { left: Point; right: Point };
  left: readonly Step[];
  right: readonly Step[];
  hands: { left: Track; right: Track };
  legs: Track;
  stand: Track;
  gaze: Track;
}

/** The left foot on the ground while the scooter stands, and the body with it: shifted to that side, the other knee bent. */
export const FOOT_DOWN: Point = [0.25, 0, -0.06];
export const BODY_DOWN: Point = [0.11, 0.02, -0.1];
/** Both feet on the deck: the right one in front. The body is a little low, so that the knees are not locked. */
export const DECK_RIGHT: Point = [-0.025, MODEL.deck, 0.1];
export const DECK_LEFT: Point = [0.035, MODEL.deck, -0.15];
export const BODY_UP: Point = [0, MODEL.deck - 0.045, -0.1];

const HALF_STANCE = 0.09;
const STANDING = { left: [BESIDE[0] + HALF_STANCE, 0, BESIDE[2]] as Point, right: [BESIDE[0] - HALF_STANCE, 0, BESIDE[2]] as Point };
/** The foot pushes the stand from behind. */
const AT_STAND: Point = [0.13, 0.05, 0.12];

export const MOUNT: Move = {
  duration: 2.05,
  root: [[0.1, BESIDE], [0.6, [0.4, -0.015, -0.1]], [1.0, [0.38, -0.015, -0.1]], [1.5, [0.22, 0.02, -0.1]], [1.95, BODY_DOWN]],
  start: STANDING,
  right: [
    { from: 0.5, to: 0.75, at: AT_STAND, lift: 0.05 },
    { from: 0.95, to: 1.4, at: DECK_RIGHT, lift: 0.1 },
  ],
  left: [{ from: 1.5, to: 1.85, at: FOOT_DOWN, lift: 0.06 }],
  hands: { left: [[0.1, 0], [0.5, 1]], right: [[0.2, 0], [0.7, 1]] },
  legs: [[0, 0], [0.2, 1]],
  stand: [[0.7, 1], [0.95, 0]],
  gaze: [[0.2, 0], [0.5, 1], [1.4, 1], [1.8, 0]],
};

export const DISMOUNT: Move = {
  duration: 2,
  root: [[0, BODY_DOWN], [0.5, [0.24, 0.02, -0.1]], [0.95, [0.38, -0.01, -0.1]], [1.4, [0.4, -0.015, -0.1]], [1.85, BESIDE]],
  start: { left: FOOT_DOWN, right: DECK_RIGHT },
  right: [
    { from: 0.05, to: 0.5, at: [0.2, 0, -0.26], lift: 0.1 },
    { from: 0.95, to: 1.2, at: AT_STAND, lift: 0.05 },
    { from: 1.45, to: 1.75, at: STANDING.right, lift: 0.05 },
  ],
  left: [{ from: 0.52, to: 0.88, at: STANDING.left, lift: 0.06 }],
  hands: { left: [[1.45, 1], [1.85, 0]], right: [[1.3, 1], [1.7, 0]] },
  legs: [[1.8, 1], [2, 0]],
  stand: [[1.15, 0], [1.42, 1]],
  gaze: [[0, 0], [0.3, 1], [1.4, 1], [1.8, 0]],
};

export const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Eased between the two keys around `time`; the ends hold. */
function between<T>(track: ReadonlyArray<readonly [number, T]>, time: number, blend: (a: T, b: T, t: number) => T): T {
  const next = track.findIndex(([at]) => at > time);
  if (next === 0) return track[0]![1];
  if (next === -1) return track[track.length - 1]![1];
  const [[t0, a], [t1, b]] = [track[next - 1]!, track[next]!];
  return blend(a, b, ease((time - t0) / (t1 - t0)));
}

export function mixPoint(a: Point, b: Point, t: number, lift = 0): [number, number, number] {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t) + Math.sin(Math.PI * t) * lift, mix(a[2], b[2], t)];
}

function footAt(start: Point, steps: readonly Step[], time: number): [number, number, number] {
  let at = start;
  for (const step of steps) {
    if (time <= step.from) break;
    if (time < step.to) return mixPoint(at, step.at, ease((time - step.from) / (step.to - step.from)), step.lift);
    at = step.at;
  }
  return [at[0], at[1], at[2]];
}

export function sampleMove(move: Move, time: number): MoveFrame {
  return {
    root: [...between(move.root, time, (a, b, t) => mixPoint(a, b, t))] as [number, number, number],
    footLeft: footAt(move.start.left, move.left, time),
    footRight: footAt(move.start.right, move.right, time),
    handLeft: between(move.hands.left, time, mix),
    handRight: between(move.hands.right, time, mix),
    legs: between(move.legs, time, mix),
    stand: between(move.stand, time, mix),
    gaze: between(move.gaze, time, mix),
  };
}
