import { DEFAULT_FOLLOW_CAMERA, dampFactor, type FollowCameraConfig } from "./followCamera";

/** Everything about the walking camera's zoom that may need tuning. The limits are in DEFAULT_FOLLOW_CAMERA. */
export const ZOOM = {
  /** Distance of a new player, metres. */
  start: 4,
  /** Close, standard and far view: C goes from one to the next. */
  views: [2, 4, 8],
  /** One notch of the wheel or one press of a key: the distance times or divided by this. */
  step: 1.12,
  /** A held key or button repeats after this pause and then at this interval, seconds. */
  repeatAfter: 0.25,
  repeatEvery: 0.08,
  /** How fast the camera goes to the chosen distance, 1/s. */
  ease: 9,
} as const;

export interface ZoomLimits {
  min: number;
  max: number;
}

/** What the player can choose here. Rooms allow less than the street. */
export function zoomLimits(config: FollowCameraConfig = DEFAULT_FOLLOW_CAMERA, reach = Infinity): ZoomLimits {
  return { min: config.minDistance, max: Math.max(config.minDistance, Math.min(config.maxDistance, reach)) };
}

/**
 * The distance after some steps (positive: away from the player). In a room the choice made on the street may lie beyond
 * the limit: zooming in starts from the limit, so the first step already shows, and zooming out leaves the choice alone.
 */
export function zoomed(distance: number, steps: number, limits: ZoomLimits): number {
  if (steps === 0 || (steps > 0 && distance >= limits.max)) return distance;
  const from = Math.min(limits.max, Math.max(limits.min, distance));
  return Math.min(limits.max, Math.max(limits.min, from * ZOOM.step ** steps));
}

/** The next of the three views that differs from the present one here; after the farthest the closest. */
export function nextView(distance: number, limits: ZoomLimits): number {
  const now = Math.min(limits.max, distance);
  return ZOOM.views.find((view) => Math.min(limits.max, view) > now + 0.05) ?? ZOOM.views[0];
}

/** Events of a mouse notch come one by one, those of a trackpad in a dense stream of small ones, milliseconds and pixels. */
const NOTCH_MS = 50;
const NOTCH_PIXELS = 4;
const LINE = 16;

/** Steps for one wheel event, so that a mouse and a trackpad zoom equally fast. */
export function wheelSteps(event: { deltaY: number; deltaMode: number }, sinceLast: number): number {
  const pixels = event.deltaMode === 0 ? event.deltaY : event.deltaY * LINE;
  return Math.sign(pixels) * Math.min(1, Math.abs(pixels) / NOTCH_PIXELS) * Math.min(1, Math.max(0, sinceLast) / NOTCH_MS);
}

/** Steps from keys or buttons in one frame: each press gives one at once, holding gives more. */
export class ZoomKeys {
  private wait = 0;

  steps(presses: number, held: number, dt: number): number {
    if (held === 0 || presses !== 0) {
      this.wait = ZOOM.repeatAfter;
      return presses;
    }
    this.wait -= dt;
    let steps = 0;
    while (this.wait <= 0) {
      this.wait += ZOOM.repeatEvery;
      steps += held;
    }
    return steps;
  }
}

/**
 * How closely the camera follows, 1/s. It lags behind a runner by speed / rate: unnoticed from 4 m, but from 1.2 m the
 * runner would leave the picture or run into the lens. So the lag shrinks with the distance.
 */
export function followRate(distance: number): number {
  return Math.max(10, 40 / distance);
}

/** After another camera (a car's, the tour's) had the view, it comes over at the usual pace first, seconds. */
export const SETTLE = 0.7;

export function settled(rate: number, sinceStart: number): number {
  return 10 + (rate - 10) * Math.min(1, sinceStart / SETTLE);
}

export function easeDistance(from: number, to: number, dt: number, reducedMotion: boolean): number {
  const next = from + (to - from) * dampFactor(reducedMotion ? 30 : ZOOM.ease, dt);
  return Math.abs(to - next) < 0.001 ? to : next;
}

/** The city's near plane cuts into walls beside a camera this close to the player; from there on it is nearer. */
export const CLOSE = { distance: 2.2, near: 0.25 } as const;
