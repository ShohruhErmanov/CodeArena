import type { Point } from "./config/scooter";
import { DECK_LEFT, ease, FOOT_DOWN, mixPoint } from "./moves";

/** Above this the foot rests on the deck, below `DOWN` it is ready on the ground, m/s. */
const UP = 1;
const DOWN = 0.6;
/** So slow with the throttle open: something is in the way. */
const BLOCKED = 0.2;
/** A foot that stands on the ground stays there while the scooter rolls past it, this far, metres. */
const BEHIND = 0.42;
const AHEAD = 0.32;
const STEP_TIME = 0.34;

/**
 * The left foot while riding: it stands on the ground at a stop, pushes off when the scooter starts (it stays where it is
 * on the ground while the scooter leaves), comes up to the deck and goes down again before the scooter stands.
 */
export class KickFoot {
  on: "ground" | "deck" = "ground";
  /** 0…1: how much of the body's weight it carries. */
  support = 1;
  private time = STEP_TIME;
  private from: Point = FOOT_DOWN;
  private plant: { x: number; z: number } | null = null;
  private at: [number, number, number] = [...FOOT_DOWN];

  get position(): Point {
    return this.at;
  }

  reset(): void {
    this.on = "ground";
    this.support = 1;
    this.time = STEP_TIME;
    this.plant = null;
    this.at = [...FOOT_DOWN];
  }

  /** Where the sole is in the scooter's frame. `toLocal` and `toWorld` turn ground positions between the frames. */
  step(speed: number, throttle: number, toLocal: (x: number, z: number) => [number, number], toWorld: (x: number, z: number) => [number, number], dt: number): Point {
    const move = (on: "ground" | "deck", ahead = 0) => {
      this.on = on;
      this.from = [...this.at];
      this.time = 0;
      this.plant = null;
      if (on === "ground") this.setPlant(toWorld(FOOT_DOWN[0], FOOT_DOWN[2] + ahead));
    };
    if (this.on === "ground") {
      if (!this.plant) this.setPlant(toWorld(FOOT_DOWN[0], FOOT_DOWN[2]));
      const [x, z] = toLocal(this.plant!.x, this.plant!.z);
      const passed = z < FOOT_DOWN[2] - BEHIND || z > FOOT_DOWN[2] + BEHIND || Math.abs(x - FOOT_DOWN[0]) > 0.14;
      if (speed > UP || (passed && speed > DOWN)) move("deck");
      // Slowly, or backwards: it walks along.
      else if (passed && this.time >= STEP_TIME) move("ground", Math.max(-AHEAD, Math.min(AHEAD, speed * 0.6)));
    } else if (speed < (throttle > 0 ? BLOCKED : DOWN)) {
      move("ground", speed * STEP_TIME);
    }

    this.time = Math.min(STEP_TIME, this.time + dt);
    this.support += ((this.on === "ground" ? 1 : 0) - this.support) * (1 - Math.exp(-9 * dt));
    let goal = DECK_LEFT;
    if (this.plant) {
      const [x, z] = toLocal(this.plant.x, this.plant.z);
      goal = [x, 0, z];
    }
    const t = this.time / STEP_TIME;
    this.at = t < 1 ? mixPoint(this.from, goal, ease(t), this.on === "deck" ? 0.09 : 0.05) : [...goal];
    return this.at;
  }

  private setPlant([x, z]: [number, number]): void {
    this.plant = { x, z };
  }
}
