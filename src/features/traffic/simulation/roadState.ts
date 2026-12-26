import { brakingLimit, pullLimit, tractionLimit } from "@/features/vehicles/physics/limits";
import type { DriverStyle } from "./driver";
import { HARDEST_BRAKING } from "./driver";
import type { VehicleShape } from "./vehicle";

/** What the weather has made of the roads, as far as drivers know it: peak friction (1 = dry asphalt) and how far they see, metres. */
export interface RoadState {
  grip: number;
  sight: number;
}
export const DRY_ROAD: Readonly<RoadState> = Object.freeze({ grip: 1, sight: Infinity });

/**
 * How drivers answer to a slippery road. With accelerations in proportion to the grip and speeds in proportion to its
 * root, every braking distance, following distance and bend uses the same share of the grip as on a dry road; the time
 * between two cars grows by the same root. A model, not a measurement; docs/vehicles/SEASONAL_DRIVING_PHYSICS.md compares
 * its speeds with those the FHWA reports for wet and snowy streets.
 */
export const paceOn = (grip: number): number => Math.max(0.33, Math.sqrt(Math.min(1, grip)));

export function styleOn(nature: DriverStyle, grip: number): DriverStyle {
  const ease = Math.min(1, grip);
  return { ...nature, accel: nature.accel * ease, brake: nature.brake * ease, headway: nature.headway / paceOn(ease) };
}

/** Speed from which a driver can stop gently in half of what can be seen, with a second to notice. */
export function sightSpeed(sight: number, brake: number): number {
  return sight === Infinity ? Infinity : brake * (Math.sqrt(1 + sight / brake) - 1);
}

const G = 9.81;
/** The hardest a vehicle can brake, m/s². Shapes without a profile have the reference tyre. */
export const hardestOn = (shape: VehicleShape, grip: number): number => Math.min(HARDEST_BRAKING, 0.95 * (shape.profile ? brakingLimit(shape.profile, grip) : grip * G));

/** The most a vehicle can gain at a speed, by its engine and its driven wheels, m/s². Drivers in town leave a third of the engine unused. */
export function strongestOn(shape: VehicleShape, grip: number, speed: number): number {
  const { profile, wheelbase } = shape;
  return profile ? Math.max(0.2, Math.min(0.9 * tractionLimit(profile, wheelbase, grip), 0.67 * pullLimit(profile, speed))) : Infinity;
}
