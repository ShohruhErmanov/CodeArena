import { resolveCircle, type CollisionWorld, type SolidCollider } from "@/features/character/physics/collision";
import { BUILDINGS } from "../config/buildings";
import { AVENUE, CROSSING_OFFSET, MARKET_SQUARE, RING, STREET, STREET_ROADS, surfaceAt, TECH_PLATE } from "../config/streets";
import { buildCollisionWorld, TECH_WALKWAY, WORLD_HALF_EXTENT } from "../config/worldLayout";

function withoutVehicles(world: CollisionWorld<SolidCollider>): CollisionWorld<SolidCollider> {
  return { ...world, colliders: world.colliders.filter((c) => !c.id.startsWith("vehicle-")) };
}

/** Shoulder radius of a pedestrian, metres. */
export const BODY_RADIUS = 0.28;
/** Paths keep the middle of a body this far from anything solid. */
const CLEARANCE = BODY_RADIUS + 0.14;
export const CELL = 0.5;
const SIZE = (WORLD_HALF_EXTENT * 2) / CELL;
/** Colliders are looked up by squares of this many metres. */
const BUCKET = 5;
const BUCKETS = (WORLD_HALF_EXTENT * 2) / BUCKET;

/** Nothing can stand here. */
const SOLID = 0;
/** Grass and bare ground: good for one step aside, not for a way. */
const OPEN = 1;
const ROAD = 2;
/** A strip of grass beside the narrow pavements of the side streets, to get around the lamps that stand on them. */
const VERGE = 3;
/** Where pedestrians cross a road. From VERGE on, a kind can be part of a way. */
const CROSSING = 4;
const PAVEMENT = 5;
const VERGE_WIDTH = 0.6;
/** Half the width of the way to a door, and the longest such way. */
const DOOR_WAY = { half: 1.3, longest: 8 } as const;

/** The eight neighbours of a cell: straight ones first. Index = the value stored in a route. */
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const ARRIVED = 254;
const UNREACHABLE = 255;

/** The way to one place from everywhere: for each walkable cell the step that leads closer. */
export type Route = Uint8Array;

const cellOf = (value: number) => Math.min(SIZE - 1, Math.max(0, Math.floor((value + WORLD_HALF_EXTENT) / CELL)));
const centreOf = (cell: number) => (cell + 0.5) * CELL - WORLD_HALF_EXTENT;
const bucketOf = (value: number) => Math.min(BUCKETS - 1, Math.max(0, Math.floor((value + WORLD_HALF_EXTENT) / BUCKET)));

/** Painted crossings, and the places where a pavement simply continues on the other side of a road. */
function isCrossing(x: number, z: number): boolean {
  const across = Math.min(Math.abs(x), Math.abs(z));
  const along = Math.max(Math.abs(x), Math.abs(z));
  if (across < AVENUE.road) return Math.abs(along - CROSSING_OFFSET) < 1.5;
  // Over the ring road, and over the side streets that end at the avenue. Towards the Marketplace the crossing is
  // wider: its building stands at the end of the painted one.
  const outer = z > MARKET_SQUARE.minZ - 10 ? AVENUE.walk + 2.5 : AVENUE.walk - 0.8;
  return across > AVENUE.road + 1 && across < outer && (Math.hypot(x, z) < RING.road + 0.5 || STREET_ROADS.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ));
}

function onVerge(x: number, z: number): boolean {
  const reach = STREET.walk - STREET.road + VERGE_WIDTH;
  return STREET_ROADS.some((r) => x > r.minX - reach && x < r.maxX + reach && z > r.minZ - reach && z < r.maxZ + reach);
}

/** From every door straight ahead to the first pavement: some doors open onto bare ground. */
function doorWays() {
  return BUILDINGS.map((b) => {
    const wall = b.center[1] + b.size[1] / 2;
    let end = wall;
    while (end < wall + DOOR_WAY.longest && surfaceAt(b.center[0], end) !== "walk" && !onTechWalkway(b.center[0], end)) end += CELL;
    return { minX: b.center[0] - DOOR_WAY.half, maxX: b.center[0] + DOOR_WAY.half, minZ: wall, maxZ: end };
  });
}

function onTechWalkway(x: number, z: number): boolean {
  if (x < TECH_PLATE.minX || x > TECH_PLATE.maxX || z < TECH_PLATE.minZ || z > TECH_PLATE.maxZ) return false;
  return Math.min(Math.abs(z - TECH_WALKWAY.z), Math.abs(x - TECH_WALKWAY.x)) < TECH_WALKWAY.width / 2;
}

function extentOf(c: SolidCollider) {
  return c.kind === "box" ? c : { minX: c.x - c.radius, maxX: c.x + c.radius, minZ: c.z - c.radius, maxZ: c.z + c.radius };
}

function distanceTo(c: SolidCollider, x: number, z: number): number {
  if (c.kind === "cylinder") return Math.hypot(x - c.x, z - c.z) - c.radius;
  return Math.hypot(Math.max(0, c.minX - x, x - c.maxX), Math.max(0, c.minZ - z, z - c.maxZ));
}

/** Smallest-first queue of cells. */
class Queue {
  private readonly cells: number[] = [];
  private readonly costs: number[] = [];

  get size(): number {
    return this.cells.length;
  }

  push(cell: number, cost: number): void {
    let i = this.cells.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.costs[parent]! <= cost) break;
      this.cells[i] = this.cells[parent]!;
      this.costs[i] = this.costs[parent]!;
      i = parent;
    }
    this.cells[i] = cell;
    this.costs[i] = cost;
  }

  pop(): { cell: number; cost: number } {
    const top = { cell: this.cells[0]!, cost: this.costs[0]! };
    const cell = this.cells.pop()!;
    const cost = this.costs.pop()!;
    const length = this.cells.length;
    if (length > 0) {
      let i = 0;
      for (;;) {
        let child = i * 2 + 1;
        if (child >= length) break;
        if (child + 1 < length && this.costs[child + 1]! < this.costs[child]!) child += 1;
        if (this.costs[child]! >= cost) break;
        this.cells[i] = this.cells[child]!;
        this.costs[i] = this.costs[child]!;
        i = child;
      }
      this.cells[i] = cell;
      this.costs[i] = cost;
    }
    return top;
  }
}

/**
 * Where people can walk: pavements, squares, paths and crossings, half a metre to a cell, with everything solid
 * cut out. Built once from the same layout the city is drawn from, against the full skyline, so it fits every tier.
 */
export class WalkMap {
  private readonly kinds = new Uint8Array(SIZE * SIZE);
  /** Cells to the nearest one that is not for walking, up to 20. */
  private readonly room = new Uint8Array(SIZE * SIZE);
  private readonly buckets: CollisionWorld[];
  /** Every cell that can be part of a way, and for each cell of the map its number in this list, or -1. */
  readonly cells: Int32Array;
  private readonly numbers = new Int32Array(SIZE * SIZE).fill(-1);

  constructor(world: CollisionWorld<SolidCollider>) {
    const lists: SolidCollider[][] = Array.from({ length: BUCKETS * BUCKETS }, () => []);
    const ways = doorWays();
    const onDoorWay = (x: number, z: number) => ways.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
    for (let row = 0; row < SIZE; row += 1) {
      for (let column = 0; column < SIZE; column += 1) {
        const x = centreOf(column);
        const z = centreOf(row);
        const surface = surfaceAt(x, z) ?? (onTechWalkway(x, z) || onDoorWay(x, z) ? "walk" : null);
        const kind = surface === "walk" ? PAVEMENT : surface === null ? (onVerge(x, z) ? VERGE : OPEN) : isCrossing(x, z) ? CROSSING : ROAD;
        this.kinds[row * SIZE + column] = kind;
      }
    }
    for (const c of world.colliders) {
      const { minX, maxX, minZ, maxZ } = extentOf(c);
      for (let row = cellOf(minZ - CLEARANCE); row <= cellOf(maxZ + CLEARANCE); row += 1) {
        for (let column = cellOf(minX - CLEARANCE); column <= cellOf(maxX + CLEARANCE); column += 1) {
          if (distanceTo(c, centreOf(column), centreOf(row)) < CLEARANCE) this.kinds[row * SIZE + column] = SOLID;
        }
      }
      for (let row = bucketOf(minZ - 1); row <= bucketOf(maxZ + 1); row += 1) {
        for (let column = bucketOf(minX - 1); column <= bucketOf(maxX + 1); column += 1) lists[row * BUCKETS + column]!.push(c);
      }
    }
    // The edge of the world stops bodies like a wall.
    for (let i = 0; i < SIZE; i += 1) for (const cell of [i, (SIZE - 1) * SIZE + i, i * SIZE, i * SIZE + SIZE - 1]) this.kinds[cell] = SOLID;
    this.buckets = lists.map((colliders) => ({ colliders, walkables: [], bounds: world.bounds }));
    this.cells = this.measureRoom();
    this.cells.forEach((cell, number) => (this.numbers[cell] = number));
  }

  private measureRoom(): Int32Array {
    const cells: number[] = [];
    for (let cell = 0; cell < this.kinds.length; cell += 1) if (this.kinds[cell]! >= VERGE) cells.push(cell);
    const last = SIZE - 1;
    this.room.fill(0);
    for (const cell of cells) this.room[cell] = 20;
    // Two sweeps give the distance to the nearest edge, counted in straight and diagonal steps.
    const sweep = (cell: number, near: readonly number[]) => {
      const column = cell % SIZE;
      const row = (cell - column) / SIZE;
      if (column === 0 || row === 0 || column === last || row === last) {
        this.room[cell] = 1;
        return;
      }
      for (const step of near) this.room[cell] = Math.min(this.room[cell]!, this.room[cell + step]! + 1);
    };
    for (const cell of cells) sweep(cell, [-1, -SIZE, -SIZE - 1, -SIZE + 1]);
    for (let i = cells.length - 1; i >= 0; i -= 1) sweep(cells[i]!, [1, SIZE, SIZE + 1, SIZE - 1]);
    return Int32Array.from(cells);
  }

  private kindAt(x: number, z: number): number {
    return this.kinds[cellOf(z) * SIZE + cellOf(x)]!;
  }

  positionOf(cell: number): { x: number; z: number } {
    return { x: centreOf(cell % SIZE), z: centreOf(Math.floor(cell / SIZE)) };
  }

  isWalkable(x: number, z: number): boolean {
    return this.kindAt(x, z) >= VERGE;
  }

  /** Good enough for a step aside: pavement, crossing or grass, but not the road. */
  isPassable(x: number, z: number): boolean {
    const kind = this.kindAt(x, z);
    return kind !== SOLID && kind !== ROAD;
  }

  /** On a crossing: people do not stop there. */
  isCrossing(x: number, z: number): boolean {
    return this.kinds[cellOf(z) * SIZE + cellOf(x)] === CROSSING;
  }

  isRoad(x: number, z: number): boolean {
    return this.kindAt(x, z) === ROAD;
  }

  /** Free pavement in every direction, metres; 0 on a crossing. People only stop to talk where there is enough of it. */
  roomAt(x: number, z: number): number {
    return this.kindAt(x, z) === PAVEMENT ? this.room[cellOf(z) * SIZE + cellOf(x)]! * CELL : 0;
  }

  /** Nearest cell to walk on, within `reach` metres. */
  nearestWalkable(x: number, z: number, reach = 3): { x: number; z: number } | null {
    let best: { x: number; z: number } | null = null;
    let bestDistance = reach;
    for (let row = cellOf(z - reach); row <= cellOf(z + reach); row += 1) {
      for (let column = cellOf(x - reach); column <= cellOf(x + reach); column += 1) {
        if (this.kinds[row * SIZE + column]! < VERGE) continue;
        const distance = Math.hypot(centreOf(column) - x, centreOf(row) - z);
        if (distance >= bestDistance) continue;
        bestDistance = distance;
        best = { x: centreOf(column), z: centreOf(row) };
      }
    }
    return best;
  }

  /** True when the straight line between two points never leaves the pavement. */
  isLineWalkable(ax: number, az: number, bx: number, bz: number): boolean {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * 0.6));
    for (let i = 1; i <= steps; i += 1) if (!this.isWalkable(ax + ((bx - ax) * i) / steps, az + ((bz - az) * i) / steps)) return false;
    return true;
  }

  /** The way to a place from every cell. Takes a few milliseconds, so routes are kept (see `routeTo` in places.ts). */
  route(x: number, z: number): Route {
    const start = this.nearestWalkable(x, z);
    if (!start) throw new Error(`No pavement near ${x}, ${z}`);
    const route = new Uint8Array(this.cells.length).fill(UNREACHABLE);
    // 64 bits, like the sums compared with it: rounded values would queue the same cell for ever.
    const costs = new Float64Array(SIZE * SIZE).fill(Infinity);
    const queue = new Queue();
    const goal = cellOf(start.z) * SIZE + cellOf(start.x);
    costs[goal] = 0;
    route[this.numbers[goal]!] = ARRIVED;
    queue.push(goal, 0);
    while (queue.size > 0) {
      const { cell, cost } = queue.pop();
      if (cost > costs[cell]!) continue;
      const column = cell % SIZE;
      const row = (cell - column) / SIZE;
      for (let i = 0; i < STEPS.length; i += 1) {
        const [dx, dz] = STEPS[i]!;
        // The step is walked backwards: the neighbour comes to this cell.
        const c = column - dx;
        const r = row - dz;
        if (c < 0 || r < 0 || c >= SIZE || r >= SIZE) continue;
        const next = r * SIZE + c;
        const kind = this.kinds[next]!;
        if (kind < VERGE) continue;
        if (i > 3 && (this.kinds[row * SIZE + c]! < VERGE || this.kinds[r * SIZE + column]! < VERGE)) continue;
        // The middle of the pavement is cheaper than its edge, and nobody crosses a road without a reason.
        const free = this.room[next]!;
        const effort = (free <= 1 ? 2 : free === 2 ? 1.25 : 1) * (kind === PAVEMENT ? 1 : 2);
        const total = cost + (i > 3 ? Math.SQRT2 : 1) * effort;
        if (total >= costs[next]!) continue;
        costs[next] = total;
        route[this.numbers[next]!] = i;
        queue.push(next, total);
      }
    }
    return route;
  }

  private stepAt(route: Route, cell: number): number {
    return route[this.numbers[cell]!] ?? UNREACHABLE;
  }

  isReachable(route: Route, x: number, z: number): boolean {
    return this.stepAt(route, cellOf(z) * SIZE + cellOf(x)) !== UNREACHABLE;
  }

  /** The farthest point of the way, up to `reach` metres on, that can be walked to in a straight line. */
  ahead(route: Route, x: number, z: number, reach: number): { x: number; z: number; arrived: boolean } | null {
    let start = { x, z };
    if (!this.isWalkable(x, z)) {
      const back = this.nearestWalkable(x, z);
      if (!back) return null;
      start = back;
    }
    let column = cellOf(start.x);
    let row = cellOf(start.z);
    let best = { x: centreOf(column), z: centreOf(row), arrived: false };
    if (this.stepAt(route, row * SIZE + column) === UNREACHABLE) return null;
    for (let walked = 0; walked < reach; ) {
      const step = this.stepAt(route, row * SIZE + column);
      if (step === ARRIVED) return { ...best, arrived: true };
      const direction = STEPS[step];
      // A route that breaks off must not stop the frame loop: go as far as it leads.
      if (!direction) return best;
      const [dx, dz] = direction;
      column += dx;
      row += dz;
      walked += (step > 3 ? Math.SQRT2 : 1) * CELL;
      const point = { x: centreOf(column), z: centreOf(row), arrived: false };
      if (walked > CELL * 2 && !this.isLineWalkable(start.x, start.z, point.x, point.z)) break;
      best = point;
    }
    return best;
  }

  /** Pushes a body out of buildings and street furniture. */
  keepOutOfSolids(x: number, z: number): { x: number; z: number; collided: boolean } {
    return resolveCircle(this.buckets[bucketOf(z) * BUCKETS + bucketOf(x)]!, x, z, BODY_RADIUS, 0, 0.3);
  }
}

let cached: WalkMap | null = null;

/** The one map of the city; it does not depend on the graphics quality. */
export function getWalkMap(): WalkMap {
  // Drivable cars move: they are avoided as moving obstacles (stepCrowd), not baked into the map where they were parked.
  return (cached ??= new WalkMap(withoutVehicles(buildCollisionWorld(Infinity))));
}
