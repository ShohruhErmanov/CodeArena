import type { FloorSpec } from "../types";
import type { InteriorPlan } from "./interiorPlan";

export type LiftPhase = "idle" | "closing" | "moving" | "opening";

const TOP_SPEED = 1.7;
/** Relative to the top speed, so that a fast lift also takes its time to start and stop. */
const ACCELERATION = 0.65;
const DOOR_TIME = 1.1;
/** How long the doors stay open with nobody in them. */
const DWELL = 6;

/** A lift that really travels: the cab carries whoever stands in it, and only the doors at the cab open. */
export class Lift {
  phase: LiftPhase = "idle";
  /** Height of the cab floor. */
  y: number;
  speed = 0;
  /** 0 = shut, 1 = open. */
  doors = 0;
  floor: FloorSpec;
  target: FloorSpec;
  private dwell = 0;
  private readonly topSpeed: number;

  constructor(private readonly plan: InteriorPlan) {
    this.floor = this.target = plan.layout.floors[0]!;
    this.y = this.floor.y;
    this.topSpeed = plan.layout.lift?.speed ?? TOP_SPEED;
    this.apply();
  }

  /** Sends the cab to a floor; at the floor where it stands, opens the doors. False while it is travelling. */
  request(floorId: string): boolean {
    const floor = this.plan.layout.floors.find((f) => f.id === floorId);
    if (!floor || this.phase === "moving") return false;
    this.target = floor;
    this.phase = floor === this.floor ? "opening" : "closing";
    return true;
  }

  /** `blocked`: somebody stands between the doors. */
  step(dt: number, blocked: boolean): void {
    if (this.phase === "closing") {
      if (blocked) this.doors = Math.min(1, this.doors + dt / DOOR_TIME);
      else this.doors = Math.max(0, this.doors - dt / DOOR_TIME);
      if (this.doors === 0) this.phase = this.target === this.floor ? "idle" : "moving";
    } else if (this.phase === "moving") {
      const left = this.target.y - this.y;
      const direction = Math.sign(left);
      const acceleration = ACCELERATION * this.topSpeed;
      const wanted = Math.min(this.topSpeed, Math.sqrt(2 * acceleration * Math.abs(left)));
      this.speed = Math.min(wanted, this.speed + acceleration * dt);
      const step = Math.max(this.speed, 0.04) * dt;
      if (Math.abs(left) <= step + 0.001) {
        this.y = this.target.y;
        this.speed = 0;
        this.floor = this.target;
        this.phase = "opening";
      } else this.y += direction * step;
    } else if (this.phase === "opening") {
      this.doors = Math.min(1, this.doors + dt / DOOR_TIME);
      if (this.doors === 1) {
        this.phase = "idle";
        this.dwell = 0;
      }
    } else if (this.doors > 0) {
      this.dwell = blocked ? 0 : this.dwell + dt;
      if (this.dwell > DWELL) this.phase = "closing";
    }
    this.apply();
  }

  private apply(): void {
    if (this.plan.liftFloor) this.plan.liftFloor.height = this.y;
    for (const { floor, collider } of this.plan.liftDoors) {
      const open = floor === this.floor && this.phase !== "moving" && this.doors > 0.8;
      collider.height = open ? -Infinity : floor.y + 2.4;
    }
  }
}
