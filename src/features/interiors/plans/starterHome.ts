import type { HomePlan } from "../types";
import { curtains, DOOR as LEAF, frontDoor, HOME_SURFACES, HOME_WALLS, onWorktop, study } from "./home";

const WINDOW = { from: -2.8, to: 0.8, sill: 0.85, head: 2.3 };
const DOOR = { x: 2.5, ...LEAF };
const WALL = 3;
/** The desk stands against the north wall, beside the bookcase. */
const work = study(2.15, -2.6, { x: -0.5, z: -2.83 });
const COUNTER = { x: 3.28, z: 0.3, rot: -90 };
const door = frontDoor(DOOR.x, WALL);
const cloth = curtains(WINDOW.from, WINDOW.to, 2.4, WALL);

/** A junior developer's first home: one room to sleep, cook and work in. Its equipment is the one the API lists (backend/src/config/homes.ts). */
export const STARTER_HOME: HomePlan = {
  id: "starter-home",
  asset: "starterHome",
  width: 7.2,
  depth: 2 * WALL,
  height: 2.7,
  door: DOOR,
  windows: [{ wall: "south", ...WINDOW }],
  walls: HOME_WALLS,
  surfaces: HOME_SURFACES,
  floors: [{ surface: "rug", minX: -1.75, maxX: 0.65, minZ: -0.75, maxZ: 0.95 }, door.mat],
  slabs: [...door.slabs, cloth.slab],
  furniture: [
    ...work.furniture,
    ...cloth.furniture,
    { piece: "bed", x: -2.6, z: -1.92 },
    { piece: "nightstand", x: -1.55, z: -2.76 },
    { piece: "night-lamp", x: -1.55, y: 0.5, z: -2.78 },
    { piece: "wardrobe", x: -3.27, z: 0.5, rot: 90 },
    { piece: "kitchenette", ...COUNTER },
    { piece: "home-armchair", x: -2.55, z: 2.1, rot: 125 },
    { piece: "home-plant", x: 1.35, z: 2.55 },
    { piece: "coat-rack", x: 3.58, y: 1.7, z: 2.15, rot: -90 },
    { piece: "ceiling-lamp", x: 0.1, y: 2.7, z: 0.1 },
  ],
  screens: [
    ...work.screens,
    // Over the bed: the steps of a developer's career.
    { tile: "career-path", x: -2.6, y: 1.68, z: -2.985, rot: 0, width: 1.5, height: 0.84, lit: false },
  ],
  signs: [],
  lamps: [
    { x: 0.1, y: 1.95, z: 0.1, color: "#ffdcae", intensity: 9, distance: 7 },
    { x: 1.75, y: 1.35, z: -2.25, color: "#ffe6c4", intensity: 2.6, distance: 3.5 },
    { x: -1.55, y: 0.95, z: -2.5, color: "#ffc98c", intensity: 1.8, distance: 3 },
  ],
  ambient: { sky: "#f4ede2", ground: "#8a7460", intensity: 1.25, environment: 0.35 },
  entry: { x: 1.9, z: 1 },
  wake: { x: -1.1, z: -1.2 },
  spots: [{ id: "starter-home-exit", kind: "exit", x: DOOR.x, z: 2.45, radius: 1 }],
  racks: [],
  laptopTiles: [],
  slots: {
    ...work.slots,
    seat: { x: -3.6, z: 2.1, rot: 90, against: true, instead: "home-armchair" },
    rug: { x: -0.55, z: 0.1 },
    plant: { x: 1.35, z: 2.55, instead: "home-plant" },
    lamp: { x: -2.35, z: 2.6, rot: -40 },
    wall: { x: -3.595, y: 1.6, z: 2.1, rot: 90 },
    kitchen: onWorktop(COUNTER, -0.02),
    display: { x: 0.62, z: -WALL, against: true },
  },
};
