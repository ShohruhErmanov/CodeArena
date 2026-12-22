import type { InteriorLayout, Point } from "../types";

/** Going through the entrance: walk up to the leaf, push it, walk through while it is open, let it fall shut. */
export type PassageStep = "approach" | "push" | "cross" | "done";
export type Direction = "in" | "out";

export interface Passage {
  direction: Direction;
  step: PassageStep;
  /** Seconds in this step, to give up when something is in the way. */
  time: number;
}

export interface PassageGoal {
  /** Where to walk now, building frame. */
  at: Point;
  yaw: number;
  /** Which entrance leaf is pushed (1: the east one) and to which side (sign of the swing). */
  leaf: 1 | -1;
  push: number;
  /** 0 to 1: how firmly the hand is on the leaf. */
  hand: number;
}

/** Walking lane beside the middle, so that one open leaf leaves enough room, and the distance from which one pushes. */
export const LANE = 0.62;
const REACH = 0.55;
const GIVE_UP = 6;
/** Opening of the leaf at which the body follows. */
export const GO = 0.62;

export const createPassage = (direction: Direction): Passage => ({ direction, step: "approach", time: 0 });

/** People walk on the right: going in (north) that is the east leaf, going out the west one. */
export function passageGoal(p: Passage, { entrance }: InteriorLayout, amount: number): PassageGoal {
  const inward = p.direction === "in";
  const leaf = inward ? 1 : -1;
  const x = LANE * leaf;
  const doorstep: Point = [x, entrance.z + (inward ? REACH : -REACH)];
  const end: Point = inward ? entrance.inside : [entrance.outside[0] * leaf, entrance.outside[1]];
  const opened = Math.abs(amount);
  return {
    at: p.step === "approach" || p.step === "push" ? doorstep : end,
    yaw: inward ? Math.PI : 0,
    leaf,
    push: p.step === "approach" ? 0 : 1,
    hand: p.step === "push" ? Math.min(1, p.time * 5) : p.step === "cross" ? Math.max(0, 1 - Math.max(0, opened - GO) * 4) : 0,
  };
}

export type PassageOutcome = "running" | "arrived" | "failed";

/** `distance`: to the goal. `facing`: how far the body still has to turn, radians. */
export function advancePassage(p: Passage, distance: number, facing: number, amount: number, dt: number): PassageOutcome {
  p.time += dt;
  const next = (step: PassageStep) => {
    p.step = step;
    p.time = 0;
  };
  if (p.step === "approach") {
    if (distance < 0.05 && facing < 0.12) next("push");
    else if (p.time > GIVE_UP) return "failed";
  } else if (p.step === "push") {
    if (Math.abs(amount) >= GO) next("cross");
  } else if (p.step === "cross" && distance < 0.08) {
    next("done");
    return "arrived";
  }
  return "running";
}
