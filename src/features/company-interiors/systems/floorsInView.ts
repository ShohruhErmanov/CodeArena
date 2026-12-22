import type { QualityTier } from "@/features/world/config/quality";
import { useInteriorStore } from "../store";
import { floorAtHeight, inRect, stairHole } from "./interiorPlan";
import { inCab, type InteriorSession } from "./interiorState";

/** Floors whose furniture and staff are worth drawing: what shows through the glass, or the visitor's own surroundings. */
export function visibleFloors(session: InteriorSession, c: { x: number; y: number; z: number }, tier: QualityTier): readonly string[] {
  const { layout, origin } = session.plan;
  const ids = layout.floors.map((f) => f.id);
  if (useInteriorStore.getState().phase !== "inside") return tier === "low" ? ids.slice(0, 1) : ids.slice(0, 2);
  // On the stairs and in the lift one looks into the next floor.
  if (inCab(session, c.x, c.z)) return ids;
  const here = ids.indexOf(floorAtHeight(layout, c.y).id);
  if (inRect(stairHole(layout), c.x - origin[0], c.z - origin[1], 0.8)) return ids.filter((_, i) => Math.abs(i - here) <= 1);
  return [ids[here]!];
}
