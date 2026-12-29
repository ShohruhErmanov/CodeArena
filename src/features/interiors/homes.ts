import { useOwnedHomes, type HomeItem } from "./ownedHomes";
import { INTERIORS, isHome } from "./plans";
import { furnished } from "./plans/furnished";
import type { HomeId, InteriorId, InteriorPlan } from "./types";

/** The last look of each home: the same furniture gives the same plan object, and so the same collision world. */
const looks = new Map<HomeId, { items: readonly HomeItem[]; plan: InteriorPlan }>();

/** The room as it is now. Furniture moves with its owner, so it stands in the home they live in. */
export function planOf(id: InteriorId, { current, items } = useOwnedHomes.getState()): InteriorPlan {
  if (!isHome(id) || id !== current) return INTERIORS[id];
  const known = looks.get(id);
  if (known?.items === items) return known.plan;
  const plan = furnished(INTERIORS[id], items);
  const same = known && known.plan.look === plan.look ? known.plan : plan;
  looks.set(id, { items, plan: same });
  return same;
}
export const usePlan = (id: InteriorId): InteriorPlan => useOwnedHomes((s) => planOf(id, s));
