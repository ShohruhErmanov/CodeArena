import type { Route } from "./route";

/** Metres of the route around the last known place that are searched first. */
const BACK = 25;
const AHEAD = 70;

export interface Progress {
  /** Metres along the route, and metres beside it. */
  along: number;
  off: number;
}

/** Where on a route somebody is. Looks near the last place first, so a route that crosses itself does not confuse it. */
export class Follower {
  readonly route: Route;
  private progress = 0;

  constructor(route: Route) {
    this.route = route;
  }

  update(x: number, z: number, lost: number): Progress {
    const near = this.nearest(x, z, this.progress - BACK, this.progress + AHEAD);
    const found = near.off <= lost ? near : this.nearest(x, z, 0, Infinity);
    if (found.off <= lost) this.progress = found.along;
    return found;
  }

  private nearest(x: number, z: number, from: number, to: number): Progress {
    const { points, along } = this.route;
    let best: Progress = { along: this.progress, off: Infinity };
    for (let i = 1; i < points.length; i += 1) {
      if (along[i]! < from || along[i - 1]! > to) continue;
      const [ax, az] = points[i - 1]!;
      const [bx, bz] = points[i]!;
      const length = along[i]! - along[i - 1]!;
      const t = length > 0 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / length ** 2)) : 0;
      const off = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z);
      if (off < best.off) best = { along: along[i - 1]! + length * t, off };
    }
    return best;
  }
}
