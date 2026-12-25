import { CLEARANCE_WALK, JUNCTION_TIMING, SIGNAL_TIMING } from "../config/signalTiming";
import type { Crossing, Junction, RoadNetwork } from "../network/network";
import type { JunctionId } from "../types";
import { SignalController, type PedestrianLight, type VehicleLight } from "./controller";

/** All controllers of the city, one per junction with lights. */
export class SignalSystem {
  readonly controllers = new Map<JunctionId, SignalController>();
  private readonly arms = new Map<string, { controller: SignalController; group: number }>();

  constructor(private readonly network: RoadNetwork) {
    let index = 0;
    for (const junction of network.junctions.values()) {
      if (!junction.signals) continue;
      const timing = { ...SIGNAL_TIMING, ...JUNCTION_TIMING[junction.id] };
      // Spread over the cycle in steps that have nothing to do with its length.
      const controller = new SignalController(timing, 2, (index * 17) % 49);
      index += 1;
      this.controllers.set(junction.id, controller);
      for (const arm of junction.arms) this.arms.set(arm.id, { controller, group: arm.group });
    }
  }

  step(dt: number, occupied: (junction: Junction) => boolean): void {
    for (const [id, controller] of this.controllers) controller.step(dt, controller.stage === "ALL_RED_CLEARANCE" && occupied(this.network.junctions.get(id)!));
  }

  /** Light that faces the traffic of an arm; null where there is none. */
  lightAt(arm: string): VehicleLight | null {
    const found = this.arms.get(arm);
    return found ? found.controller.light(found.group) : null;
  }

  controllerAt(arm: string): { controller: SignalController; group: number } | null {
    return this.arms.get(arm) ?? null;
  }

  /** Light for people at a crossing; null where they cross without one. */
  walkAt(crossing: Crossing): { light: PedestrianLight; seconds: number | null; may: boolean } | null {
    const found = crossing.arm === null ? undefined : this.arms.get(crossing.arm);
    if (!found) return null;
    const clearance = clearanceOf(crossing);
    return { light: found.controller.pedestrian(found.group, clearance), seconds: found.controller.countdown(found.group, clearance), may: found.controller.mayWalk(found.group, clearance) };
  }
}

export const clearanceOf = (crossing: Crossing): number => (crossing.half * 2 + 0.6) / CLEARANCE_WALK;
