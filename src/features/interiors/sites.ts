import { getBuilding } from "@/features/world/config/buildings";
import { isHome } from "./plans";
import type { HomeId, InteriorId } from "./types";

/** Where a building with a walkable room stands, and its footprint (x by z), metres. */
export interface Site {
  center: readonly [number, number];
  size: readonly [number, number];
}

/**
 * The homes are houses that were already in the residential area. Their numbers are written here, so that a room does not
 * need the layout of the open world; interiors.test.ts compares them with it.
 */
export const HOME_SITES: Readonly<Record<HomeId, Site & { block: string }>> = {
  "starter-home": { block: "open-block-60", center: [-45.35, -210.23], size: [11.79, 8.63] },
  "improved-apartment": { block: "open-block-56", center: [-69.59, -211.33], size: [11.05, 12.46] },
  "premium-apartment": { block: "open-block-47", center: [-142.29, -211.33], size: [13.07, 11.73] },
  "luxury-home": { block: "open-block-27", center: [-263.47, -310], size: [12.93, 12.06] },
};

export function siteOf(id: InteriorId): Site {
  if (isHome(id)) return HOME_SITES[id];
  const { center, size } = getBuilding(id);
  return { center, size: [size[0], size[1]] };
}
