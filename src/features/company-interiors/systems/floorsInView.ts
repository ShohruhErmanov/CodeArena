import type { QualityTier } from "@/features/world/config/quality";
import { useInteriorStore } from "../store";
import { floorAtHeight, inRect, stairHole } from "./interiorPlan";
import { inCab, type InteriorSession } from "./interiorState";

/** Floors whose furniture and staff are worth drawing: what shows through the glass, or the visitor's own surroundings. */
export function visibleFloors(session: InteriorSession, c: { x: number; y: number; z: number }, tier: QualityTier): readonly string[] {
  const { layout, origin } = session.plan;
  const ids = layout.floors.map((f) => f.id);
  if (useInteriorStore.getState().phase !== "inside") return ids.slice(0, tier === "low" ? 1 : (layout.seen ?? 1));
  // On the stairs and in the lift one looks into the next floor.
  if (inCab(session, c.x, c.z)) return ids;
  const here = ids.indexOf(floorAtHeight(layout, c.y).id);
  const stairs = stairHole(layout);
  const onStairs = stairs !== null && inRect(stairs, c.x - origin[0], c.z - origin[1], 0.8);
  // Through an opening in a floor one sees the storey below, and from below the one above.
  const open = (i: number) => (layout.floors[i]?.voids?.length ?? 0) > 0;
  let low = here;
  let high = here;
  while (open(low)) low -= 1;
  while (open(high + 1)) high += 1;
  if (onStairs) [low, high] = [Math.min(low, here - 1), Math.max(high, here + 1)];
  return ids.filter((_, i) => i >= low && i <= high);
}
