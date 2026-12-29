import { INTERIORS } from "./plans";
import { toWorld } from "./room";
import type { InteriorId, InteriorPlan, Spot } from "./types";

/** A place inside where E does something, with its point in the world. */
export interface InteriorSpot {
  id: string;
  kind: Spot["kind"];
  interiorId: InteriorId;
  point: readonly [number, number];
  radius: number;
}

export const INTERIOR_SPOTS: Readonly<Record<InteriorId, readonly InteriorSpot[]>> = Object.fromEntries(Object.values(INTERIORS).map((plan) => [plan.id, spotsOf(plan)])) as Record<InteriorId, InteriorSpot[]>;

function spotsOf(plan: InteriorPlan): InteriorSpot[] {
  return plan.spots.map(({ id, kind, x, z, radius }) => ({ id, kind, interiorId: plan.id, point: toWorld(plan, x, z), radius }));
}

const BY_ID = new Map(Object.values(INTERIOR_SPOTS).flat().map((spot) => [spot.id, spot]));
export const interiorSpot = (id: string): InteriorSpot | undefined => BY_ID.get(id);
