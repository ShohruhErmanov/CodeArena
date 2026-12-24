import { Building2, CodeXml, Landmark, Timer, type LucideIcon } from "lucide-react";
import type { LocationPanelKind } from "@/features/locations/registry/locations";
import type { DistrictId } from "../config/districts";
import type { AreaId } from "../openworld/areas";

/** Something chosen on the map: a district or a registered location, by its existing id. */
export type MapPlace = { x: number; z: number } & ({ kind: "district"; id: DistrictId } | { kind: "area"; id: AreaId } | { kind: "location"; id: string });

export const PLACE_ICONS: Record<LocationPanelKind, LucideIcon> = {
  "developer-tower": Building2,
  "district-info": Landmark,
  preview: Timer,
  practice: CodeXml,
  "practice-lesson": CodeXml,
};
