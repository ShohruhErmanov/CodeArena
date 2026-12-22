import type { PlannedDoor } from "./interiorPlan";
import { DOORWAY } from "./interiorPlan";

/** One swinging leaf on a floor spring: it opens away from whoever pushes it, to either side, and falls shut. */
export interface Swing {
  /** Angle in units of the full opening; the sign is the side it swings to. */
  amount: number;
  velocity: number;
  /** -1, 0 or 1: where it is pushed or falls to. */
  target: number;
}

export const createSwing = (): Swing => ({ amount: 0, velocity: 0, target: 0 });

/** Full opening, radians. */
export const OPEN_ANGLE = Math.PI / 2;
/** From here on a person fits through. */
export const PASSABLE = 0.72;
/** Pushed open briskly, shut slowly by the closer (1/s, critically damped, so it never slams through). */
const PUSH = 5.2;
const CLOSER = 3.1;

export function stepSwing(swing: Swing, dt: number): void {
  const rate = swing.target === 0 ? CLOSER : PUSH;
  // Exact step of a critically damped spring: stable at any frame time.
  const x = swing.amount - swing.target;
  const c = swing.velocity + rate * x;
  const decay = Math.exp(-rate * dt);
  swing.amount = swing.target + (x + c * dt) * decay;
  swing.velocity = (swing.velocity - rate * c * dt) * decay;
  if (Math.abs(swing.amount - swing.target) < 5e-4 && Math.abs(swing.velocity) < 5e-3) {
    swing.amount = swing.target;
    swing.velocity = 0;
  }
}

export const isShut = (swing: Swing): boolean => swing.target === 0 && Math.abs(swing.amount) < 0.01;

/** Doors stay open this long after everybody has left the doorway, seconds. */
const LINGER = 1.4;
/** Distance from the doorway at which a door may fall shut. */
const CLEAR = 1.45;

export class RoomDoor {
  readonly swing = createSwing();
  private idle = 0;

  constructor(readonly plan: PlannedDoor, private readonly origin: readonly [number, number]) {}

  /** Opens away from a person at (x, z) in the building frame. */
  push(x: number, z: number): void {
    const { middle, alongX, spec } = this.plan;
    // Which side of the wall the person is on, and which turn of the leaf leads to the other one.
    const side = Math.sign(alongX ? z - middle[1] : x - middle[0]) || 1;
    const turn = alongX ? 1 : -1;
    this.swing.target = side * turn * -spec.hinge;
    this.idle = 0;
  }

  /** The person (building frame) or null when nobody is on this floor. */
  step(dt: number, person: { x: number; z: number } | null): void {
    if (this.swing.target !== 0) {
      const near = person !== null && Math.hypot(person.x - this.plan.middle[0], person.z - this.plan.middle[1]) < CLEAR;
      this.idle = near ? 0 : this.idle + dt;
      if (this.idle > LINGER) this.swing.target = 0;
    }
    stepSwing(this.swing, dt);
    this.placeCollider();
  }

  /** Rotation of the leaf about its hinge. */
  get yaw(): number {
    return this.plan.closedYaw + this.swing.amount * OPEN_ANGLE;
  }

  /** Shut: the doorway is blocked. Open: only the strip where the leaf stands. */
  private placeCollider(): void {
    const { collider, hinge, alongX, middle } = this.plan;
    const [ox, oz] = this.origin;
    const open = Math.abs(this.swing.amount) >= PASSABLE;
    const half = 0.05;
    const w = DOORWAY.width / 2;
    if (!open) {
      collider.minX = middle[0] - (alongX ? w : half) + ox;
      collider.maxX = middle[0] + (alongX ? w : half) + ox;
      collider.minZ = middle[1] - (alongX ? half : w) + oz;
      collider.maxZ = middle[1] + (alongX ? half : w) + oz;
      return;
    }
    // The free end of a leaf that points along +x at yaw 0.
    const yaw = this.plan.closedYaw + Math.sign(this.swing.amount) * OPEN_ANGLE;
    const ex = hinge[0] + Math.cos(yaw) * 0.96;
    const ez = hinge[1] - Math.sin(yaw) * 0.96;
    const t = 0.03;
    collider.minX = Math.min(hinge[0], ex) - t + ox;
    collider.maxX = Math.max(hinge[0], ex) + t + ox;
    collider.minZ = Math.min(hinge[1], ez) - t + oz;
    collider.maxZ = Math.max(hinge[1], ez) + t + oz;
  }
}
