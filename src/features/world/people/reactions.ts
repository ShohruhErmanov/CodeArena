import type { Rig } from "./look";

/**
 * How a body answers when something touches it. `Stumble` is a jolt that the walk goes on under; `Fall` (backwards) and
 * `Tumble` (forwards, over the shoulder) take somebody off their feet for a moment, and they always get up again.
 */
export type Move = "Stumble" | "Fall" | "Tumble";

/** Lengths of these clips in the model file, seconds. */
export const MOVE_SECONDS: Record<Rig, Record<Move, number>> = {
  Man: { Stumble: 13 / 24, Fall: 25 / 24, Tumble: 4 / 3 },
  Woman: { Stumble: 17 / 24, Fall: 4 / 3, Tumble: 5 / 3 },
};

export interface Reaction {
  move: Move;
  time: number;
  /** 0 to 1: how much of the clip shows. */
  strength: number;
  /** Seconds on the ground before getting up. */
  lie: number;
  /** Direction to face, so that the body falls away from what hit it. */
  heading: number | null;
}

/** On the way out of a car's path. */
export interface Flight {
  run: boolean;
  dirX: number;
  dirZ: number;
  speed: number;
  /** Seconds this goes on after the danger was last seen. */
  left: number;
}

/** Everything about a person that has to do with being touched or in danger. */
export interface Alert {
  /** 0 to 1, for life: how quickly somebody notices and gets up. */
  nerve: number;
  /** Seconds to the next look around for cars. */
  look: number;
  /** Seconds since a danger was first seen; people need a moment to react. */
  aware: number;
  flight: Flight | null;
  /** Seconds of standing still and looking after the car once it is over. */
  calm: number;
  watchX: number;
  watchZ: number;
  reaction: Reaction | null;
  /** Speed given by a push, m/s; friction takes it away. */
  pushX: number;
  pushZ: number;
  /** Seconds in which another touch moves the body, but is no new event. */
  rest: number;
  /** The corner of a standing car somebody walks around. */
  detour: { car: string; corner: number } | null;
  /** Seconds in which this person may step off the kerb. */
  offKerb: number;
}

export const createAlert = (id: number): Alert => ({
  nerve: (id * 0.618034) % 1, look: ((id * 0.37) % 1) * 0.2, aware: 0, flight: null, calm: 0, watchX: 0, watchZ: 0,
  reaction: null, pushX: 0, pushZ: 0, rest: 0, detour: null, offKerb: 0,
});

/** Forgets all of it: somebody who leaves the street comes back calm. */
export function calmDown(a: Alert): void {
  a.aware = a.calm = a.pushX = a.pushZ = a.rest = a.offKerb = 0;
  a.flight = a.reaction = a.detour = null;
}

/** Off the feet: cannot walk, talk or run. */
export const isDown = (a: Alert): boolean => a.reaction !== null && a.reaction.move !== "Stumble";

/** Getting up is slower than falling. */
const RISE = 0.62;
const FALL = 1.15;
const lengthOf = (r: Reaction, rig: Rig): number => {
  const clip = MOVE_SECONDS[rig][r.move];
  return r.move === "Fall" ? clip / FALL + r.lie + clip / RISE : clip;
};

/** Where in its clip a reaction is (0 to 1), and how much of it shows. */
export function reactionPose(r: Reaction, rig: Rig): { at: number; share: number } {
  const total = lengthOf(r, rig);
  const clip = MOVE_SECONDS[rig][r.move];
  const ease = r.move === "Stumble" ? 0.09 : 0.14;
  const share = Math.min(1, r.time / ease, Math.max(0, total - r.time) / ease) * r.strength;
  if (r.move !== "Fall") return { at: Math.min(1, r.time / clip), share };
  const down = clip / FALL;
  const at = r.time < down ? r.time / down : r.time < down + r.lie ? 1 : 1 - (r.time - down - r.lie) / (clip / RISE);
  return { at: Math.min(1, Math.max(0, at)), share };
}

export function react(a: Alert, move: Move, strength: number, heading: number | null): void {
  a.reaction = { move, time: 0, strength, lie: 0.7 + (1 - a.nerve) * 0.9, heading };
  if (move !== "Stumble") a.flight = null;
}

/** Friction under somebody who was pushed, m/s². */
const FRICTION = 6.5;

/** Time passes: pushes die away, clips end, and somebody who has got up again catches their breath. */
export function stepAlert(a: Alert, rig: Rig, dt: number): void {
  a.rest = Math.max(0, a.rest - dt);
  a.offKerb = Math.max(0, a.offKerb - dt);
  if (!a.flight) a.calm = Math.max(0, a.calm - dt);
  const push = Math.hypot(a.pushX, a.pushZ);
  const kept = push > 0 ? Math.max(0, push - FRICTION * dt) / push : 0;
  a.pushX *= kept;
  a.pushZ *= kept;
  const r = a.reaction;
  if (!r) return;
  r.time += dt;
  if (r.time < lengthOf(r, rig)) return;
  if (r.move !== "Stumble") a.calm = Math.max(a.calm, 0.7);
  a.reaction = null;
}
