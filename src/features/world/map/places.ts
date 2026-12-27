import { BriefcaseBusiness, Building2, CarFront, CodeXml, House, Landmark, ShoppingBag, Store, Timer, TreePine, Trees, Waves, type LucideIcon } from "lucide-react";
import type { LocationPanelKind } from "@/features/locations/registry/locations";
import type { DistrictId } from "../config/districts";
import type { AreaId } from "../openworld/areas";

/** Something chosen on the map: a district or a registered location, by its existing id. */
export type MapPlace = { x: number; z: number } & ({ kind: "district"; id: DistrictId } | { kind: "area"; id: AreaId } | { kind: "location"; id: string } | { kind: "vehicle"; id: string });

export const PLACE_ICONS: Record<LocationPanelKind, LucideIcon> = {
  "developer-tower": Building2,
  "district-info": Landmark,
  preview: Timer,
  practice: CodeXml,
  dealership: CarFront,
  venue: Store,
  home: House,
  "practice-lesson": CodeXml,
};

/** The parts of the open world: park, lake, river, offices, shops and homes. */
export const AREA_ICONS: Record<AreaId, LucideIcon> = {
  "central-park": Trees,
  residential: House,
  "mirror-lake": Waves,
  waterfront: Waves,
  business: BriefcaseBusiness,
  shopping: ShoppingBag,
  suburb: TreePine,
};
