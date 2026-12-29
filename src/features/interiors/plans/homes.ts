import type { HomePlan } from "../types";
import { curtains, dining, DOOR, frontDoor, HOME_SURFACES, HOME_WALLS, onWorktop, partition, study, television } from "./home";

/** The homes one can buy. What stands in them is what the API lists for them (backend/src/config/homes.ts, tests/career-config.test.ts). */

const poster = (x: number, y: number, z: number) => ({ tile: "career-path", x, y, z, rot: 0, width: 1.5, height: 0.84, lit: false });

/** Two rooms in one: a wall hides the bed, and there is space for a table and a sofa. */
export const IMPROVED_APARTMENT: HomePlan = (() => {
  const [hd, height, doorX] = [3.7, 2.8, 3.4];
  const window = { from: -3.8, to: 0.9, sill: 0.7, head: 2.35 };
  const work = study(1, -3.3, { x: -0.35, z: -3.53 });
  const kitchen = { x: 4.28, z: -1.7, rot: -90 };
  const door = frontDoor(doorX, hd);
  const cloth = curtains(window.from, window.to, 2.45, hd, 1.05);
  return {
    id: "improved-apartment",
    asset: "starterHome",
    extra: "homeFurniture",
    width: 9.2,
    depth: 2 * hd,
    height,
    door: { x: doorX, ...DOOR },
    windows: [{ wall: "south", ...window }],
    walls: HOME_WALLS,
    surfaces: { ...HOME_SURFACES, accent: { ...HOME_SURFACES.accent!, color: "#71879a" }, wood: { ...HOME_SURFACES.wood!, color: "#d6c3a6" }, rug: { ...HOME_SURFACES.rug!, color: "#8d9a9c" } },
    floors: [{ surface: "rug", minX: -3.7, maxX: -1.5, minZ: 0.2, maxZ: 2.4 }, door.mat],
    slabs: [...door.slabs, cloth.slab, partition(height, -0.9, -0.78, -hd, -0.9)],
    furniture: [
      ...work.furniture,
      ...cloth.furniture,
      { piece: "bed", x: -3.2, z: -2.6 },
      { piece: "nightstand", x: -2.2, z: -3.45 },
      { piece: "night-lamp", x: -2.2, y: 0.5, z: -3.47 },
      { piece: "wardrobe", x: -1.22, z: -2.9, rot: -90 },
      { piece: "kitchen", ...kitchen },
      ...dining(1.9, -0.35),
      { piece: "home-sofa", x: -4.1, z: 1.3, rot: 90 },
      { piece: "low-table", x: -2.85, z: 1.3, rot: 90 },
      { piece: "home-armchair", x: -1.15, z: 1.3, rot: -90 },
      { piece: "home-plant", x: -4.2, z: 3.3 },
      { piece: "coat-rack", x: 4.58, y: 1.7, z: 2, rot: -90 },
      { piece: "ceiling-lamp", x: 1.9, y: height, z: -0.35 },
      { piece: "ceiling-lamp", x: -2.6, y: height, z: 1.3 },
    ],
    screens: [...work.screens, poster(-3.2, 1.72, -hd + 0.015)],
    signs: [],
    lamps: [
      { x: -2.6, y: 2.05, z: 1.3, color: "#ffdcae", intensity: 9, distance: 7 },
      { x: 1.9, y: 2.05, z: -0.35, color: "#ffdcae", intensity: 9, distance: 7 },
      { x: 0.6, y: 1.35, z: -2.95, color: "#ffe6c4", intensity: 2.6, distance: 3.5 },
      { x: -2.2, y: 0.95, z: -3.2, color: "#ffc98c", intensity: 2, distance: 3.5 },
    ],
    ambient: { sky: "#f4ede2", ground: "#8a7460", intensity: 1.25, environment: 0.35 },
    entry: { x: 3.3, z: 1.9 },
    spots: [{ id: "improved-apartment-exit", kind: "exit", x: doorX, z: hd - 0.55, radius: 1 }],
    racks: [],
    laptopTiles: [],
    slots: {
      ...work.slots,
      seat: { x: -0.7, z: 1.3, rot: -90, against: true, instead: "home-armchair" },
      rug: { x: -2.6, z: 1.3 },
      plant: { x: -4.15, z: 3.25, instead: "home-plant" },
      lamp: { x: -4.2, z: -0.2, rot: 60 },
      wall: { x: -4.595, y: 1.65, z: 1.3, rot: 90 },
      kitchen: onWorktop(kitchen, 0.25),
      display: { x: 1.8, z: hd, rot: 180, against: true },
    },
  };
})();

/** A bedroom of its own, an island in the kitchen, and the sofa before a television. */
export const PREMIUM_APARTMENT: HomePlan = (() => {
  const [hd, height, doorX] = [4.4, 3, 4.4];
  const window = { from: -5, to: 2, sill: 0.35, head: 2.6 };
  const work = study(0.5, -4, { x: -0.9, z: -4.23 });
  const kitchen = { x: 5.46, z: -2.6, rot: -90 };
  const door = frontDoor(doorX, hd);
  const cloth = curtains(window.from, window.to, 2.7, hd, 1.32);
  const tv = television(-5.56, 1.4, 90);
  return {
    id: "premium-apartment",
    asset: "starterHome",
    extra: "homeFurniture",
    width: 11.6,
    depth: 2 * hd,
    height,
    door: { x: doorX, ...DOOR },
    windows: [{ wall: "south", ...window }, { wall: "east", from: -0.5, to: 2.3, sill: 0.8, head: 2.6 }],
    walls: HOME_WALLS,
    surfaces: { ...HOME_SURFACES, accent: { ...HOME_SURFACES.accent!, color: "#a9826a" }, wood: { ...HOME_SURFACES.wood!, color: "#b79a7c" }, rug: { ...HOME_SURFACES.rug!, color: "#cbbda4" } },
    floors: [{ surface: "stone", minX: 2.75, maxX: 5.8, minZ: -hd, maxZ: -0.9 }, { surface: "rug", minX: -4.7, maxX: -2, minZ: 0.2, maxZ: 2.7 }, door.mat],
    slabs: [...door.slabs, cloth.slab, partition(height, -1.5, -1.38, -hd, -1.08), partition(height, -5.8, -3.6, -1.2, -1.08)],
    furniture: [
      ...work.furniture,
      ...cloth.furniture,
      ...tv.furniture,
      { piece: "large-bed", x: -4.2, z: -3.3 },
      { piece: "nightstand", x: -5.4, z: -4.15 },
      { piece: "nightstand", x: -3, z: -4.15 },
      { piece: "night-lamp", x: -5.4, y: 0.5, z: -4.17 },
      { piece: "night-lamp", x: -3, y: 0.5, z: -4.17 },
      { piece: "wardrobe", x: -1.82, z: -3.2, rot: -90 },
      { piece: "wardrobe", x: -1.82, z: -1.98, rot: -90 },
      { piece: "bookcase", x: 2.1, z: -4.23 },
      { piece: "kitchen", ...kitchen },
      { piece: "kitchen-island", x: 3.75, z: -2.6, rot: -90 },
      { piece: "bar-stool", x: 3.05, z: -3.05 },
      { piece: "bar-stool", x: 3.05, z: -2.2 },
      ...dining(2.7, 0.75),
      { piece: "home-sofa", x: -1.55, z: 1.4, rot: -90 },
      { piece: "low-table", x: -2.85, z: 1.4, rot: 90 },
      { piece: "home-armchair", x: -3.6, z: 3.65, rot: 170 },
      { piece: "home-plant", x: -5.35, z: 3.95 },
      { piece: "coat-rack", x: 5.78, y: 1.7, z: 3.3, rot: -90 },
      { piece: "ceiling-lamp", x: 2.7, y: height, z: 0.75 },
      { piece: "ceiling-lamp", x: 3.75, y: height, z: -2.6 },
      { piece: "ceiling-lamp", x: -3.2, y: height, z: 1.4 },
    ],
    screens: [...work.screens, ...tv.screens, poster(-4.2, 1.85, -hd + 0.015)],
    signs: [],
    lamps: [
      { x: -3.2, y: 2.25, z: 1.4, color: "#ffdcae", intensity: 11, distance: 8 },
      { x: 2.7, y: 2.25, z: 0.75, color: "#ffdcae", intensity: 11, distance: 8 },
      { x: 3.75, y: 2.25, z: -2.6, color: "#fff0d8", intensity: 9, distance: 6 },
      { x: 0.1, y: 1.35, z: -3.65, color: "#ffe6c4", intensity: 2.8, distance: 3.5 },
      { x: -4.2, y: 1.2, z: -3.4, color: "#ffc98c", intensity: 4, distance: 4.5 },
    ],
    ambient: { sky: "#f6efe5", ground: "#80705f", intensity: 1.3, environment: 0.4 },
    entry: { x: 4.3, z: 2.4 },
    spots: [{ id: "premium-apartment-exit", kind: "exit", x: doorX, z: hd - 0.55, radius: 1 }],
    racks: [],
    laptopTiles: [],
    slots: {
      ...work.slots,
      seat: { x: -3.6, z: 4.35, rot: 180, against: true, instead: "home-armchair" },
      rug: { x: -3.3, z: 1.4, rot: 90 },
      plant: { x: -5.3, z: 3.9, instead: "home-plant" },
      lamp: { x: -2.2, z: 3.95, rot: -125 },
      wall: { x: -4.7, y: 1.7, z: -1.075, rot: 0 },
      kitchen: onWorktop(kitchen, 0.25),
      display: { x: 2.95, z: hd, rot: 180, against: true },
    },
  };
})();

/** A house: a fire in the living room, a piano by the window, and height. */
export const LUXURY_HOME: HomePlan = (() => {
  const [hd, height, doorX] = [5.3, 3.4, 0];
  const window = { from: -5.4, to: -1.5, sill: 0.35, head: 2.9 };
  const garden = { from: 3.2, to: 5.4, sill: 0.35, head: 2.9 };
  const work = study(0.2, -4.9, { x: -1.25, z: -5.13 });
  const kitchen = { x: 5.76, z: -3.5, rot: -90 };
  const door = frontDoor(doorX, hd);
  const [left, right] = [curtains(window.from, window.to, 3, hd, 1.48), curtains(garden.from, garden.to, 3, hd, 1.48)];
  const tv = television(-4.95, -1.24, 0);
  return {
    id: "luxury-home",
    asset: "starterHome",
    extra: "homeFurniture",
    width: 12.2,
    depth: 2 * hd,
    height,
    door: { x: doorX, ...DOOR },
    windows: [{ wall: "south", ...window }, { wall: "south", ...garden }, { wall: "east", from: -0.8, to: 2.3, sill: 0.8, head: 2.9 }],
    walls: HOME_WALLS,
    surfaces: { ...HOME_SURFACES, accent: { ...HOME_SURFACES.accent!, color: "#4a5b68" }, wood: { ...HOME_SURFACES.wood!, color: "#94714f" }, rug: { ...HOME_SURFACES.rug!, color: "#7b4a3d" } },
    floors: [{ surface: "stone", minX: 3, maxX: 6.1, minZ: -hd, maxZ: -1.6 }, { surface: "rug", minX: -4.9, maxX: -2.1, minZ: 0.3, maxZ: 2.9 }, door.mat],
    slabs: [...door.slabs, left.slab, right.slab, partition(height, -1.9, -1.78, -hd, -1.48), partition(height, -6.1, -3.9, -1.6, -1.48)],
    furniture: [
      ...work.furniture,
      ...left.furniture,
      ...right.furniture,
      ...tv.furniture,
      { piece: "large-bed", x: -4.5, z: -4.2 },
      { piece: "nightstand", x: -5.72, z: -5.05 },
      { piece: "nightstand", x: -3.28, z: -5.05 },
      { piece: "night-lamp", x: -5.72, y: 0.5, z: -5.07 },
      { piece: "night-lamp", x: -3.28, y: 0.5, z: -5.07 },
      { piece: "wardrobe", x: -2.22, z: -4, rot: -90 },
      { piece: "wardrobe", x: -2.22, z: -2.78, rot: -90 },
      { piece: "bookcase", x: 1.85, z: -5.13 },
      { piece: "bookcase", x: 2.66, z: -5.13 },
      { piece: "kitchen", ...kitchen },
      { piece: "kitchen-island", x: 4.05, z: -3.4, rot: -90 },
      { piece: "bar-stool", x: 3.35, z: -3.85 },
      { piece: "bar-stool", x: 3.35, z: -3 },
      ...dining(3.5, 0.4),
      { piece: "fireplace", x: -5.84, z: 1.6, rot: 90 },
      { piece: "home-sofa", x: -1.75, z: 1.6, rot: -90 },
      { piece: "low-table", x: -3.05, z: 1.6, rot: 90 },
      { piece: "home-armchair", x: -3.5, z: 4.5, rot: 172 },
      { piece: "piano", x: 5.76, z: 3.6, rot: -90 },
      { piece: "piano-stool", x: 5.05, z: 3.6, rot: 90 },
      { piece: "home-plant", x: -5.6, z: 4.8 },
      { piece: "ceiling-lamp", x: 3.5, y: height, z: 0.4 },
      { piece: "ceiling-lamp", x: 4.05, y: height, z: -3.4 },
      { piece: "ceiling-lamp", x: -3.4, y: height, z: 1.6 },
    ],
    screens: [...work.screens, ...tv.screens, poster(-4.5, 1.95, -hd + 0.015)],
    signs: [],
    lamps: [
      { x: -3.4, y: 2.6, z: 1.6, color: "#ffdcae", intensity: 13, distance: 9 },
      { x: 3.5, y: 2.6, z: 0.4, color: "#ffdcae", intensity: 13, distance: 9 },
      { x: 4.05, y: 2.6, z: -3.4, color: "#fff0d8", intensity: 11, distance: 7 },
      { x: -0.2, y: 1.35, z: -4.55, color: "#ffe6c4", intensity: 2.8, distance: 3.5 },
      { x: -4.5, y: 1.2, z: -4.2, color: "#ffc98c", intensity: 4, distance: 4.5 },
      // The fire.
      { x: -5.4, y: 0.5, z: 1.6, color: "#ff8a3c", intensity: 4, distance: 4 },
    ],
    ambient: { sky: "#f6efe5", ground: "#6f5a48", intensity: 1.35, environment: 0.45 },
    entry: { x: 0, z: 3.2 },
    spots: [{ id: "luxury-home-exit", kind: "exit", x: doorX, z: hd - 0.55, radius: 1 }],
    racks: [],
    laptopTiles: [],
    slots: {
      ...work.slots,
      seat: { x: -3.5, z: 5.25, rot: 180, against: true, instead: "home-armchair" },
      rug: { x: -3.5, z: 1.6, rot: 90 },
      plant: { x: -5.55, z: 4.75, instead: "home-plant" },
      lamp: { x: -2.1, z: 4.8, rot: -125 },
      wall: { x: -1.775, y: 1.75, z: -3, rot: 90 },
      kitchen: onWorktop(kitchen, 0.25),
      display: { x: 1.95, z: hd, rot: 180, against: true },
    },
  };
})();
