import type { VehicleInput } from "@/features/vehicles/physics/vehiclePhysics";
import type { Arm, RoadNetwork } from "../network/network";
import { forward, right } from "../network/path";
import type { SignalSystem } from "../signals/signals";
import type { VehicleLight } from "../signals/controller";

/** Metres in front of the line at which the player's car comes to rest. */
const GAP = 0.7;
/** The lights begin to brake for the player when this much is needed, m/s²; the pedals can always brake earlier. */
const FIRM = 3.6;
/** A yellow light is passed when stopping would need more than this. */
const COULD_STOP = 5;
const LOOK = 90;

/** What the car can do about it: braking of a full pedal, and the most its tyres hold on this road, m/s². */
export interface Brakes {
  demand: number;
  limit: number;
}
const DRY: Brakes = { demand: 11, limit: 9 };

export interface LightAhead {
  arm: string;
  light: VehicleLight;
  seconds: number | null;
  /** From the front bumper to the stop line, metres. */
  distance: number;
  /** The car is being held or braked. */
  holds: boolean;
}

/**
 * Traffic lights for the player's own car. A layer over its input: it can only take the throttle away and brake, and
 * only before a red light. Steering, reversing and every other control stay with the player. On a slippery road it begins
 * earlier, but it has no more grip than the tyres: who comes too fast on ice slides over the line, as in a real car.
 */
export class RedLightGuard {
  ahead: LightAhead | null = null;
  private readonly arms: readonly Arm[];
  /** Yellow light that was too near to stop at. */
  private passing: string | null = null;

  constructor(
    network: RoadNetwork,
    private readonly signals: SignalSystem,
  ) {
    this.arms = [...network.junctions.values()].filter((j) => j.signals).flatMap((j) => j.arms.filter((a) => a.arrives));
  }

  apply(car: { x: number; z: number; yaw: number; speed: number }, length: number, input: VehicleInput, brakes: Brakes = DRY): void {
    this.ahead = null;
    const [fx, fz] = forward(car.yaw);
    const [x, z] = [car.x + (fx * length) / 2, car.z + (fz * length) / 2];
    let nearest: { arm: Arm; distance: number } | null = null;
    for (const arm of this.arms) {
      const [dx, dz] = [x - arm.pose.x, z - arm.pose.z];
      if (Math.abs(dx) > LOOK || Math.abs(dz) > LOOK) continue;
      const [ox, oz] = forward(arm.pose.yaw);
      const [rx, rz] = right(arm.pose.yaw);
      const distance = dx * ox + dz * oz;
      // The whole width of the road counts: the wrong side is no way around a red light.
      const beside = Math.abs(dx * rx + dz * rz) > arm.half + 0.6 + Math.max(0, distance - 12) * 0.12;
      if (distance < 0 || distance > LOOK || beside || fx * ox + fz * oz > -0.5) continue;
      if (!nearest || distance < nearest.distance) nearest = { arm, distance };
    }
    if (!nearest) {
      this.passing = null;
      return;
    }
    const { arm, distance } = nearest;
    const found = this.signals.controllerAt(arm.id)!;
    const light = found.controller.light(found.group);
    const need = car.speed <= 0 ? 0 : (car.speed * car.speed) / (2 * Math.max(0.05, distance - GAP));
    if (light === "YELLOW" && this.passing !== arm.id && need > Math.min(COULD_STOP, 0.65 * brakes.limit)) this.passing = arm.id;
    if (light === "GREEN" || light === "GREEN_FLASHING") this.passing = null;
    const stop = light === "RED" || light === "RED_AND_YELLOW" || (light === "YELLOW" && this.passing !== arm.id);
    const holds = stop && this.brake(car.speed, distance, need, input, brakes);
    this.ahead = { arm: arm.id, light, seconds: found.controller.secondsLeft(found.group), distance, holds };
  }

  private brake(speed: number, distance: number, need: number, input: VehicleInput, { demand, limit }: Brakes): boolean {
    if ((speed < 0.35 && distance < GAP + 1.2) || (speed < 1.3 && distance < GAP + 0.4)) {
      if (input.throttle < 0 && speed < 0.35) return false; // backwards is always allowed
      input.throttle = 0;
      input.handbrake = true;
      return true;
    }
    if (speed < 0.35 || need < Math.min(FIRM, 0.5 * limit)) {
      // Creeping up to the line is fine, racing up to it is not.
      if (distance < 12 && input.throttle > 0 && speed > 1 + distance * 0.35) input.throttle = 0;
      return false;
    }
    input.throttle = Math.min(input.throttle, -Math.min(1, (need * 1.08) / demand));
    return true;
  }
}

/** The guard of the running traffic; there is none before the traffic has started, and in tests of the cars alone. */
let guard: RedLightGuard | null = null;
export const setRedLightGuard = (next: RedLightGuard | null): void => {
  guard = next;
};
export const lightAhead = (): LightAhead | null => guard?.ahead ?? null;
export function obeyRedLight(car: { x: number; z: number; yaw: number; speed: number }, length: number, input: VehicleInput, brakes: Brakes): void {
  guard?.apply(car, length, input, brakes);
}
