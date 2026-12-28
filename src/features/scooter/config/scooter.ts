import model from "./scooterModel.json";

export type Point = readonly [number, number, number];

/** Measured on the model by scripts/assets/build-scooter.mjs, in its own frame: front +Z, left +X, wheels on y = 0. */
export const MODEL = {
  assetId: "tier-scooter-9479a6",
  pivots: model.pivots as unknown as Record<"Body" | "Steer" | "Wheel_Front" | "Wheel_Rear" | "Stand", Point>,
  steerAxis: model.steerAxis as unknown as Point,
  wheelRadius: model.wheelRadius,
  deck: model.deck,
  /** Middle of the left grip; the right one is its mirror image. */
  grip: model.grip as unknown as Point,
} as const;

export const FRONT = MODEL.pivots.Wheel_Front[2];
export const REAR = MODEL.pivots.Wheel_Rear[2];
export const WHEELBASE = FRONT - REAR;

/**
 * How it rides. 25 km/h is where hire scooters are limited (Germany's eKFV allows 20, France 25); the other numbers are
 * estimated from what such a scooter feels like: no maker states them for this one.
 */
export const RIDE = {
  topSpeed: 25 / 3.6,
  /** Pushed back with a foot, m/s. */
  backSpeed: 0.7,
  acceleration: 1.7,
  braking: 3.6,
  /** Rolling with the throttle released. */
  coasting: 0.45,
  /** Sideways acceleration a rider takes a bend with, m/s²: a lean of about 17°. */
  cornering: 3,
  maxSteer: 0.62,
  /** Turning speed of the handlebar, rad/s. */
  steerRate: 2.6,
  /** Circle around each wheel that meets walls, and the kerb it climbs, metres. */
  radius: 0.24,
  kerb: 0.25,
} as const;

/** The stand's legs, folded under the deck, turn down by this much. */
export const STAND_ANGLE = -1.45;
/** Where one gets on and off: on the left, in the scooter's frame. */
export const BESIDE: Point = [0.46, 0, -0.1];
/** From this near the player may get on, metres from its middle. */
export const REACH = 1.75;
