import { BODY_RADIUS } from "./walkMap";

/** A car as people see it: a box that moves. */
export interface CarBody {
  id: string;
  x: number;
  z: number;
  yaw: number;
  /** Forwards, m/s; negative in reverse. */
  speed: number;
  /** Bend of its way, 1/m; positive to the left. */
  turn: number;
  half: number;
  front: number;
  rear: number;
  /** How hard it is braking, m/s². */
  braking: number;
  /** Driven by the traffic, which keeps to its lane and gives way: only a real emergency is a danger. */
  careful: boolean;
  horn?: boolean;
  /** Told once per hit, with the speed of it. */
  onHit?: (closing: number) => void;
  /** Somebody cannot get out of the way: the car has to stand. */
  onBlocked?: () => void;
}

/** Below this a car stands, for everybody on foot, m/s. */
export const CREEP = 0.5;
/** Seconds of a car's way that count, and metres between two looks along it. */
const HORIZON = 3;
const SPACING = 6;
const AROUND = 4;
const CELL = 8;
const key = (column: number, row: number) => (column + 2048) * 4096 + row + 2048;
const cell = (value: number) => Math.floor(value / CELL);

/**
 * All cars by the squares they stand on or will drive over in the next seconds. A person asks for one square and gets the
 * few cars that can matter there, however fast they come and from wherever.
 */
export class CarField {
  private readonly cells = new Map<number, CarBody[]>();
  private readonly used: CarBody[][] = [];
  private static readonly none: readonly CarBody[] = [];

  fill(cars: readonly CarBody[]): void {
    for (const list of this.used) list.length = 0;
    this.used.length = 0;
    if (this.cells.size > 3000) this.cells.clear();
    for (const car of cars) {
      const way = car.speed < 0 ? -1 : 1;
      const reach = Math.abs(car.speed) < CREEP ? 0 : Math.abs(car.speed) * HORIZON;
      const steps = Math.ceil(reach / SPACING);
      for (let i = 0; i <= steps; i += 1) {
        const along = steps === 0 ? 0 : (reach * i) / steps;
        const yaw = car.yaw + car.turn * way * Math.min(along, 14) * 0.5;
        this.mark(car, car.x + Math.sin(yaw) * way * along, car.z + Math.cos(yaw) * way * along);
      }
    }
  }

  private mark(car: CarBody, x: number, z: number): void {
    for (let column = cell(x - AROUND); column <= cell(x + AROUND); column += 1) {
      for (let row = cell(z - AROUND); row <= cell(z + AROUND); row += 1) {
        const k = key(column, row);
        let list = this.cells.get(k);
        if (!list) this.cells.set(k, (list = []));
        if (list.length === 0) this.used.push(list);
        if (list.at(-1) !== car) list.push(car);
      }
    }
  }

  at(x: number, z: number): readonly CarBody[] {
    return this.cells.get(key(cell(x), cell(z))) ?? CarField.none;
  }
}

/** A car that will drive over a place. Directions are unit vectors: `f` the way the car goes, `l` to its left. */
export interface Threat {
  car: CarBody;
  /** Seconds until its bumper is here. */
  time: number;
  /** Metres to the left of the middle of its way, then; and how far from it one is safe. */
  across: number;
  needed: number;
  fx: number;
  fz: number;
  lx: number;
  lz: number;
}

/** Seconds ahead in which a car is a danger. A fast one is noticed farther away, but there is less time all the same. */
function horizonOf(car: CarBody, seenLate: boolean): number {
  const seconds = car.careful ? 1.3 : Math.min(2.8, 1.8 + Math.abs(car.speed) * 0.06);
  return seconds * (seenLate ? 0.72 : 1) + (car.horn ? 0.8 : 0);
}

/** Whether a car will hit somebody who stands or walks here. `heading` says where they look: a car from behind is noticed later. */
export function threatOf(car: CarBody, x: number, z: number, vx = 0, vz = 0, heading: number | null = null): Threat | null {
  const speed = Math.abs(car.speed);
  if (speed < CREEP) return null;
  const way = car.speed < 0 ? -1 : 1;
  const [fx, fz] = [Math.sin(car.yaw) * way, Math.cos(car.yaw) * way];
  const [lx, lz] = [fz, -fx];
  const [dx, dz] = [x - car.x, z - car.z];
  const along = dx * fx + dz * fz;
  const [nose, tail] = way > 0 ? [car.front, car.rear] : [car.rear, car.front];
  if (along < -tail - BODY_RADIUS) return null;
  const gap = Math.max(0, along - nose - BODY_RADIUS);
  if (car.braking > 0.5 && (speed * speed) / (2 * car.braking) < gap - 0.3) return null;
  const time = gap / Math.max(CREEP, speed - (vx * fx + vz * fz));
  const isBehind = heading !== null && Math.sin(heading) * dx + Math.cos(heading) * dz > 0.2 * Math.hypot(dx, dz);
  if (time > horizonOf(car, isBehind)) return null;
  const bend = Math.min(along, 14);
  const across = dx * lx + dz * lz - 0.5 * car.turn * way * bend * bend * Math.sign(along) + (vx * lx + vz * lz) * Math.min(time, 1.2);
  const needed = car.half + BODY_RADIUS + (car.careful ? 0.15 : 0.35 + Math.min(0.35, speed * 0.02));
  if (Math.abs(across) >= needed) return null;
  return { car, time, across, needed, fx, fz, lx, lz };
}

/** The most pressing danger at a place. */
export function worstThreat(field: CarField, x: number, z: number, vx = 0, vz = 0, heading: number | null = null): Threat | null {
  let worst: Threat | null = null;
  for (const car of field.at(x, z)) {
    const threat = threatOf(car, x, z, vx, vz, heading);
    if (threat && (!worst || threat.time < worst.time)) worst = threat;
  }
  return worst;
}
