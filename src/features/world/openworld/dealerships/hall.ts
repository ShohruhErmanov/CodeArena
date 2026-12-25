import type { HallLight } from "@/three/lighting/FollowLight";
import { uNight } from "../decorBatch";
import { dealershipSites } from "./site";

/** In front of the glass one sees the hall lit as well, metres. */
const IN_FRONT = 14;

/** The ceiling light of the showroom the player is in or in front of: it matters most at night. */
export function hallAt(x: number, z: number): HallLight | null {
  const site = dealershipSites().find(({ building: b }) => Math.abs(x - b.x) < b.width / 2 + IN_FRONT && Math.abs(z - b.z) < b.depth / 2 + IN_FRONT);
  if (!site) return null;
  const [minX, maxX, minZ, maxZ] = site.inside.room;
  const [hx, hz] = site.inWorld((minX + maxX) / 2, (minZ + maxZ) / 2);
  return { x: hx, y: site.level + site.inside.ceiling - 0.5, z: hz, intensity: 6 + uNight.value * 12 };
}
