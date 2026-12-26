import type { VehicleBrand } from "@/features/garage/api";

/**
 * Where the car dealerships stand: free ground of the business quarter, of the gallery quarter and beside the ring road
 * west of it, on which the layout of the open world had put no building. Only numbers: plan.ts levels the ground here, terrain.ts paves it.
 */
export type DealershipId = "mercedes-dealership" | "bmw-dealership" | "chevrolet-dealership";
/** Whose building it is: names its pieces, plan and rooms. */
export type DealerMaker = "mercedes" | "bmw" | "chevrolet";

export interface Lot {
  id: DealershipId;
  maker: DealerMaker;
  /** What it sells, as the API names it. */
  brand: VehicleBrand;
  /** Middle of the plot, and the direction in which its front looks (0 = +Z): towards the road. */
  x: number;
  z: number;
  yaw: number;
  /** Half of its width along the road, and half of its depth. */
  hx: number;
  hz: number;
  /** Way in from the road: half its width, metres to the pavement, and metres to the carriageway. */
  drive: { half: number; paved: number; toRoad: number };
}

export const LOTS: readonly Lot[] = [
  { id: "mercedes-dealership", maker: "mercedes", brand: "MERCEDES_BENZ", x: 378, z: -325, yaw: Math.PI / 2, hx: 18, hz: 24, drive: { half: 4.5, paved: 2.2, toRoad: 4.4 } },
  { id: "bmw-dealership", maker: "bmw", brand: "BMW", x: 42, z: 383, yaw: 0, hx: 20, hz: 30, drive: { half: 4.5, paved: 8, toRoad: 11.5 } },
  { id: "chevrolet-dealership", maker: "chevrolet", brand: "CHEVROLET", x: -161, z: 238, yaw: Math.PI / 2, hx: 20, hz: 30, drive: { half: 4.5, paved: 4, toRoad: 8 } },
];
export const lotOf = (id: DealershipId): Lot => LOTS.find((l) => l.id === id)!;

/** From the plot's own axes (u to the side, v towards the road) to the world. Lots stand square to the axes. */
export function lotPoint({ x, z, yaw }: Lot, u: number, v: number): [number, number] {
  const [sin, cos] = [Math.round(Math.sin(yaw)), Math.round(Math.cos(yaw))];
  return [x + u * cos + v * sin, z - u * sin + v * cos];
}
/** From the world to the plot's own axes. */
export function lotAxes({ x, z, yaw }: Lot, px: number, pz: number): [number, number] {
  const [sin, cos] = [Math.round(Math.sin(yaw)), Math.round(Math.cos(yaw))];
  return [(px - x) * cos - (pz - z) * sin, (px - x) * sin + (pz - z) * cos];
}

/** The paved plot at a point, its way in included. */
export function lotAt(x: number, z: number): Lot | null {
  return LOTS.find((lot) => {
    const [u, v] = lotAxes(lot, x, z);
    return Math.abs(u) <= lot.hx && v >= -lot.hz && v <= (Math.abs(u) <= lot.drive.half ? lot.hz + lot.drive.paved : lot.hz);
  }) ?? null;
}

/** On a plot or its way in as far as the carriageway, `room` metres around them included: nothing else may stand here. */
export function keepsClear(x: number, z: number, room = 1): boolean {
  return LOTS.some((lot) => {
    const [u, v] = lotAxes(lot, x, z);
    return v >= -lot.hz - room && ((Math.abs(u) <= lot.hx + room && v <= lot.hz + room) || (Math.abs(u) <= lot.drive.half + room && v <= lot.hz + lot.drive.toRoad + 0.8));
  });
}

/** The level ground under the plots, a little wider so that no slope comes through the paving. */
export const LOT_PADS = LOTS.map((lot) => {
  const turned = Math.round(Math.sin(lot.yaw)) !== 0;
  return { x: lot.x, z: lot.z, hx: (turned ? lot.hz : lot.hx) + 2, hz: (turned ? lot.hx : lot.hz) + 2 };
});
