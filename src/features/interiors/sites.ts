import { getBuilding } from "@/features/world/config/buildings";
import type { InteriorId } from "./types";

/** Where a building with a walkable room stands, and its footprint (x by z), metres. */
export interface Site {
  center: readonly [number, number];
  size: readonly [number, number];
}

/**
 * The starter home is a town house that was already in the residential area. Its numbers are written here, so that a room
 * does not need the layout of the open world; interiors.test.ts compares them with it.
 */
export const HOME_BLOCK = "open-block-60";
const HOME: Site = { center: [-45.35, -210.23], size: [11.79, 8.63] };

export function siteOf(id: InteriorId): Site {
  if (id === "starter-home") return HOME;
  const { center, size } = getBuilding(id);
  return { center, size: [size[0], size[1]] };
}
