import type { SignalTiming } from "../config/signalTiming";

export type VehicleLight = "RED" | "RED_AND_YELLOW" | "GREEN" | "GREEN_FLASHING" | "YELLOW" | "YELLOW_FLASHING";
export type PedestrianLight = "RED" | "GREEN" | "GREEN_FLASHING" | "OFF";
export type SignalMode = "normal" | "all-red" | "flashing-yellow";
type Stage = "RED_AND_YELLOW" | "GREEN" | "GREEN_FLASHING" | "YELLOW" | "ALL_RED_CLEARANCE";

/** Which lenses burn, for the drawn light and for nothing else: they all come from the controller. */
export interface Lenses {
  red: boolean;
  yellow: boolean;
  green: boolean;
}

/**
 * The lights of one junction. It has two or more groups of arms; only the active group ever leaves red, so two
 * conflicting directions cannot be green together. The drawn lenses, the vehicles, the pedestrians and the player's car
 * all read this one object.
 */
export class SignalController {
  mode: SignalMode = "normal";
  /** Group that has, had last, or gets next the right of way. */
  active = 0;
  stage: Stage = "GREEN";
  /** Seconds the stage has lasted. */
  elapsed = 0;
  /** Time since the start, for the flashing. */
  clock = 0;
  constructor(
    readonly timing: SignalTiming,
    readonly groups = 2,
    /** Seconds into the cycle at the start, so that not all junctions change at once. */
    offset = 0,
  ) {
    for (let t = 0; t < offset; t += 0.1) this.step(0.1);
  }

  private lengthOf(stage: Stage): number {
    const t = this.timing;
    if (stage === "RED_AND_YELLOW") return t.redYellow;
    if (stage === "GREEN") return t.green - t.greenFlashing;
    if (stage === "GREEN_FLASHING") return t.greenFlashing;
    return stage === "YELLOW" ? t.yellow : t.allRed;
  }

  /** `occupied`: a vehicle of the last green is still inside the junction. */
  step(dt: number, occupied = false): void {
    this.clock += dt;
    if (this.mode !== "normal") return;
    this.elapsed += dt;
    const length = this.lengthOf(this.stage);
    if (this.elapsed < length) return;
    if (this.stage === "ALL_RED_CLEARANCE" && occupied && this.elapsed < length + this.timing.clearance) return;
    this.elapsed = this.stage === "ALL_RED_CLEARANCE" ? 0 : this.elapsed - length;
    if (this.stage === "ALL_RED_CLEARANCE") this.active = (this.active + 1) % this.groups;
    this.stage = AFTER[this.stage];
  }

  /** Switches between normal service, red for everybody (emergency) and flashing yellow (lights out of service). */
  setMode(mode: SignalMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    // Back in service from red for everybody, never straight into a green.
    this.stage = "ALL_RED_CLEARANCE";
    this.elapsed = 0;
  }

  light(group: number): VehicleLight {
    if (this.mode === "flashing-yellow") return "YELLOW_FLASHING";
    if (this.mode === "all-red" || group !== this.active || this.stage === "ALL_RED_CLEARANCE") return "RED";
    return this.stage;
  }

  /** Seconds until the light of a group changes to the next thing drivers act on: green to yellow, or red to green. */
  secondsLeft(group: number): number | null {
    if (this.mode !== "normal") return null;
    const t = this.timing;
    const greenLeft = this.stage === "GREEN" ? t.green - this.elapsed : this.stage === "GREEN_FLASHING" ? t.greenFlashing - this.elapsed : 0;
    if (group === this.active && greenLeft > 0) return greenLeft;
    if (group === this.active && this.stage === "RED_AND_YELLOW") return t.redYellow - this.elapsed;
    const change = t.yellow + t.allRed + t.redYellow;
    let wait = greenLeft;
    if (this.stage === "RED_AND_YELLOW") wait = t.redYellow - this.elapsed + t.green;
    wait += this.stage === "YELLOW" ? change - this.elapsed : this.stage === "ALL_RED_CLEARANCE" ? Math.max(0, t.allRed - this.elapsed) + t.redYellow : change;
    const turns = ((group - this.active - 1 + this.groups * 2) % this.groups) as number;
    return wait + turns * (t.green + change);
  }

  /** Seconds until an arm at yellow turns red. */
  yellowLeft(): number {
    return this.stage === "YELLOW" ? this.timing.yellow - this.elapsed : 0;
  }

  /** Seconds people may still step onto a crossing of arms of `group`; they walk with the green of the other group. */
  private walkLeft(group: number, clearance: number): number {
    if (this.mode !== "normal" || group === this.active) return 0;
    if (this.stage !== "GREEN" && this.stage !== "GREEN_FLASHING") return 0;
    return this.secondsLeft(this.active)! - clearance;
  }

  /** `clearance`: seconds somebody needs to walk across. */
  pedestrian(group: number, clearance: number): PedestrianLight {
    if (this.mode === "flashing-yellow") return "OFF";
    const left = this.walkLeft(group, clearance);
    if (left > 0) return "GREEN";
    return left > -clearance && group !== this.active && (this.stage === "GREEN" || this.stage === "GREEN_FLASHING") && this.mode === "normal" ? "GREEN_FLASHING" : "RED";
  }

  /** Whether somebody may step onto the crossing now. */
  mayWalk(group: number, clearance: number): boolean {
    return this.pedestrian(group, clearance) === "GREEN";
  }

  /** The number on the pedestrian light: seconds until it turns red, or until it turns green again. */
  countdown(group: number, clearance: number): number | null {
    if (this.mode !== "normal") return null;
    if (this.pedestrian(group, clearance) !== "RED") return Math.ceil(this.secondsLeft(this.active)!);
    // They get green with the next group that is not their own.
    const next = this.groups > 1 ? (group + 1) % this.groups : group;
    return Math.ceil(this.secondsLeft(next)!);
  }
}

const AFTER: Record<Stage, Stage> = {
  RED_AND_YELLOW: "GREEN",
  GREEN: "GREEN_FLASHING",
  GREEN_FLASHING: "YELLOW",
  YELLOW: "ALL_RED_CLEARANCE",
  ALL_RED_CLEARANCE: "RED_AND_YELLOW",
};

/** One flash is half a second on, half a second off. */
export const flashOn = (clock: number) => clock % 1 < 0.5;

export function lensesOf(light: VehicleLight, clock: number): Lenses {
  return {
    red: light === "RED" || light === "RED_AND_YELLOW",
    yellow: light === "RED_AND_YELLOW" || light === "YELLOW" || (light === "YELLOW_FLASHING" && flashOn(clock)),
    green: light === "GREEN" || (light === "GREEN_FLASHING" && flashOn(clock)),
  };
}

/** Whether a vehicle may drive past the stop line. Yellow only when it could not stop any more. */
export const mayPass = (light: VehicleLight, canStop: boolean): boolean => light === "GREEN" || light === "GREEN_FLASHING" || light === "YELLOW_FLASHING" || (light === "YELLOW" && !canStop);
