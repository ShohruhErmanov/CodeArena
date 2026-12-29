import { hangsOrLies, isHomeFurniture, pieceSize } from "../pieceSizes";
import type { HomeItem } from "../ownedHomes";
import type { HomePlan, InteriorPlan, Lamp, Placement, SlotPlace } from "../types";
import { SECOND_GLASS } from "./home";
import { at } from "./layout";

/** Room between a thing and the wall behind it, metres. */
const GAP = 0.03;
/** Where the light of a bought lamp comes from: metres in front of its foot, and above the floor. */
const LIGHT: Readonly<Record<string, { out: number; y: number }>> = { "floor-lamp": { out: 0, y: 1.75 }, "arc-lamp": { out: 0.9, y: 1.6 } };

function placed(plan: HomePlan, code: string, { x, y, z, rot = 0, against }: SlotPlace): Placement {
  if (hangsOrLies(code)) return { piece: code, x, y: y ?? 0.008, z, rot };
  const out = against ? pieceSize(plan.asset, code)![2] / 2 + GAP : 0;
  return { piece: code, ...at(x, z, rot, 0, out), ...(y !== undefined && { y }), rot };
}

/** A home with what its owner has bought: each thing in its place, instead of what stood there before. */
export function furnished(plan: HomePlan, items: readonly HomeItem[]): InteriorPlan {
  let { furniture, floors, screens, lamps }: Pick<InteriorPlan, "furniture" | "floors" | "screens" | "lamps"> = plan;
  // A thing this version of the city does not know yet is left out.
  const known = items.filter(({ code, slot }) => isHomeFurniture(code) && plan.slots[slot]);
  for (const { code, slot } of known) {
    const place = plan.slots[slot];
    const thing = placed(plan, code, place);
    furniture = [...furniture.filter((p) => p.piece !== place.instead), thing];
    if (slot === "rug") floors = floors.filter((f) => f.surface !== "rug");
    if (slot === "monitor") {
      const { y, z, width, height } = SECOND_GLASS;
      screens = [...screens, { tile: "second", ...at(thing.x, thing.z, thing.rot!, 0, z), y: thing.y! + y, rot: thing.rot!, width, height, lit: true }];
    }
    const light = LIGHT[code];
    if (light) lamps = [...lamps, { ...at(thing.x, thing.z, thing.rot!, 0, light.out), y: light.y, color: "#ffd9a6", intensity: 5, distance: 5 } satisfies Lamp];
  }
  return known.length === 0 ? plan : { ...plan, extra: "homeFurniture", furniture, floors, screens, lamps, look: known.map((i) => i.code).join() };
}
