import type { Collider, WalkableRect } from "@/features/character/physics/collision";
import { sizeOf, type DecorItem, type DecorPiece } from "../decor";
import { openGroundAt } from "../terrain";
import { INSIDE, KIT_SIZES, type Inside, type Rect } from "./interior";
import { LOTS, lotPoint, type DealerMaker, type DealershipId, type Lot } from "./lots";
import SIZES from "./sizes.json";

/**
 * What stands on the plots of the dealerships. Buildings, cars and logos come from dealerships.glb (Chevrolet:
 * dealership-chevrolet.glb), everything green
 * and every lamp from the decoration of the open world.
 */
export type ShowPiece = keyof typeof SIZES;
export const CAR_PIECES = ["bmw-x5", "bmw-m2", "bmw-m3-e36", "mercedes-amg-gt", "mercedes-300-sl", "mercedes-g-class", "chevrolet-damas", "chevrolet-cobalt", "chevrolet-onix", "chevrolet-equinox", "chevrolet-traverse"] as const;
export type CarPiece = (typeof CAR_PIECES)[number];
const CARS: ReadonlySet<string> = new Set(CAR_PIECES);
export const isCar = (piece: ShowPiece): piece is CarPiece => CARS.has(piece);
export const showSize = (piece: ShowPiece) => SIZES[piece].size as unknown as readonly [number, number, number];

export interface ShowItem {
  piece: ShowPiece;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  /** Colour of a car's paint. */
  paint?: string;
  /** Cars on show belong to the dealer: they are no vehicles of the runtime, so nothing can open, enter or drive them. */
  owner?: "dealership";
}
/** A raised slab: a bed or the stand of a car. Middle, half sizes along the world's axes, bottom and top. */
export interface Stand {
  x: number;
  z: number;
  hx: number;
  hz: number;
  foot: number;
  top: number;
  kind: "bed" | "stand";
}
/** A painted line on the ground between two points. */
export type Line = readonly [readonly [number, number], readonly [number, number]];

export interface Site {
  lot: Lot;
  /** The file its building and cars come from. */
  asset: "dealerships" | "dealershipChevrolet";
  building: { x: number; z: number; width: number; depth: number };
  items: ShowItem[];
  decor: DecorItem[];
  stands: Stand[];
  lines: Line[];
  colliders: Collider[];
  /** Number of parking places. */
  places: number;
  /** Floors above the paving: the slab of the building and the showroom. */
  floors: WalkableRect[];
  /** The showroom: what is in it, the height its measures count from, and from its axes to the world. */
  inside: Inside;
  level: number;
  inWorld: (x: number, z: number) => [number, number];
  /** Parking places nobody stands in: middle, and the heading in which a car drives straight off. */
  free: { x: number; z: number; yaw: number }[];
  /** In front of the entrance. */
  door: readonly [number, number];
}

const HALF_PI = Math.PI / 2;
const BAY = { width: 2.8, depth: 5.2 } as const;
const STAND = 0.22;
/** Of a model's width, both mirrors together: they hang over the line and leave room to a neighbour's door. */
const MIRRORS = 0.24;

type Paint = readonly [CarPiece, string];
type LogoPiece = "logo-bmw" | "logo-star" | "logo-mercedes" | "logo-chevrolet" | "logo-uzauto";
interface SitePlan {
  /** Distance of the building's middle from the middle of the plot, along v. */
  back: number;
  door: readonly [u: number, v: number];
  /** Cars on the stands outside: place, turn (degrees from the road) and paint. */
  outside: readonly (readonly [u: number, v: number, turn: number, Paint])[];
  /** First parking place, number at each side and number in each half of the middle row. */
  parking: { from: number; sides: number; middleFrom: number; middle: number };
  /** The dealer's stock, place by place: first the sides, then the middle row. Only cars of the brand, never the plain cars of the decoration. */
  parked: readonly (Paint | null)[];
  /** Logos: height, size (width in metres) and place on the building. */
  logos: readonly (readonly [piece: LogoPiece, u: number, y: number, v: number, size: number])[];
  /** Logos on both sides of the sign post, and where it stands. */
  pylon: { u: number; logos: readonly (readonly [piece: LogoPiece, y: number, size: number])[] };
  trees: readonly DecorPiece[];
}

const PLANS: Record<DealershipId, SitePlan> = {
  "mercedes-dealership": {
    back: -12,
    door: [9.25, 0.6],
    outside: [[-3.2, 4.9, 34, ["mercedes-g-class", "#0e1013"]], [-10.6, 4.9, 34, ["mercedes-300-sl", "#b9bfc6"]], [3.6, 4.9, 34, ["mercedes-amg-gt", "#c99a12"]]],
    parking: { from: 9.2, sides: 4, middleFrom: 10.4, middle: 3 },
    parked: [
      ["mercedes-amg-gt", "#c9ced3"], null, ["mercedes-g-class", "#e9edf1"], null, null, ["mercedes-300-sl", "#7a0f18"], null, ["mercedes-amg-gt", "#0e1013"],
      null, ["mercedes-g-class", "#8b9299"], null, ["mercedes-300-sl", "#e9edf1"], null, null,
    ],
    logos: [["logo-star", -8, 3.3, 5.32, 2.7], ["logo-mercedes", 0, 7.18, 10.5, 9]],
    pylon: { u: -10.5, logos: [["logo-star", 7.05, 2.3], ["logo-mercedes", 4.95, 2.9]] },
    trees: ["tree-fir", "tree-fir"],
  },
  "bmw-dealership": {
    back: -16,
    door: [-10, -1.4],
    outside: [[1.4, 1.2, -34, ["bmw-m2", "#14161a"]], [9.4, 1.2, -34, ["bmw-x5", "#0d56a8"]]],
    parking: { from: 7, sides: 7, middleFrom: 9.4, middle: 5 },
    parked: [
      ["bmw-x5", "#8b9299"], null, ["bmw-m3-e36", "#14161a"], null, ["bmw-x5", "#e9edf1"], null, ["bmw-m2", "#c9ced3"], null, ["bmw-x5", "#14161a"], null, null, ["bmw-m3-e36", "#b3131b"],
      null, ["bmw-m2", "#1f7fd1"], null, ["bmw-x5", "#0d56a8"], null, ["bmw-m2", "#b3131b"], null, ["bmw-m3-e36", "#e4e7ea"], null, null, ["bmw-m3-e36", "#1f7fd1"], null,
    ],
    logos: [["logo-bmw", -10, 10.6, 11.78, 3.1]],
    pylon: { u: 10.5, logos: [["logo-bmw", 5.55, 2.3]] },
    trees: ["tree-round", "tree-birch"],
  },
  "chevrolet-dealership": {
    back: -16,
    door: [10, -1.4],
    outside: [[-1.4, 1.2, 34, ["chevrolet-damas", "#e9edf1"]], [-9.4, 1.2, 34, ["chevrolet-traverse", "#7a0f18"]]],
    parking: { from: 7, sides: 7, middleFrom: 9.4, middle: 5 },
    parked: [
      null, ["chevrolet-onix", "#e9edf1"], null, ["chevrolet-cobalt", "#8b9299"], null, null, ["chevrolet-equinox", "#14161a"], null, ["chevrolet-cobalt", "#e4e7ea"], null, null, ["chevrolet-damas", "#e4e7ea"],
      null, null, ["chevrolet-traverse", "#8b9299"], null, null, ["chevrolet-cobalt", "#b3131b"], null, ["chevrolet-onix", "#0d56a8"], null, null, ["chevrolet-equinox", "#e9edf1"], null,
    ],
    logos: [["logo-chevrolet", 10, 11.1, 11.78, 6.4], ["logo-uzauto", 10, 9.9, 11.78, 5.2]],
    pylon: { u: -10.5, logos: [["logo-chevrolet", 6.3, 2.7], ["logo-uzauto", 5.6, 2.5]] },
    trees: ["tree-birch", "tree-round"],
  },
};

const ASSET: Record<DealerMaker, Site["asset"]> = { mercedes: "dealerships", bmw: "dealerships", chevrolet: "dealershipChevrolet" };

function laySite(lot: Lot): Site {
  const plan = PLANS[lot.id];
  const ground = (u: number, v: number) => openGroundAt(...lotPoint(lot, u, v));
  const { maker } = lot;
  const site: Site = { lot, asset: ASSET[maker], building: { x: 0, z: 0, width: 0, depth: 0 }, items: [], decor: [], stands: [], lines: [], colliders: [], floors: [], inside: INSIDE[maker], level: ground(0, plan.back), inWorld: (x, z) => lotPoint(lot, x, plan.back + z), free: [], places: 0, door: lotPoint(lot, ...plan.door) };
  const turned = Math.round(Math.sin(lot.yaw)) !== 0;

  /** A box along the world's axes around a rectangle of the plot. */
  const box = (u: number, v: number, hu: number, hv: number) => {
    const [x, z] = lotPoint(lot, u, v);
    return { x, z, hx: turned ? hv : hu, hz: turned ? hu : hv };
  };
  const solid = (name: string, u: number, v: number, hu: number, hv: number, top: number, seeThrough = false) => {
    const { x, z, hx, hz } = box(u, v, hu, hv);
    site.colliders.push({ kind: "box", id: `${lot.id}-${name}`, minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, height: top, ...(seeThrough ? { seeThrough } : {}) });
  };
  const show = (piece: ShowPiece, u: number, y: number, v: number, turn = 0, more: Partial<ShowItem> = {}) => {
    const [x, z] = lotPoint(lot, u, v);
    site.items.push({ piece, x, y, z, yaw: lot.yaw + turn, scale: 1, ...(isCar(piece) ? { owner: "dealership" as const } : {}), ...more });
  };
  const green = (piece: DecorPiece, u: number, v: number, turn = 0, scale = 1, lift = 0) => {
    const [x, z] = lotPoint(lot, u, v);
    site.decor.push({ piece, x, y: ground(u, v) + lift, z, yaw: lot.yaw + turn, scale });
  };
  /** A car that stands at any angle blocks the round of its middle and of both its ends. */
  const carSolid = (name: string, u: number, v: number, turn: number, [w, h, d]: readonly [number, number, number], y: number) => {
    for (const end of [-1, 0, 1]) {
      const out = (d / 2 - w / 2) * end;
      const [x, z] = lotPoint(lot, u + Math.sin(turn) * out, v + Math.cos(turn) * out);
      site.colliders.push({ kind: "cylinder", id: `${lot.id}-${name}-${end}`, x, z, radius: w / 2, height: y + h, seeThrough: true });
    }
  };

  // ── The building ───────────────────────────────────────────────────────────────────────────────
  const shell = SIZES[`showroom-${maker}`];
  const { level, inside } = site;
  const [bu, bv] = [(shell.x[0]! + shell.x[1]!) / 2, plan.back + (shell.z[0]! + shell.z[1]!) / 2];
  const [hu, hv] = [(shell.x[1]! - shell.x[0]!) / 2, (shell.z[1]! - shell.z[0]!) / 2];
  show(`showroom-${maker}`, 0, level, plan.back);
  const rect = ([minX, maxX, minZ, maxZ]: Rect) => [(minX + maxX) / 2, plan.back + (minZ + maxZ) / 2, (maxX - minX) / 2, (maxZ - minZ) / 2] as const;
  inside.walls.forEach((wall, i) => solid(`wall-${i}`, ...rect(wall), level + shell.height));
  inside.glass.forEach((pane, i) => solid(`glass-${i}`, ...rect(pane), level + shell.height));
  for (const { rect: area, top } of [inside.slab, { rect: inside.room, top: inside.floor }]) {
    const { x, z, hx, hz } = box(...rect(area));
    site.floors.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, height: level + top });
  }
  // The camera stays in the room with the player: on this side of the doorway as well, and under the ceiling.
  const doorway = box(inside.door.x, plan.back + inside.door.z, 1.25, 0.06);
  site.colliders.push({ kind: "box", id: `${lot.id}-doorway`, minX: doorway.x - doorway.hx, maxX: doorway.x + doorway.hx, minZ: doorway.z - doorway.hz, maxZ: doorway.z + doorway.hz, height: level + shell.height, passable: true });
  const roof = box(...rect(inside.room));
  site.colliders.push({ kind: "box", id: `${lot.id}-ceiling`, minX: roof.x - roof.hx, maxX: roof.x + roof.hx, minZ: roof.z - roof.hz, maxZ: roof.z + roof.hz, minY: level + inside.ceiling, height: level + shell.height, passable: true });
  const outline = box(bu, bv, hu, hv);
  site.building = { x: outline.x, z: outline.z, width: outline.hx * 2, depth: outline.hz * 2 };
  for (const [piece, u, y, v, size] of plan.logos) show(piece, u, level + y, plan.back + v, 0, { scale: size });
  const floor = level + inside.floor;
  inside.cars.forEach(({ piece, paint, x, z, turn }, i) => {
    show(piece, x, floor, plan.back + z, (turn * Math.PI) / 180, { paint });
    carSolid(`inside-${i}`, x, plan.back + z, (turn * Math.PI) / 180, showSize(piece), floor);
  });
  inside.furniture.forEach(({ piece, x, z, rot = 0, y = 0 }, i) => {
    const [w, h, d] = KIT_SIZES[piece];
    // Mats and what hangs on a wall or stands on something is in nobody's way.
    if (h < 0.1 || y > 0) return;
    const [hw, hd] = rot % 180 === 0 ? [w / 2, d / 2] : rot % 90 === 0 ? [d / 2, w / 2] : [Math.max(w, d) / 2, Math.max(w, d) / 2];
    solid(`furniture-${i}`, x, plan.back + z, hw, hd, floor + h, true);
  });
  for (const { id, x, z } of inside.staff) {
    const [wx, wz] = site.inWorld(x, z);
    site.colliders.push({ kind: "cylinder", id, x: wx, z: wz, radius: 0.26, height: floor + 1.8, seeThrough: true });
  }

  // ── Cars on show ───────────────────────────────────────────────────────────────────────────────
  plan.outside.forEach(([u, v, degrees, [piece, paint]], i) => {
    const turn = (degrees * Math.PI) / 180;
    const { x, z, hx, hz } = box(u, v, 3.1, 2.7);
    const foot = ground(u, v);
    site.stands.push({ x, z, hx, hz, foot: foot - 0.3, top: foot + STAND, kind: "stand" });
    solid(`stand-${i}`, u, v, 3.1, 2.7, foot + STAND, true);
    show(piece, u, foot + STAND, v, turn, { paint });
    carSolid(`show-${i}`, u, v, turn, showSize(piece), foot + STAND);
  });

  // ── Parking ────────────────────────────────────────────────────────────────────────────────────
  const { from, sides, middleFrom, middle } = plan.parking;
  const line = (u0: number, v0: number, u1: number, v1: number) => site.lines.push([lotPoint(lot, u0, v0), lotPoint(lot, u1, v1)]);
  /** `out`: the heading of a car that can drive straight off, towards the lane. */
  const bays: { u: number; v: number; turn: number; out: number }[] = [];
  for (const side of [-1, 1]) {
    const [outer, inner] = [side * (lot.hx - 0.5), side * (lot.hx - 0.5 - BAY.depth)];
    for (let i = 0; i <= sides; i += 1) line(outer, from + i * BAY.width, inner, from + i * BAY.width);
    for (let i = 0; i < sides; i += 1) bays.push({ u: (outer + inner) / 2, v: from + (i + 0.5) * BAY.width, turn: side * HALF_PI, out: -side * HALF_PI });
  }
  line(0, middleFrom, 0, middleFrom + middle * BAY.width);
  for (let i = 0; i <= middle; i += 1) line(-BAY.depth, middleFrom + i * BAY.width, BAY.depth, middleFrom + i * BAY.width);
  for (const side of [-1, 1]) for (let i = 0; i < middle; i += 1) bays.push({ u: (side * BAY.depth) / 2, v: middleFrom + (i + 0.5) * BAY.width, turn: side * HALF_PI, out: side * HALF_PI });
  site.places = bays.length;
  bays.forEach(({ u, v, turn, out }, i) => {
    const car = plan.parked[i];
    if (!car) {
      const [x, z] = lotPoint(lot, u, v);
      site.free.push({ x, z, yaw: lot.yaw + out });
      return;
    }
    // Some drive in forwards, some backwards.
    const heading = i % 3 === 0 ? turn + Math.PI : turn;
    const [piece, paint] = car;
    const size = showSize(piece);
    show(piece, u, ground(u, v), v, heading, { paint });
    solid(`parked-${i}`, u, v, size[2] / 2, (size[0] - MIRRORS) / 2, ground(u, v) + size[1], true);
  });

  // ── Green edge towards the road, sign post, lamps ──────────────────────────────────────────────
  const edge = lot.hz - 1.1;
  const gap = lot.drive.half + 0.6;
  const lampAt = lot.hx - 0.7;
  for (const side of [-1, 1]) {
    const [middleU, half] = [(side * (gap + lot.hx - 0.4)) / 2, (lot.hx - 0.4 - gap) / 2];
    const bed = box(middleU, edge, half, 0.85);
    const foot = ground(middleU, edge);
    site.stands.push({ ...bed, foot: foot - 0.3, top: foot + 0.16, kind: "bed" });
    solid(`bed-${side}`, middleU, edge, half, 0.85, foot + 0.16, true);
    for (let u = gap + 1.3; u < lot.hx - 1.4; u += 2.5) {
      if (Math.abs(side * u - plan.pylon.u) < 2.9) continue;
      green("hedge", side * u, edge, 0, 0.8, 0.16);
      solid(`hedge-${side * Math.round(u * 10)}`, side * u, edge, sizeOf("hedge")[0] * 0.4, sizeOf("hedge")[2] * 0.4, foot + 0.16 + sizeOf("hedge")[1] * 0.8, true);
    }
    for (const u of [plan.pylon.u - 2.2, plan.pylon.u + 2.2]) if (Math.sign(u) === side) green("flower-roses", u, edge, u, 1.2, 0.16);
    // Lamps between the parking places and at the way in.
    for (const [k, [u, v]] of ([[lampAt, from - 0.7], [lampAt, from + sides * BAY.width + 0.6], [gap - 0.1, lot.hz - 2.6]] as const).entries()) {
      green("street-light", side * u, v, -side * HALF_PI);
      const [x, z] = lotPoint(lot, side * u, v);
      site.colliders.push({ kind: "cylinder", id: `${lot.id}-lamp-${side}-${k}`, x, z, radius: 0.16, height: ground(side * u, v) + 6, seeThrough: true });
    }
    const [tu, tv] = [side * (lot.hx - 1.2), 2.2];
    green(plan.trees[side < 0 ? 0 : 1]!, tu, tv, side, 0.85);
    const [x, z] = lotPoint(lot, tu, tv);
    site.colliders.push({ kind: "cylinder", id: `${lot.id}-tree-${side}`, x, z, radius: 0.3, height: ground(tu, tv) + 5, seeThrough: true });
  }
  const post = SIZES[`pylon-${maker}`];
  const postFoot = ground(plan.pylon.u, edge) + 0.1;
  show(`pylon-${maker}`, plan.pylon.u, postFoot, edge);
  solid("pylon", plan.pylon.u, edge, post.size[0]! / 2, 0.35, postFoot + post.height, true);
  for (const [piece, y, size] of plan.pylon.logos) for (const side of [1, -1]) show(piece, plan.pylon.u, postFoot + y, edge + side * (post.size[2]! / 2 + 0.04), side > 0 ? 0 : Math.PI, { scale: size });

  // ── At the entrance ────────────────────────────────────────────────────────────────────────────
  for (const [k, u] of [plan.door[0] - 3.6, plan.door[0] + 3.6].entries()) {
    green("planter-bushes", u, plan.door[1] + 0.4, 0, 1);
    solid(`planter-${k}`, u, plan.door[1] + 0.4, sizeOf("planter-bushes")[0] / 2, sizeOf("planter-bushes")[2] / 2, ground(u, plan.door[1]) + sizeOf("planter-bushes")[1], true);
  }
  return site;
}

let cached: readonly Site[] | null = null;
/** All dealerships, laid out once. */
export const dealershipSites = (): readonly Site[] => (cached ??= LOTS.map(laySite));
