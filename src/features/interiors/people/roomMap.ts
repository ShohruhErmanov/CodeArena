import { resolveCircle, type CollisionWorld } from "@/features/character/physics/collision";
import { BODY_RADIUS } from "@/features/world/people/walkMap";
import { FLOOR_Y } from "../room";

export interface Point {
  x: number;
  z: number;
}

/** A place a way must lead around although it is no solid: a colleague who stands there. */
export interface Occupied extends Point {
  radius: number;
}

const CELL = 0.25;
/** Ways keep the middle of a body this far from furniture. */
const CLEARANCE = BODY_RADIUS + 0.07;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Where people can walk in a room, from the same solids that stop the player. World coordinates. */
export class RoomMap {
  private readonly columns: number;
  private readonly rows: number;
  private readonly free: Uint8Array;

  constructor(private readonly world: CollisionWorld, occupied: readonly Occupied[] = []) {
    const { minX, maxX, minZ, maxZ } = world.bounds;
    this.columns = Math.ceil((maxX - minX) / CELL);
    this.rows = Math.ceil((maxZ - minZ) / CELL);
    this.free = Uint8Array.from({ length: this.columns * this.rows }, (_, cell) => {
      const { x, z } = this.centreOf(cell);
      const isTaken = occupied.some((o) => Math.hypot(o.x - x, o.z - z) < o.radius + BODY_RADIUS);
      return isTaken || resolveCircle(world, x, z, CLEARANCE, FLOOR_Y, 0.3).collided ? 0 : 1;
    });
  }

  private centreOf(cell: number): Point {
    const column = cell % this.columns;
    return { x: this.world.bounds.minX + (column + 0.5) * CELL, z: this.world.bounds.minZ + ((cell - column) / this.columns + 0.5) * CELL };
  }

  private cellAt(x: number, z: number): number {
    const column = Math.floor((x - this.world.bounds.minX) / CELL);
    const row = Math.floor((z - this.world.bounds.minZ) / CELL);
    return column < 0 || row < 0 || column >= this.columns || row >= this.rows ? -1 : row * this.columns + column;
  }

  isPassable(x: number, z: number): boolean {
    return this.free[this.cellAt(x, z)] === 1;
  }

  isLineFree(a: Point, b: Point): boolean {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
    for (let i = 0; i <= steps; i += 1) if (!this.isPassable(a.x + ((b.x - a.x) * i) / (steps || 1), a.z + ((b.z - a.z) * i) / (steps || 1))) return false;
    return true;
  }

  /** Pushes a body out of walls and furniture. */
  keepOutOfSolids(x: number, z: number): Point {
    return resolveCircle(this.world, x, z, BODY_RADIUS, FLOOR_Y, 0.3);
  }

  private nearestFree({ x, z }: Point): number {
    let best = -1;
    let bestDistance = 1;
    this.free.forEach((free, cell) => {
      if (!free) return;
      const centre = this.centreOf(cell);
      const distance = Math.hypot(centre.x - x, centre.z - z);
      if (distance < bestDistance) [best, bestDistance] = [cell, distance];
    });
    return best;
  }

  /** The corners of the shortest way between two points, the goal included; null when there is none. */
  path(from: Point, to: Point): Point[] | null {
    const start = this.nearestFree(from);
    const goal = this.nearestFree(to);
    if (start < 0 || goal < 0) return null;
    const cost = new Float32Array(this.free.length).fill(Infinity);
    const previous = new Int32Array(this.free.length).fill(-1);
    // Rooms are small (some 4,000 cells): settling cells out of order and again is quicker than a heap.
    const queue = [goal];
    cost[goal] = 0;
    for (let i = 0; i < queue.length; i += 1) {
      const cell = queue[i]!;
      const column = cell % this.columns;
      for (const [dx, dz] of STEPS) {
        const next = cell + dz * this.columns + dx;
        if (column + dx < 0 || column + dx >= this.columns || this.free[next] !== 1) continue;
        // Not diagonally past a corner.
        if (dx && dz && (!this.free[cell + dx] || !this.free[cell + dz * this.columns])) continue;
        const total = cost[cell]! + Math.hypot(dx, dz);
        if (total >= cost[next]! - 1e-4) continue;
        cost[next] = total;
        previous[next] = cell;
        queue.push(next);
      }
    }
    if (cost[start] === Infinity) return null;
    const cells: Point[] = [];
    for (let cell = start; cell >= 0; cell = previous[cell]!) cells.push(this.centreOf(cell));
    const corners: Point[] = [];
    let at = cells[0]!;
    for (let i = 1; i < cells.length; i += 1) {
      if (this.isLineFree(at, cells[i]!)) continue;
      at = cells[i - 1]!;
      corners.push(at);
    }
    corners.push(cells.at(-1)!);
    return corners;
  }
}
