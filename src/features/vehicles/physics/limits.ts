import type { VehicleProfile } from "../config/profiles";
import { efficiency, upshiftRpm } from "./powertrain";

/**
 * What a car can do at most, worked out from its profile without simulating it. The traffic drives by these limits, so
 * that it has the same tyres, brakes and engines as the cars of the player. `grip` is the peak friction of the reference
 * tyre on the road (tyre.ts); steady state, level road.
 */
const G = 9.81;
const AIR = 1.2;

/** Braking on all four tyres, or as hard as the brakes are, m/s². */
export const brakingLimit = (p: VehicleProfile, grip: number): number => Math.min(p.brakes.demand, grip * p.tyre.grip * G);

/** Sideways acceleration before the tyres slide, m/s². */
export const corneringLimit = (p: VehicleProfile, grip: number): number => grip * p.tyre.grip * (p.tyre.side ?? 1) * G;

/** Pulling away: grip of the driven axle, with the weight that moves to the back, m/s². */
export function tractionLimit(p: VehicleProfile, wheelbase: number, grip: number): number {
  const mu = grip * p.tyre.grip;
  const lever = (mu * p.cgHeight) / wheelbase;
  if (p.drive === "awd") return mu * G;
  return p.drive === "fwd" ? (mu * G * p.frontShare) / (1 + lever) : (mu * G * (1 - p.frontShare)) / Math.max(0.3, 1 - lever);
}

/** What the engine has left at a speed in the best gear, after drag and rolling, m/s². */
export function pullLimit(p: VehicleProfile, speed: number): number {
  const v = Math.max(3, speed);
  return (p.engine.power * efficiency(p)) / (p.mass * v) - (0.5 * AIR * p.dragArea * v * v) / p.mass - 0.012 * G;
}

/** Engine speed at a steady `speed` for a driver who asks for `demand` (0…1) of the engine: the gear schedule of powertrain.ts. */
export function engineSpeedAt(p: VehicleProfile, radius: number, speed: number, demand: number): number {
  const wheel = ((speed / radius) * 60) / (2 * Math.PI);
  const { ratios, final, kind } = p.gearbox;
  const up = upshiftRpm(p.engine, demand);
  if (kind === "cvt") return Math.max(p.engine.idle, Math.min(wheel * ratios[0]! * final, Math.max(1350 + (p.engine.powerRpm - 1350) * demand, wheel * ratios[1]! * final)));
  for (const ratio of ratios) if (wheel * ratio * final <= up) return Math.max(p.engine.idle, wheel * ratio * final);
  return wheel * ratios.at(-1)! * final;
}
