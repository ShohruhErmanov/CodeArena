import type { CubicBezierCurve3} from "three";
import { MathUtils, Vector3 } from "three";
import type { Computer } from "./computers";

/** The glass reaches this far past the window's edges (a share of its size), so its own edge never shows. */
export const MARGIN = 0.01;
/** Eyes above the glass when just over the chair, metres: from there the last stretch goes down and in. */
const SIT_HEIGHT = 0.42;

export interface Viewport {
  /** The browser window, and the canvas in it, pixels. */
  window: { width: number; height: number };
  canvas: { left: number; top: number; width: number; height: number };
  /** Vertical, degrees. */
  fov: number;
}

/**
 * Where the camera must be for the glass to cover the whole window, square to it. A window of another shape cuts off the
 * right or the bottom of the picture: text begins at the top left. The canvas is only a part of the window (the menu is
 * above it), so the camera stands off the middle of the window by as much as the canvas does.
 */
export function screenPose({ center, normal, right, up, width, height }: Computer, view: Viewport): { position: Vector3; aim: Vector3 } {
  const metre = Math.max(view.window.width / width, view.window.height / height) * (1 + 2 * MARGIN); // pixels per metre of glass
  const distance = view.canvas.height / metre / (2 * Math.tan(MathUtils.degToRad(view.fov) / 2));
  const dx = (view.canvas.left + view.canvas.width / 2 + MARGIN * view.window.width) / metre - width / 2;
  const dy = height / 2 - (view.canvas.top + view.canvas.height / 2 + MARGIN * view.window.height) / metre;
  const aim = new Vector3(...center).addScaledVector(new Vector3(...right), dx).addScaledVector(new Vector3(...up), dy);
  return { aim, position: aim.clone().addScaledVector(new Vector3(...normal), distance) };
}

/**
 * The way to the screen: from the follow camera past the player's own head (so a wall the player is not behind is never
 * in the way), over the chair, and down to the glass.
 */
export function setPath(curve: CubicBezierCurve3, start: Vector3, head: Vector3, computer: Computer, end: Vector3): void {
  const { seat, center } = computer;
  curve.v0.copy(start);
  curve.v1.copy(head);
  curve.v2.set(seat[0], center[1] + SIT_HEIGHT, seat[1]);
  curve.v3.copy(end);
}

/** Seconds from the follow camera to the screen: longer from afar and for a large turn, never sluggish. */
export function flightTime(distance: number, turn: number): number {
  return MathUtils.clamp(1.25 + 0.09 * distance + (0.35 * Math.abs(turn)) / Math.PI, 1.3, 1.85);
}

export interface Glide {
  from: number;
  speed: number;
  to: number;
  duration: number;
}

/**
 * A quintic from a value and speed to rest: no jerk at either end, and one that is turned round half way slows down
 * and comes back instead of stopping dead.
 */
export function glide({ from, speed, to, duration }: Glide, time: number): { value: number; speed: number } {
  const s = Math.min(1, time / duration);
  const [h, v] = [to - from, speed * duration];
  const [a, b, c] = [10 * h - 6 * v, -15 * h + 8 * v, 6 * h - 3 * v];
  return {
    value: from + s * (v + s * s * (a + s * (b + s * c))),
    speed: (v + s * s * (3 * a + s * (4 * b + s * 5 * c))) / duration,
  };
}

/** The eyes find the screen before the body gets there. */
export const gaze = (progress: number): number => 1 - (1 - progress) ** 2;

/** `angle` plus whole turns, as close as possible to `near`. */
export function unwrap(angle: number, near: number): number {
  return angle + Math.PI * 2 * Math.round((near - angle) / (Math.PI * 2));
}
