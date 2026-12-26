/** Metres. */
const CELL = 4;
const key = (column: number, row: number) => (column + 2048) * 4096 + row + 2048;
const cell = (value: number) => Math.floor(value / CELL);

/** Who is near whom, by squares of the ground, so that nobody is compared with the whole city. Refilled every step without new lists. */
export class NearGrid<T extends { x: number; z: number }> {
  private readonly cells = new Map<number, T[]>();
  private readonly used: T[][] = [];
  private readonly found: T[] = [];

  fill(items: Iterable<T>): void {
    for (const list of this.used) list.length = 0;
    this.used.length = 0;
    // Someone who travels far leaves empty squares behind.
    if (this.cells.size > 2000) this.cells.clear();
    for (const item of items) {
      const k = key(cell(item.x), cell(item.z));
      let list = this.cells.get(k);
      if (!list) this.cells.set(k, (list = []));
      if (list.length === 0) this.used.push(list);
      list.push(item);
    }
  }

  /** Everybody whose square touches the circle. The list is reused by the next call. */
  near(x: number, z: number, reach: number): readonly T[] {
    this.found.length = 0;
    for (let column = cell(x - reach); column <= cell(x + reach); column += 1) {
      for (let row = cell(z - reach); row <= cell(z + reach); row += 1) {
        const list = this.cells.get(key(column, row));
        if (list) for (const item of list) this.found.push(item);
      }
    }
    return this.found;
  }
}
