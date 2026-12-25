import type { RoadRules } from "@/features/world/people/roadRules";
import type { Crossing } from "../network/network";
import type { TrafficSimulation, Walker } from "../simulation/trafficSimulation";

/** Metres from the kerb in which somebody who walks towards the road counts as waiting there. */
const KERB = 0.9;
const CELL = 24;
const cell = (value: number) => Math.floor(value / CELL);
const key = (column: number, row: number) => column * 4096 + row;

/**
 * Lets people cross only with their green light, or, without lights, when no vehicle would have to brake hard. Whoever
 * is on a crossing is reported to the traffic, which gives way.
 */
export class PedestrianRules implements RoadRules {
  readonly crossings: RoadRules["crossings"];
  private readonly grid = new Map<number, Crossing[]>();

  constructor(private readonly simulation: TrafficSimulation) {
    const all = simulation.network.crossings;
    this.crossings = all
      .filter((c) => c.painted)
      .map((c) => {
        const out = c.half + 0.6;
        return { ends: [[c.x - c.ux * out, c.z - c.uz * out], [c.x + c.ux * out, c.z + c.uz * out]] as const };
      });
    for (const c of all) {
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dz = -1; dz <= 1; dz += 1) {
          const k = key(cell(c.x) + dx, cell(c.z) + dz);
          const list = this.grid.get(k);
          if (list) list.push(c);
          else this.grid.set(k, [c]);
        }
      }
    }
  }

  begin(): void {
    this.simulation.walkers.clear();
  }

  mayGoOn(x: number, z: number, vx: number, vz: number, pace: number): boolean {
    let may = true;
    for (const c of this.grid.get(key(cell(x), cell(z))) ?? []) {
      const [dx, dz] = [x - c.x, z - c.z];
      const along = dx * c.ux + dz * c.uz;
      const across = Math.abs(-dx * c.uz + dz * c.ux);
      if (across > c.depth + 0.8 || Math.abs(along) > c.half + KERB) continue;
      const speed = vx * c.ux + vz * c.uz;
      const way = Math.abs(speed) > 0.05 ? (speed > 0 ? 1 : -1) : along > 0 ? -1 : 1;
      if (Math.abs(along) < c.half - 0.1) {
        this.report(c, { along, way, waiting: false });
        continue;
      }
      // At the kerb: only somebody who really heads over the road waits, not somebody who walks past.
      if (along * way > 0 || Math.abs(speed) < 0.45 * Math.hypot(vx, vz)) continue;
      const light = this.simulation.signals.walkAt(c);
      const go = (light === null || light.may) && this.simulation.isSafeToCross(c, Math.max(0.8, pace));
      this.report(c, { along, way, waiting: !go });
      if (!go) may = false;
    }
    return may;
  }

  private report(c: Crossing, walker: Walker): void {
    const list = this.simulation.walkers.get(c.id);
    if (list) list.push(walker);
    else this.simulation.walkers.set(c.id, [walker]);
  }
}
