import type { Look } from "@/features/world/people/look";
import type { StaffRole } from "@/features/garage/store";
import type { DealerMaker } from "./lots";
import type { CarPiece } from "./site";

/**
 * What stands inside the showrooms, in metres of the building: x to its left as seen from the road's side facing out,
 * z towards its front, turns in degrees from the front. The rooms are walked into through the sliding doors, without a
 * change of scene; the walls themselves are solid in `walls`. The furniture is the office kit of the headquarters.
 */
export type Rect = readonly [minX: number, maxX: number, minZ: number, maxZ: number];
export type KitPiece = keyof typeof KIT_SIZES;
/** Width, height and depth of the pieces used here (tests/assets checks them against the file). */
export const KIT_SIZES = {
  "reception-desk": [3.5, 1.49, 1.1], "entrance-mat": [2.5, 0.01, 1.5], rug: [3, 0.01, 2.2], "info-kiosk": [0.72, 1.59, 0.43],
  sofa: [2.24, 0.82, 0.86], armchair: [0.78, 0.77, 0.81], "coffee-table": [1.1, 0.44, 0.6], "plant-tall": [0.88, 2.02, 1.01], "planter-box": [1.75, 0.99, 0.45],
  "executive-desk": [2.1, 1.23, 0.92], "executive-chair": [0.72, 1.29, 0.73], "meeting-chair": [0.54, 0.87, 0.55], workstation: [1.67, 1.23, 0.78], "task-chair": [0.66, 1.09, 0.63],
  "wall-display": [1.9, 1.22, 0.08], "award-shelf": [1.6, 1.37, 0.35], bookshelf: [1.2, 2.1, 0.34], credenza: [1.64, 0.74, 0.45], "coffee-machine": [0.32, 0.52, 0.49],
  kitchenette: [2.42, 2.2, 0.66], "cafe-table": [0.76, 0.85, 0.76], "cafe-chair": [0.44, 0.82, 0.49], "entrance-leaf": [1.19, 2.82, 0.18],
} as const;

export interface Furniture {
  piece: KitPiece;
  x: number;
  z: number;
  rot?: number;
  y?: number;
}
export interface StaffSpec {
  id: string;
  role: StaffRole;
  x: number;
  z: number;
  /** Degrees. */
  rot: number;
  seated?: boolean;
  look: Look;
  /** Where a customer stands to talk to them. */
  talk: readonly [x: number, z: number];
}
export interface InsideCar {
  piece: CarPiece;
  paint: string;
  x: number;
  z: number;
  turn: number;
}
export interface Inside {
  floor: number;
  /** The raised slab the building stands on. */
  slab: { rect: Rect; top: number };
  room: Rect;
  ceiling: number;
  walls: readonly Rect[];
  /** Solid for the camera too, so that it stays in the room with the player. */
  glass: readonly Rect[];
  /** Leaves of the sliding door: closed at `x`, `slide` metres aside when open. The Mercedes leaf keeps its place in the building's file. */
  door: { x: number; z: number; leaves: readonly { piece: "door-mercedes" | "entrance-leaf"; x: number; z: number; turn: number; slide: number }[] };
  cars: readonly InsideCar[];
  furniture: readonly Furniture[];
  staff: readonly StaffSpec[];
}

const SUIT = { top: "#1d222c", bottom: "#1d222c" };
const man = (skin: string, hair: string, colours: Partial<Look> = {}): Look => ({ model: "Man_Business", rig: "Man", scale: 1, skin, hair, ...SUIT, ...colours });
const woman = (skin: string, hair: string, colours: Partial<Look> = {}): Look => ({ model: "Woman_Suit", rig: "Woman", scale: 0.96, skin, hair, ...SUIT, ...colours });
const NAVY = { top: "#173a66", bottom: "#1f242d" };

const ROOMS: Record<"mercedes" | "bmw", Inside> = {
  mercedes: {
    floor: 0.245,
    slab: { rect: [-15.5, 15.5, -10.96, 10.96], top: 0.165 },
    room: [-13.13, 13.55, -9.87, 7.5],
    ceiling: 6.3,
    walls: [
      [-13.43, 13.85, -10.08, -9.87], [-13.43, -13.13, -9.87, 4.85], [13.55, 13.85, -9.87, 5.45], [13.85, 14.52, 0, 5.6],
      [-13.43, -2.77, 4.85, 5.45], [-2.79, -1.98, 7.4, 8.14], [13.23, 14.04, 7.4, 8.14],
    ],
    glass: [[-2.79, -2.45, 5.45, 7.4], [13.55, 13.85, 5.45, 7.4], [-1.98, 8.04, 7.55, 7.77], [10.46, 13.23, 7.55, 7.77]],
    door: { x: 9.25, z: 7.66, leaves: [{ piece: "door-mercedes", x: 0, z: 0, turn: 0, slide: -2.3 }] },
    cars: [
      { piece: "mercedes-amg-gt", paint: "#c9ced3", x: 2.7, z: 3.5, turn: 24 },
      { piece: "mercedes-g-class", paint: "#16181c", x: 2.3, z: -3.6, turn: -22 },
      { piece: "mercedes-300-sl", paint: "#7a0f18", x: -6.4, z: 1.2, turn: 32 },
    ],
    furniture: [
      { piece: "entrance-mat", x: 9.25, z: 6.4 },
      { piece: "reception-desk", x: 9.3, z: -1.6 },
      { piece: "task-chair", x: 8.4, z: -2.7, rot: 12 },
      { piece: "info-kiosk", x: 6.9, z: 6.2, rot: 35 },
      { piece: "rug", x: 10.8, z: -7.4 },
      { piece: "sofa", x: 10.8, z: -9.2 },
      { piece: "coffee-table", x: 10.8, z: -7.5 },
      { piece: "armchair", x: 8.8, z: -7.4, rot: 90 },
      { piece: "armchair", x: 12.7, z: -7.4, rot: -90 },
      { piece: "wall-display", x: 10.8, z: -9.77, y: 2.6 },
      { piece: "award-shelf", x: 6.2, z: -9.6 },
      { piece: "credenza", x: 13.2, z: -4.6, rot: -90 },
      { piece: "coffee-machine", x: 13.2, z: -4.3, y: 0.74, rot: -90 },
      { piece: "plant-tall", x: 12.8, z: 5 },
      { piece: "plant-tall", x: -1.6, z: 6.4 },
      { piece: "plant-tall", x: 4.6, z: -9.1 },
      { piece: "executive-desk", x: -10.4, z: -7, rot: 180 },
      { piece: "executive-chair", x: -10.4, z: -8.1 },
      { piece: "meeting-chair", x: -11, z: -5.6, rot: 180 },
      { piece: "meeting-chair", x: -9.8, z: -5.6, rot: 180 },
      { piece: "executive-desk", x: -5, z: -7, rot: 180 },
      { piece: "executive-chair", x: -5, z: -8.1 },
      { piece: "meeting-chair", x: -5.6, z: -5.6, rot: 180 },
      { piece: "meeting-chair", x: -4.4, z: -5.6, rot: 180 },
      { piece: "bookshelf", x: -7.7, z: -9.6 },
      { piece: "planter-box", x: -7.7, z: -7.2, rot: 90 },
      { piece: "planter-box", x: -12.2, z: -3.9 },
      { piece: "plant-tall", x: -12.4, z: 4 },
    ],
    staff: [
      { id: "mercedes-receptionist", role: "receptionist", x: 9.9, z: -2.6, rot: 0, look: woman("#e6b892", "#33221a"), talk: [9.6, -0.5] },
      { id: "mercedes-advisor", role: "advisor", x: 6.4, z: 1.7, rot: 40, look: man("#d39f75", "#1c1512"), talk: [6.9, 2.6] },
      { id: "mercedes-specialist", role: "specialist", x: -2.4, z: 1.2, rot: 70, look: man("#96623d", "#1c1512", { top: "#3b3c40" }), talk: [-1.5, 1.5] },
      { id: "mercedes-manager", role: "manager", x: -10.4, z: -8.1, rot: 0, seated: true, look: woman("#d39f75", "#6d3a22", { top: "#4a4238" }), talk: [-8.9, -5.9] },
    ],
  },
  bmw: {
    floor: 0.255,
    slab: { rect: [-16.5, 16.5, -12.24, 12.92], top: 0.175 },
    room: [-14.29, 14.67, -11.1, 8.3],
    ceiling: 7.9,
    walls: [
      [-14.76, 15.14, -11.6, -11.1], [-14.76, -14.29, -11.1, 2.99], [14.67, 15.14, -11.1, 2.99], [12.87, 15.31, 6.16, 8.85], [-14.76, -14.38, 6.16, 7.4],
      [-16.17, -13.88, 7.4, 11.76], [-6.1, -3.97, 7.4, 11.76],
    ],
    glass: [[-14.7, -14.45, 2.99, 6.16], [14.8, 15.05, 2.99, 6.16], [-3.97, 12.87, 8.3, 8.55], [-13.88, -11.23, 7.4, 7.6], [-8.77, -6.1, 7.4, 7.6]],
    door: {
      x: -10, z: 7.49,
      leaves: [{ piece: "entrance-leaf", x: -11.21, z: 7.49, turn: 0, slide: -1.15 }, { piece: "entrance-leaf", x: -8.79, z: 7.49, turn: 180, slide: 1.15 }],
    },
    cars: [
      { piece: "bmw-m2", paint: "#1f7fd1", x: 0.4, z: 3.9, turn: 24 },
      { piece: "bmw-x5", paint: "#e9edf1", x: 7.8, z: 3.7, turn: 24 },
      { piece: "bmw-m3-e36", paint: "#b3131b", x: 7.4, z: -3.8, turn: 24 },
    ],
    furniture: [
      { piece: "entrance-mat", x: -10, z: 6.2 },
      { piece: "reception-desk", x: -9.8, z: -0.4 },
      { piece: "task-chair", x: -10.7, z: -1.5, rot: 12 },
      { piece: "info-kiosk", x: -6.6, z: 5.6, rot: 20 },
      { piece: "sofa", x: -13.7, z: 3.6, rot: 90 },
      { piece: "coffee-table", x: -12.4, z: 3.6, rot: 90 },
      { piece: "workstation", x: -12, z: -7.4, rot: 180 },
      { piece: "task-chair", x: -12, z: -8.3 },
      { piece: "workstation", x: -8.6, z: -7.4, rot: 180 },
      { piece: "task-chair", x: -8.6, z: -8.3 },
      { piece: "meeting-chair", x: -8.6, z: -6, rot: 180 },
      { piece: "meeting-chair", x: -12, z: -6, rot: 180 },
      { piece: "workstation", x: -5.2, z: -7.4, rot: 180 },
      { piece: "task-chair", x: -5.2, z: -8.3 },
      { piece: "planter-box", x: -12.9, z: -4.4 },
      { piece: "planter-box", x: -5, z: -4.4 },
      { piece: "wall-display", x: -8.6, z: -10.97, y: 2.6 },
      { piece: "bookshelf", x: -2.6, z: -10.8 },
      { piece: "kitchenette", x: 12.4, z: -10.6 },
      { piece: "cafe-table", x: 8.6, z: -9 },
      { piece: "cafe-chair", x: 7.8, z: -9, rot: 90 },
      { piece: "cafe-chair", x: 9.4, z: -9, rot: -90 },
      { piece: "cafe-table", x: 12.4, z: -7.6 },
      { piece: "cafe-chair", x: 11.6, z: -7.6, rot: 90 },
      { piece: "cafe-chair", x: 13.2, z: -7.6, rot: -90 },
      { piece: "plant-tall", x: 5.6, z: -10.2 },
      { piece: "plant-tall", x: 13.8, z: 1.6 },
      { piece: "plant-tall", x: -13.4, z: 1.4 },
    ],
    staff: [
      { id: "bmw-receptionist", role: "receptionist", x: -9.2, z: -1.4, rot: 0, look: woman("#d39f75", "#1c1512", NAVY), talk: [-9.5, 0.7] },
      { id: "bmw-advisor", role: "advisor", x: -3.6, z: 2.6, rot: -60, look: man("#e6b892", "#6d3a22", NAVY), talk: [-4.5, 3.1] },
      { id: "bmw-specialist", role: "specialist", x: 3.8, z: -2.2, rot: 20, look: woman("#bd8458", "#33221a", NAVY), talk: [4.1, -1.2] },
      { id: "bmw-manager", role: "manager", x: -8.6, z: -8.3, rot: 0, seated: true, look: man("#96623d", "#1c1512", { top: "#2a3346" }), talk: [-7.5, -5.9] },
    ],
  },
};

const flip = ([minX, maxX, minZ, maxZ]: Rect): Rect => [-maxX, -minX, minZ, maxZ];
const GOLD = { top: "#2b2f36", bottom: "#1b1e23" };

/** The store of the BMW dealership the other way round, as its building is (`mirror` in build-dealerships.mjs), with its own furniture. */
const CHEVROLET: Inside = {
  ...ROOMS.bmw,
  slab: { ...ROOMS.bmw.slab, rect: flip(ROOMS.bmw.slab.rect) },
  room: flip(ROOMS.bmw.room),
  walls: ROOMS.bmw.walls.map(flip),
  glass: ROOMS.bmw.glass.map(flip),
  door: { x: 10, z: 7.49, leaves: ROOMS.bmw.door.leaves.map((leaf) => ({ ...leaf, x: leaf.x + 20 })) },
  cars: [
    { piece: "chevrolet-onix", paint: "#b3131b", x: 1.6, z: 3.9, turn: -24 },
    { piece: "chevrolet-equinox", paint: "#e9edf1", x: -7.4, z: 3.6, turn: -24 },
    { piece: "chevrolet-cobalt", paint: "#0d56a8", x: -3.2, z: -3.4, turn: -30 },
  ],
  furniture: [
    { piece: "entrance-mat", x: 10, z: 6.2 },
    { piece: "reception-desk", x: 9.8, z: -0.4 },
    { piece: "task-chair", x: 8.9, z: -1.5, rot: 12 },
    { piece: "info-kiosk", x: 6.3, z: 5.8, rot: -20 },
    { piece: "sofa", x: 13.5, z: 3.6, rot: -90 },
    { piece: "coffee-table", x: 12.2, z: 3.6, rot: 90 },
    { piece: "rug", x: 11, z: -7.4 },
    { piece: "sofa", x: 11, z: -10.3 },
    { piece: "coffee-table", x: 11, z: -8.4 },
    { piece: "armchair", x: 12.9, z: -7.6, rot: -90 },
    { piece: "wall-display", x: 11, z: -10.97, y: 2.6 },
    { piece: "executive-desk", x: 5, z: -7.4, rot: 180 },
    { piece: "executive-chair", x: 5, z: -8.5 },
    { piece: "meeting-chair", x: 4.4, z: -6, rot: 180 },
    { piece: "meeting-chair", x: 5.6, z: -6, rot: 180 },
    { piece: "award-shelf", x: 5, z: -10.8 },
    { piece: "planter-box", x: 7.9, z: -8, rot: 90 },
    { piece: "workstation", x: -11.6, z: -7.4, rot: 180 },
    { piece: "task-chair", x: -11.6, z: -8.3 },
    { piece: "meeting-chair", x: -11.6, z: -6, rot: 180 },
    { piece: "credenza", x: -6, z: -10.7 },
    { piece: "coffee-machine", x: -5.7, z: -10.7, y: 0.74 },
    { piece: "cafe-table", x: -2.4, z: -9.6 },
    { piece: "cafe-chair", x: -3.2, z: -9.6, rot: 90 },
    { piece: "cafe-chair", x: -1.6, z: -9.6, rot: -90 },
    { piece: "bookshelf", x: 1.4, z: -10.8 },
    { piece: "plant-tall", x: -8.6, z: -10.2 },
    { piece: "plant-tall", x: -13.8, z: 1.6 },
    { piece: "plant-tall", x: 13.4, z: 1.2 },
  ],
  staff: [
    { id: "chevrolet-receptionist", role: "receptionist", x: 10.4, z: -1.4, rot: 0, look: woman("#d39f75", "#1c1512", GOLD), talk: [10.1, 0.7] },
    { id: "chevrolet-advisor", role: "advisor", x: 5.6, z: 2.4, rot: 50, look: man("#d39f75", "#1c1512", GOLD), talk: [6.4, 3.1] },
    { id: "chevrolet-specialist", role: "specialist", x: 0.8, z: -1.6, rot: 0, look: man("#e6b892", "#33221a", { top: "#8a6a1c", bottom: "#1b1e23" }), talk: [0.9, -0.6] },
    { id: "chevrolet-manager", role: "manager", x: 5, z: -8.5, rot: 0, seated: true, look: woman("#e6b892", "#6d3a22", { top: "#4a4238" }), talk: [6.7, -6] },
  ],
};

export const INSIDE: Record<DealerMaker, Inside> = { ...ROOMS, chevrolet: CHEVROLET };
