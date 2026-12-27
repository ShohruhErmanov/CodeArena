import { INTERIORS } from "./plans";
import { toWorld } from "./room";
import type { InteriorId, Spot } from "./types";

/** A place inside where E does something, with its point in the world. */
export interface InteriorSpot {
  id: string;
  kind: Spot["kind"];
  interiorId: InteriorId;
  point: readonly [number, number];
  radius: number;
}

export const INTERIOR_SPOTS: Readonly<Record<InteriorId, readonly InteriorSpot[]>> = {
  "nodejs-building": spotsOf("nodejs-building"),
  "expressjs-building": spotsOf("expressjs-building"),
  "starter-home": spotsOf("starter-home"),
};

function spotsOf(interiorId: InteriorId): InteriorSpot[] {
  const plan = INTERIORS[interiorId];
  return plan.spots.map(({ id, kind, x, z, radius }) => ({ id, kind, interiorId, point: toWorld(plan, x, z), radius }));
}

const BY_ID = new Map(Object.values(INTERIOR_SPOTS).flat().map((spot) => [spot.id, spot]));
export const interiorSpot = (id: string): InteriorSpot | undefined => BY_ID.get(id);
