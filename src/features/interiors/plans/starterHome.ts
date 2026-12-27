import type { InteriorPlan } from "../types";
import { station } from "./layout";

const WINDOW = { from: -2.8, to: 0.8, sill: 0.85, head: 2.3 };
const DOOR = { x: 2.5, width: 1.1, height: 2.15 };
/** The desk stands against the north wall, beside the bookcase. */
const DESK = { x: 2.15, z: -2.6, top: 0.74 };
const work = station(DESK.x, DESK.z, 0, { desk: "home-desk", chair: "home-chair", deskHeight: DESK.top, tiles: ["desktop"], chairTurn: 18 });
const COUNTER = { x: 3.28, z: 0.3 };

/** A junior developer's first home: one room to sleep, cook and work in. Its equipment is the one the API lists (backend/src/config/homes.ts). */
export const STARTER_HOME: InteriorPlan = {
  id: "starter-home",
  asset: "starterHome",
  width: 7.2,
  depth: 6,
  height: 2.7,
  door: DOOR,
  windows: [{ wall: "south", ...WINDOW }],
  walls: { south: "wall", north: "accent", east: "wall", west: "wall", floor: "wood", ceiling: "ceiling" },
  surfaces: {
    wall: { map: "plaster", color: "#e9e2d6", repeat: 2, reliefOnly: true },
    accent: { map: "plaster", color: "#7d9086", repeat: 2, reliefOnly: true },
    ceiling: { color: "#eeeae2", roughness: 0.95 },
    wood: { map: "wood", color: "#cbb79c", repeat: 1.6, roughness: 0.55 },
    rug: { map: "weave", color: "#b9694c", repeat: 0.5, roughness: 1 },
    mat: { map: "weave", color: "#4c4f55", repeat: 0.3, roughness: 1 },
    // Window frames and skirting: painted, not metal.
    metal: { color: "#f3f0ea", roughness: 0.5 },
    glass: { color: "#e6f0f2", roughness: 0.05, opacity: 0.14 },
    door: { map: "wood", color: "#8a6546", repeat: 1.2, roughness: 0.6 },
    handle: { color: "#b9b4aa", roughness: 0.3, metalness: 0.85 },
    rail: { color: "#3a3a3c", roughness: 0.5, metalness: 0.4 },
  },
  floors: [
    { surface: "rug", minX: -1.75, maxX: 0.65, minZ: -0.75, maxZ: 0.95 },
    { surface: "mat", minX: DOOR.x - 0.42, maxX: DOOR.x + 0.42, minZ: 2.3, maxZ: 2.88 },
  ],
  slabs: [
    // A wooden front door in the opening, with its handle.
    { surface: "door", min: [DOOR.x - DOOR.width / 2 + 0.05, 0.02, 3.01], max: [DOOR.x + DOOR.width / 2 - 0.05, DOOR.height - 0.05, 3.06] },
    { surface: "handle", min: [DOOR.x - 0.42, 0.98, 2.96], max: [DOOR.x - 0.3, 1.01, 3.01] },
    { surface: "rail", min: [WINDOW.from - 0.35, 2.4, 2.9], max: [WINDOW.to + 0.35, 2.43, 2.93] },
  ],
  furniture: [
    ...work.furniture,
    { piece: "desk-lamp", x: DESK.x - 0.62, y: DESK.top, z: DESK.z - 0.12, rot: 35 },
    { piece: "router", x: DESK.x + 0.6, y: DESK.top, z: DESK.z - 0.22, rot: -12 },
    { piece: "cup", x: DESK.x + 0.55, y: DESK.top, z: DESK.z + 0.12, rot: 40 },
    { piece: "computer", x: DESK.x + 0.98, z: DESK.z - 0.05 },
    { piece: "bed", x: -2.6, z: -1.92 },
    { piece: "nightstand", x: -1.55, z: -2.76 },
    { piece: "night-lamp", x: -1.55, y: 0.5, z: -2.78 },
    { piece: "wardrobe", x: -3.27, z: 0.5, rot: 90 },
    { piece: "bookcase", x: -0.5, z: -2.83 },
    { piece: "kitchenette", ...COUNTER, rot: -90 },
    { piece: "home-armchair", x: -2.55, z: 2.1, rot: 125 },
    { piece: "home-plant", x: 1.35, z: 2.55 },
    { piece: "coat-rack", x: 3.58, y: 1.7, z: 2.15, rot: -90 },
    { piece: "ceiling-lamp", x: 0.1, y: 2.7, z: 0.1 },
    { piece: "curtain", x: WINDOW.from - 0.05, y: 2.4, z: 2.915 },
    { piece: "curtain", x: WINDOW.to + 0.05, y: 2.4, z: 2.915 },
  ],
  screens: [
    ...work.screens,
    // Over the bed: the steps of a developer's career.
    { tile: "career-path", x: -2.6, y: 1.68, z: -2.985, rot: 0, width: 1.5, height: 0.84, lit: false },
  ],
  signs: [],
  lamps: [
    { x: 0.1, y: 1.95, z: 0.1, color: "#ffdcae", intensity: 9, distance: 7 },
    { x: DESK.x - 0.4, y: 1.35, z: DESK.z + 0.35, color: "#ffe6c4", intensity: 2.6, distance: 3.5 },
    { x: -1.55, y: 0.95, z: -2.5, color: "#ffc98c", intensity: 1.8, distance: 3 },
  ],
  ambient: { sky: "#f4ede2", ground: "#8a7460", intensity: 1.25, environment: 0.35 },
  entry: { x: 1.9, z: 1 },
  spots: [{ id: "starter-home-exit", kind: "exit", x: DOOR.x, z: 2.45, radius: 1 }],
  racks: [],
  laptopTiles: [],
};
