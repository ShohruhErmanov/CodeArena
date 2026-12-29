import { HOMES, UPKEEP, type Home } from "../../../config/homes.js";

/** The home whose upkeep counts: the dearest one owned. Null when only the free one is. */
export function upkeepHome(owned: readonly string[]): Home | null {
  const homes = HOMES.filter((h) => h.upkeep > 0 && owned.includes(h.code));
  return homes.reduce<Home | null>((most, h) => (most && most.upkeep >= h.upkeep ? most : h), null);
}

/** What is kept back from a payslip of this size: never more than the share, so something is always paid out. */
export const upkeepOf = ({ upkeep }: Home, earned: number): number => Math.min(upkeep, Math.floor((earned * UPKEEP.maxPercent) / 100));
