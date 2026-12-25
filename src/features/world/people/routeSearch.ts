/** The search for the ways of the pedestrians, on plain arrays and without the city's layout, so that a worker can run it. */

/** Side of a cell of the walk map, metres, and how many there are on a side of the city. */
export const CELL = 0.5;
export const SIZE = 300 / CELL;

/** Kinds of ground. Nothing can stand on SOLID. */
export const SOLID = 0;
/** Grass and bare ground: good for one step aside, not for a way. */
export const OPEN = 1;
export const ROAD = 2;
/** A strip of grass beside the narrow pavements of the side streets, to get around the lamps that stand on them. */
export const VERGE = 3;
/** Where pedestrians cross a road. From VERGE on, a kind can be part of a way. */
export const CROSSING = 4;
export const PAVEMENT = 5;

/** The eight neighbours of a cell: straight ones first. Index = the value stored in a route. */
export const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
export const ARRIVED = 254;
export const UNREACHABLE = 255;

/** The way to one place from everywhere: for each walkable cell the step that leads closer. */
export type Route = Uint8Array;

export interface RouteGrid {
  kinds: Uint8Array;
  /** Cells to the nearest one that is not for walking, up to 20. */
  room: Uint8Array;
  /** For each cell of the map its number among the walkable ones, or -1. */
  numbers: Int32Array;
  walkable: number;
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

/** The way to a cell from every other one. Takes about ten milliseconds. */
export function searchRoute({ kinds, room, numbers, walkable }: RouteGrid, goal: number): Route {
  const route = new Uint8Array(walkable).fill(UNREACHABLE);
  // 64 bits, like the sums compared with it: rounded values would queue the same cell for ever.
  const costs = new Float64Array(SIZE * SIZE).fill(Infinity);
  const queue = new Queue();
  costs[goal] = 0;
  route[numbers[goal]!] = ARRIVED;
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
      const kind = kinds[next]!;
      if (kind < VERGE) continue;
      if (i > 3 && (kinds[row * SIZE + c]! < VERGE || kinds[r * SIZE + column]! < VERGE)) continue;
      // The middle of the pavement is cheaper than its edge, and nobody crosses a road without a reason.
      const free = room[next]!;
      const effort = (free <= 1 ? 2 : free === 2 ? 1.25 : 1) * (kind === PAVEMENT ? 1 : 2);
      const total = cost + (i > 3 ? Math.SQRT2 : 1) * effort;
      if (total >= costs[next]!) continue;
      costs[next] = total;
      route[numbers[next]!] = i;
      queue.push(next, total);
    }
  }
  return route;
}
