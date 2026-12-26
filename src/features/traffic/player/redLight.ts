import type { Arm, RoadNetwork } from "../network/network";
import { forward, right } from "../network/path";
import type { SignalSystem } from "../signals/signals";
import type { VehicleLight } from "../signals/controller";

/** How far ahead a light is looked for, metres. */
const LOOK = 90;

export interface LightAhead {
  arm: string;
  light: VehicleLight;
  seconds: number | null;
  /** From the front bumper to the stop line, metres. */
  distance: number;
}

/**
 * Finds the traffic light the player's own car drives up to, for the display. It never touches the pedals: whether to
 * stop at red is up to the driver.
 */
export class LightWatch {
  ahead: LightAhead | null = null;
  private readonly arms: readonly Arm[];

  constructor(
    network: RoadNetwork,
    private readonly signals: SignalSystem,
  ) {
    this.arms = [...network.junctions.values()].filter((j) => j.signals).flatMap((j) => j.arms.filter((a) => a.arrives));
  }

  look(car: { x: number; z: number; yaw: number }, length: number): void {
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
      // The whole width of the road counts, so the light is shown on the wrong side too.
      const beside = Math.abs(dx * rx + dz * rz) > arm.half + 0.6 + Math.max(0, distance - 12) * 0.12;
      if (distance < 0 || distance > LOOK || beside || fx * ox + fz * oz > -0.5) continue;
      if (!nearest || distance < nearest.distance) nearest = { arm, distance };
    }
    if (!nearest) return;
    const { arm, distance } = nearest;
    const found = this.signals.controllerAt(arm.id)!;
    this.ahead = { arm: arm.id, light: found.controller.light(found.group), seconds: found.controller.secondsLeft(found.group), distance };
  }
}

/** The watch of the running traffic; there is none before the traffic has started, and in tests of the cars alone. */
let watch: LightWatch | null = null;
export const setLightWatch = (next: LightWatch | null): void => {
  watch = next;
};
export function watchLights(car: { x: number; z: number; yaw: number }, length: number): void {
  watch?.look(car, length);
}
