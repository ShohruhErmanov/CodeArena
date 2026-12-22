import type { ChallengeState } from "@/features/practice/api";
import { beaconSlots, LESSON_PLOTS, type NeighborhoodId } from "./config/layout";
import type { BuildingState, FrontendCity } from "./model";

/** Colours and picks shared by the 3D city, its signs and the 2D map. */

/** One challenge on a console. */
export interface Beacon {
  code: string;
  lesson: number;
  neighborhood: NeighborhoodId;
  state: ChallengeState;
  x: number;
  z: number;
}

/** Each lesson's first three challenges, in the API's order, on its console. */
export function beaconsOf(city: FrontendCity): Beacon[] {
  return city.buildings.flatMap((b) => {
    if (b.state === "UNKNOWN" || b.state === "CLOSED") return [];
    const slots = beaconSlots(b.plot, b.challenges.length);
    return slots.map(([x, z], i) => {
      const c = b.challenges[i]!;
      return { code: c.code, lesson: b.plot.lesson, neighborhood: b.plot.neighborhood, state: c.state, x, z };
    });
  });
}

/** Available challenges glow in their neighborhood's colour; completed ones are green; locked ones are dark. */
export const BEACON_COLORS: Record<NeighborhoodId, string> & Record<"completed" | "locked", string> = {
  html: "#38d3f2",
  css: "#a98bff",
  javascript: "#ffc53d",
  completed: "#34d399",
  locked: "#465166",
};

export function beaconColor(beacon: Pick<Beacon, "state" | "neighborhood">): string {
  if (beacon.state === "COMPLETED") return BEACON_COLORS.completed;
  if (beacon.state === "LOCKED") return BEACON_COLORS.locked;
  return BEACON_COLORS[beacon.neighborhood];
}

/** The nearest `limit` lessons within reach of (x, z), nearest first. */
export function nearestLessons(x: number, z: number, limit: number, reach = 26): number[] {
  return LESSON_PLOTS.map((p) => ({ lesson: p.lesson, d: Math.hypot(p.x - x, p.z - z) }))
    .filter((p) => p.d <= reach)
    .sort((a, b) => a.d - b.d)
    .slice(0, limit)
    .map((p) => p.lesson);
}

/** Map colours per building state; the same meaning as the beacons in 3D. */
export const MAP_STATE_COLORS: Record<BuildingState, string> = {
  COMPLETED: "#34d399",
  OPEN: "var(--primary)",
  LOCKED: "#465166",
  CLOSED: "#2a3140",
  UNKNOWN: "#2a3140",
};

/** Wall colours of the three styles, for the plain blocks seen from afar. */
export const PROXY_COLORS: Record<NeighborhoodId, string> = { html: "#d8d4c8", css: "#cfd2e4", javascript: "#2c3442" };
