import { isInsideBounds, type DistrictBounds } from "../config/districts";

export type AreaId = "central-park" | "residential" | "mirror-lake" | "waterfront" | "business" | "shopping" | "suburb";

export interface Area {
  id: AreaId;
  bounds: Extract<DistrictBounds, { kind: "rect" }>;
  accent: "blue" | "violet" | "green" | "warm";
  /** Where fast travel puts the player, and the heading (radians, 0 = +Z). */
  entry: readonly [number, number];
  entryYaw: number;
}

const rect = (minX: number, maxX: number, minZ: number, maxZ: number) => ({ kind: "rect", minX, maxX, minZ, maxZ }) as const;

/** The new parts of the city, between the roads of plan.ts. They never overlap each other or the old districts. */
export const AREAS: Record<AreaId, Area> = {
  "central-park": { id: "central-park", bounds: rect(-421, -199, 9, 304), accent: "green", entry: [-216, 96], entryYaw: -Math.PI / 2 },
  residential: { id: "residential", bounds: rect(-421, -9, -421, -199), accent: "warm", entry: [-302, -283], entryYaw: Math.PI },
  "mirror-lake": { id: "mirror-lake", bounds: rect(9, 228, -421, -199), accent: "green", entry: [112, -210], entryYaw: Math.PI },
  waterfront: { id: "waterfront", bounds: rect(228, 350, -421, 421), accent: "blue", entry: [246, 14], entryYaw: 0 },
  business: { id: "business", bounds: rect(350, 471, -421, 421), accent: "violet", entry: [404.8, 12], entryYaw: 0 },
  shopping: { id: "shopping", bounds: rect(-114, 228, 199, 421), accent: "warm", entry: [60, 232], entryYaw: 0 },
  suburb: { id: "suburb", bounds: rect(-421, -126, 316, 421), accent: "green", entry: [-250, 321], entryYaw: 0 },
};
export const AREA_ORDER: readonly AreaId[] = ["central-park", "residential", "mirror-lake", "waterfront", "business", "shopping", "suburb"];

/** West part of the residential quarter beside the old city: same quarter, second rectangle. */
const RESIDENTIAL_WEST = rect(-421, -199, -199, -9);

export function areaAt(x: number, z: number): AreaId | null {
  if (isInsideBounds(RESIDENTIAL_WEST, x, z)) return "residential";
  return AREA_ORDER.find((id) => isInsideBounds(AREAS[id].bounds, x, z)) ?? null;
}
export const areaRects = (id: AreaId) => (id === "residential" ? [AREAS[id].bounds, RESIDENTIAL_WEST] : [AREAS[id].bounds]);
/** Where the map writes an area's name: its middle, or where the long riverside quarters leave room. */
export function areaLabelAt(id: AreaId): readonly [number, number] {
  const { bounds: b } = AREAS[id];
  return [(b.minX + b.maxX) / 2, id === "waterfront" ? 190 : id === "business" ? -90 : (b.minZ + b.maxZ) / 2];
}
