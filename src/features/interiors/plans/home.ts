import type { HomePlan, Placement, Screen, Slab, SlotPlace, SurfaceStyle } from "../types";
import { at, station } from "./layout";

/** What the four homes have in common: their desk, doors, windows and paint. */

/** Pictures of the bought second monitor and of the television, from the middle of the piece: height above its foot, and size. */
export const SECOND_GLASS = { y: 0.34, z: 0.012, width: 0.33, height: 0.58 } as const;
const TV_GLASS = { y: 1.05, z: -0.004, width: 1.4, height: 0.79 } as const;

const TOP = 0.74;
const SHELF_TOP = 1.8;
export const DOOR = { width: 1.1, height: 2.15 } as const;

export const HOME_SURFACES: Readonly<Record<string, SurfaceStyle>> = {
  wall: { map: "plaster", color: "#e9e2d6", repeat: 2, reliefOnly: true },
  accent: { map: "plaster", color: "#7d9086", repeat: 2, reliefOnly: true },
  ceiling: { color: "#eeeae2", roughness: 0.95 },
  wood: { map: "wood", color: "#cbb79c", repeat: 1.6, roughness: 0.55 },
  rug: { map: "weave", color: "#b9694c", repeat: 0.5, roughness: 1 },
  mat: { map: "weave", color: "#4c4f55", repeat: 0.3, roughness: 1 },
  stone: { map: "plaster", color: "#b9b5ac", repeat: 1.2, roughness: 0.5, reliefOnly: true },
  // Window frames and skirting: painted, not metal.
  metal: { color: "#f3f0ea", roughness: 0.5 },
  glass: { color: "#e6f0f2", roughness: 0.05, opacity: 0.14 },
  door: { map: "wood", color: "#8a6546", repeat: 1.2, roughness: 0.6 },
  handle: { color: "#b9b4aa", roughness: 0.3, metalness: 0.85 },
  rail: { color: "#3a3a3c", roughness: 0.5, metalness: 0.4 },
};
export const HOME_WALLS = { south: "wall", north: "accent", east: "wall", west: "wall", floor: "wood", ceiling: "ceiling" } as const;

/** The player's desk against a north wall, and the bookcase whose top carries the router. */
export function study(x: number, z: number, bookcase: { x: number; z: number }, chairTurn = 18): { furniture: Placement[]; screens: Screen[]; slots: Pick<HomePlan["slots"], "computer" | "monitor" | "chair"> } {
  const work = station(x, z, 0, { desk: "home-desk", chair: "home-chair", deskHeight: TOP, tiles: ["desktop"], chairTurn });
  const chair = work.furniture.find((p) => p.piece === "home-chair")!;
  const computer = { x: x + 0.98, z: z - 0.05 };
  return {
    furniture: [
      ...work.furniture,
      { piece: "desk-lamp", x: x - 0.62, y: TOP, z: z - 0.12, rot: 35 },
      { piece: "cup", x: x + 0.55, y: TOP, z: z + 0.14, rot: 40 },
      { piece: "computer", ...computer },
      { piece: "bookcase", ...bookcase },
      { piece: "router", x: bookcase.x + 0.1, y: SHELF_TOP, z: bookcase.z, rot: -12 },
    ],
    screens: work.screens,
    slots: {
      computer: { ...computer, instead: "computer" },
      monitor: { x: x + 0.6, y: TOP, z: z - 0.18, rot: -20 },
      chair: { x: chair.x, z: chair.z, rot: chair.rot, instead: "home-chair" },
    },
  };
}

/** A television with its picture. */
export function television(x: number, z: number, rot: number): { furniture: Placement[]; screens: Screen[] } {
  const { y, width, height } = TV_GLASS;
  return { furniture: [{ piece: "television", x, z, rot }], screens: [{ tile: "television", ...at(x, z, rot, 0, TV_GLASS.z), y, rot, width, height, lit: true }] };
}

/** A table with a chair at each of its four places; the table's long side runs along x. */
export function dining(x: number, z: number): Placement[] {
  const seats = [[-0.42, -0.68, 0], [0.42, -0.68, 6], [-0.42, 0.7, 184], [0.42, 0.72, 176]] as const;
  return [{ piece: "dining-table", x, z }, ...seats.map(([dx, dz, rot]) => ({ piece: "dining-chair", x: x + dx, z: z + dz, rot }))];
}

/** Machine on the worktop of a kitchen that is turned `rot`, `along` metres from its middle. */
export const onWorktop = (kitchen: { x: number; z: number; rot: number }, along: number): SlotPlace => ({ ...at(kitchen.x, kitchen.z, kitchen.rot, along, -0.06), y: 0.915, rot: kitchen.rot });

/** A wooden front door in the opening of the south wall, with its handle and the mat in front of it. */
export function frontDoor(x: number, wall: number): { slabs: Slab[]; mat: HomePlan["floors"][number] } {
  return {
    slabs: [
      { surface: "door", min: [x - DOOR.width / 2 + 0.05, 0.02, wall + 0.01], max: [x + DOOR.width / 2 - 0.05, DOOR.height - 0.05, wall + 0.06] },
      { surface: "handle", min: [x - 0.42, 0.98, wall - 0.04], max: [x - 0.3, 1.01, wall + 0.01] },
    ],
    mat: { surface: "mat", minX: x - 0.42, maxX: x + 0.42, minZ: wall - 0.7, maxZ: wall - 0.12 },
  };
}

/** Rail and two curtains of a window in the south wall. `scale` 1 is a panel of 1.75 m. */
export function curtains(from: number, to: number, rail: number, wall: number, scale = 1): { slab: Slab; furniture: Placement[] } {
  return {
    slab: { surface: "rail", min: [from - 0.35, rail, wall - 0.1], max: [to + 0.35, rail + 0.03, wall - 0.07] },
    furniture: [from - 0.05, to + 0.05].map((x) => ({ piece: "curtain", x, y: rail, z: wall - 0.085, scale })),
  };
}

/** A wall inside the room, from floor to ceiling. */
export const partition = (height: number, minX: number, maxX: number, minZ: number, maxZ: number): Slab => ({ surface: "wall", min: [minX, 0, minZ], max: [maxX, height, maxZ] });
