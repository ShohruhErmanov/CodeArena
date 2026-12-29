import type { Look } from "./look";
import type { Place } from "./place";
import type { Alert } from "./reactions";
import type { SeatedAct } from "./seated";

/**
 * walk: on the way, alone, or beside the leader of a group. stop: looks at something. talk: with somebody met on the way.
 * enter, leave: through a door. fade: goes out of sight at the edge of the city. away: not in the streets.
 */
export type Activity = "walk" | "stop" | "talk" | "enter" | "leave" | "fade" | "away";

export type Gesture = "Wave" | "Talk";

/** One pedestrian. Plain numbers, changed in place every step; heading in radians, 0 = +Z. */
export interface Person {
  id: number;
  look: Look;
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  /** Height of the feet, for who does not stand on the ground of the city. */
  y?: number;
  /** Sits at a desk instead of standing (staff inside buildings). */
  seated?: boolean | SeatedAct;
  /** Walking speed when nothing is in the way, m/s. */
  cruise: number;
  /** Speed really covered, smoothed. */
  pace: number;
  /** Position in the walk clip, 0 to 1; it only advances with the ground covered. */
  gait: number;
  /** 0 = standing pose, 1 = walking. */
  moving: number;
  /** Seconds in the standing clip. */
  idle: number;
  gesture: Gesture | null;
  gestureTime: number;
  gestureWeight: number;
  opacity: number;
  activity: Activity;
  /** Seconds left of a stop, a talk or a time away. */
  left: number;
  goal: Place | null;
  /** The door to come out of, while away or leaving. */
  exit: Place | null;
  /** Groups: followers walk beside their leader. */
  leader: Person | null;
  followers: Person[];
  /** Place beside the leader: -1 left, 1 right; and how many rows back. */
  side: number;
  partner: Person | null;
  /** Where to stand and what to look at while standing. */
  standX: number;
  standZ: number;
  faceX: number;
  faceZ: number;
  /** Seconds before this person would stop for a talk again. */
  reserved: number;
  /** Next point of the way, and how old it is. */
  aimX: number;
  aimZ: number;
  aimArrives: boolean;
  aimAge: number;
  /** Metres kept to the right of the middle of the way. */
  lane: number;
  /** Progress check: where the person was a while ago. */
  markX: number;
  markZ: number;
  markAge: number;
  stuck: number;
  /** Danger, bumps and what they do to the body. */
  alert: Alert;
}
