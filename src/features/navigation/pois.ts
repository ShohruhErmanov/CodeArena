import type { LucideIcon } from "lucide-react";
import { AREA_LOCATIONS, LOCATIONS } from "@/features/locations/registry/locations";
import { DISTRICTS } from "@/features/world/config/districts";
import { AREA_ICONS, PLACE_ICONS } from "@/features/world/map/places";
import { AREA_ORDER, areaLabelAt } from "@/features/world/openworld/areas";

export interface Poi {
  id: string;
  x: number;
  z: number;
  accent: "blue" | "violet" | "green";
  Icon: LucideIcon;
}

/**
 * What the mini-map marks: every registered place at its door and every part of the open world. A place that is added to the
 * registry appears here by itself.
 */
export const POIS: readonly Poi[] = [
  ...AREA_ORDER.map((id): Poi => {
    const [x, z] = areaLabelAt(id);
    return { id, x, z, accent: "green", Icon: AREA_ICONS[id] };
  }),
  ...LOCATIONS.map((l): Poi => {
    const { accent } = DISTRICTS[l.districtId];
    return { id: l.id, x: l.point[0], z: l.point[1], accent: accent === "violet" || accent === "green" ? accent : "blue", Icon: PLACE_ICONS[l.panel] };
  }),
  ...AREA_LOCATIONS.map((l): Poi => ({ id: l.id, x: l.point[0], z: l.point[1], accent: "green", Icon: PLACE_ICONS[l.panel] })),
];
export const ACCENT_COLORS = { blue: "#3d8bff", violet: "#8b5cf6", green: "#34d399" } as const;
