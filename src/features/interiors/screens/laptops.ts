import { at } from "../plans/layout";
import type { InteriorPlan, Screen } from "../types";

/** The glass of the laptop model: its middle, size and lean. */
const LAPTOP = { y: 0.1262, z: -0.104, width: 0.324, height: 0.181, tilt: 24.2 } as const;

/** The screens of a room's laptops, which follow from where the laptops stand. */
export function laptopScreens(plan: InteriorPlan): Screen[] {
  return plan.furniture
    .filter((p) => p.piece === "laptop")
    .map(({ x, y = 0, z, rot = 0, scale = 1 }, i) => ({
      tile: plan.laptopTiles[i % plan.laptopTiles.length]!,
      ...at(x, z, rot, 0, LAPTOP.z * scale),
      y: y + LAPTOP.y * scale,
      rot,
      tilt: LAPTOP.tilt,
      width: LAPTOP.width * scale,
      height: LAPTOP.height * scale,
      lit: true,
      computer: true,
    }));
}
