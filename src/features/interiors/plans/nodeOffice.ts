import type { InteriorPlan, Placement, Slab } from "../types";
import { combine, station } from "./layout";

const DESK = { desk: "desk", chair: "office-chair", deskHeight: 0.79 } as const;

/** Two banks of four desks, face to face, in straight rows. */
const engineering = combine([
  station(-6.35, 4.08, 0, { ...DESK, tiles: ["code-server", "terminal"], cup: true, taken: true }),
  station(-4.3, 4.08, 0, { ...DESK, tiles: ["code-stream"], laptop: true, chairTurn: 24 }),
  station(-6.35, 3.12, 180, { ...DESK, tiles: ["metrics"], laptop: true, taken: true }),
  station(-4.3, 3.12, 180, { ...DESK, tiles: ["code-cluster", "code-server"], chairTurn: -18 }),
  station(-6.35, -0.92, 0, { ...DESK, tiles: ["terminal", "code-stream"], chairTurn: -14 }),
  station(-4.3, -0.92, 0, { ...DESK, tiles: ["code-cluster", "metrics"], cup: true, taken: true }),
  station(-6.35, -1.88, 180, { ...DESK, tiles: ["code-server"], laptop: true, cup: true, taken: true }),
  station(-4.3, -1.88, 180, { ...DESK, tiles: ["terminal", "code-cluster"], chairTurn: 20 }),
]);

/** The desk under the wall screen where the practice opens. */
const practice = station(1.2, -5.95, 0, { ...DESK, tiles: ["code-server", "terminal"], cup: true });

const SHELF_Z = -7.1;
/** Boards of the shelf model that take books: height above the floor and the free width, left or right half. */
const books = (x: number): Placement[] => [
  { piece: "books-row", x: x + 0.3, y: 0.62, z: SHELF_Z + 0.05 },
  { piece: "books-row", x: x + 0.72, y: 0.62, z: SHELF_Z + 0.05 },
  { piece: "books-lean", x: x + 0.35, y: 1.14, z: SHELF_Z + 0.05 },
  { piece: "books-row", x: x + 0.8, y: 1.14, z: SHELF_Z + 0.05 },
  { piece: "books-row", x: x + 0.45, y: 1.75, z: SHELF_Z + 0.05 },
  { piece: "books-lean", x: x - 0.8, y: 1.32, z: SHELF_Z + 0.05 },
  { piece: "books-row", x: x - 0.4, y: 1.32, z: SHELF_Z + 0.05 },
];

const meetingChairs: Placement[] = [-1.05, 0, 1.05].flatMap((dx) => [
  { piece: "office-chair", x: 5.9 + dx, z: 1.0, rot: 180 + dx * 9 },
  { piece: "office-chair", x: 5.9 + dx, z: -1.0, rot: dx * -9 },
]);

const GLASS = 0.03;
/** The glass room of the servers: two walls with a doorway, their posts and rails. */
const serverRoom: Slab[] = [
  { surface: "glass", min: [3.4 - GLASS, 0.1, -7.5], max: [3.4 + GLASS, 2.7, -3] },
  { surface: "glass", min: [3.4, 0.1, -3 - GLASS], max: [5.2, 2.7, -3 + GLASS] },
  { surface: "glass", min: [6.7, 0.1, -3 - GLASS], max: [9, 2.7, -3 + GLASS] },
  { surface: "metal", min: [3.35, 0, -7.5], max: [3.45, 0.1, -2.95] },
  { surface: "metal", min: [3.35, 0, -3.05], max: [5.2, 0.1, -2.95] },
  { surface: "metal", min: [6.7, 0, -3.05], max: [9, 0.1, -2.95] },
  { surface: "metal", min: [3.35, 2.7, -7.5], max: [3.45, 2.82, -2.95] },
  { surface: "metal", min: [3.35, 2.7, -3.05], max: [9, 2.82, -2.95] },
  ...[3.4, 5.2, 6.7].map((x): Slab => ({ surface: "metal", min: [x - 0.05, 0, -3.05], max: [x + 0.05, 2.7, -2.95] })),
];

const lightBar = (minX: number, maxX: number, minZ: number, maxZ: number): Slab[] => [
  { surface: "metal", min: [minX - 0.03, 3.3, minZ - 0.03], max: [maxX + 0.03, 3.38, maxZ + 0.03] },
  { surface: "light", min: [minX, 3.285, minZ], max: [maxX, 3.3, maxZ] },
];

/** Node.js Building: an established engineering department. Straight desk rows, a glass server room, dark steel and green. */
export const NODE_OFFICE: InteriorPlan = {
  id: "nodejs-building",
  asset: "nodeOffice",
  width: 18,
  depth: 15,
  height: 3.7,
  door: { x: 0, width: 1.9, height: 2.5 },
  windows: [
    { wall: "south", from: -8.2, to: -1.7, sill: 0.55, head: 3 },
    { wall: "south", from: 1.7, to: 8.2, sill: 0.55, head: 3 },
    { wall: "west", from: -3.6, to: 6, sill: 0.95, head: 2.9 },
  ],
  walls: { south: "wall", north: "accent", east: "wall", west: "wall", floor: "carpet", ceiling: "ceiling" },
  surfaces: {
    wall: { map: "wall", color: "#b9c0bd", repeat: 2.4, reliefOnly: true },
    accent: { map: "wall", color: "#24382d", repeat: 2.4, reliefOnly: true },
    ceiling: { color: "#6a7270", roughness: 0.95 },
    carpet: { map: "carpet", color: "#7d8683", repeat: 1.1, roughness: 0.96 },
    tiles: { map: "tiles", color: "#c3cbc8", repeat: 1.6, roughness: 0.6 },
    wood: { map: "wood", color: "#a98f6d", repeat: 1.4, roughness: 0.55 },
    metal: { color: "#262b30", roughness: 0.4, metalness: 0.6 },
    glass: { color: "#bfe3cb", roughness: 0.05, opacity: 0.16 },
    light: { color: "#f1fff2", glow: 1.5 },
    green: { color: "#6fd04c", glow: 1.1 },
  },
  floors: [
    // The walkway from the door to the wall screen, and the raised floor of the server room.
    { surface: "tiles", minX: -1.5, maxX: 2.6, minZ: -7.5, maxZ: 7.5 },
    { surface: "tiles", minX: 3.4, maxX: 9, minZ: -7.5, maxZ: -3 },
    { surface: "green", minX: -1.54, maxX: -1.5, minZ: -7.5, maxZ: 7.5 },
    { surface: "green", minX: 2.6, maxX: 2.64, minZ: -7.5, maxZ: 7.5 },
  ],
  slabs: [
    ...serverRoom,
    // Oak panel behind the wall screen and the board.
    { surface: "wood", min: [-3.9, 0, -7.5], max: [3.3, 2.75, -7.44] },
    { surface: "green", min: [-3.9, 2.75, -7.5], max: [3.3, 2.78, -7.43] },
    ...lightBar(-7.4, -3.2, 3.52, 3.68),
    ...lightBar(-7.4, -3.2, -1.48, -1.32),
    ...lightBar(0.45, 0.61, -4.6, 5.8),
    ...lightBar(4, 8.4, -5.3, -5.14),
    ...lightBar(4.4, 7.6, 4.9, 5.06),
    // Beams under the ceiling.
    ...[-5, 0, 5].map((z): Slab => ({ surface: "metal", min: [-9, 3.48, z - 0.09], max: [9, 3.7, z + 0.09] })),
  ],
  furniture: [
    ...engineering.furniture,
    ...practice.furniture,
    { piece: "shelves", x: -7.6, z: SHELF_Z },
    { piece: "shelves", x: -5.2, z: SHELF_Z },
    ...books(-7.6),
    ...books(-5.2),
    { piece: "lounge-chair", x: -7.5, z: -5.1, rot: 40 },
    { piece: "lounge-chair", x: -5.1, z: -5.1, rot: -30 },
    { piece: "meeting-table", x: 5.9, z: 0 },
    ...meetingChairs,
    { piece: "laptop", x: 5.2, y: 0.75, z: 0.28, rot: 8 },
    { piece: "laptop", x: 6.6, y: 0.75, z: -0.26, rot: 186 },
    { piece: "cup", x: 5.9, y: 0.75, z: 0.2, rot: 30 },
    { piece: "cup", x: 7.05, y: 0.75, z: 0.15, rot: 200 },
    { piece: "industrial-lamp", x: 5.1, y: 3.5, z: 0 },
    { piece: "industrial-lamp", x: 6.7, y: 3.5, z: 0 },
    { piece: "sofa", x: 8.2, z: 5, rot: -90 },
    { piece: "coffee-table", x: 6.4, z: 5 },
    { piece: "lounge-chair", x: 4.6, z: 5.2, rot: 80 },
    { piece: "cup", x: 6.6, y: 0.42, z: 5.2, rot: 10 },
    { piece: "coffee-cart", x: 8.5, z: 2.65, rot: -90 },
    { piece: "potted-plant", x: 8.3, z: 6.8 },
    { piece: "potted-plant", x: -2.3, z: 6.8, rot: 130 },
    { piece: "potted-plant", x: -3.55, z: -5.9, rot: 70 },
    { piece: "snake-plant", x: 2.2, z: 7 },
    { piece: "snake-plant", x: -8.5, z: 6.9, rot: 60 },
    { piece: "snake-plant", x: 8.55, z: -2.5 },
    { piece: "desk", x: -8.35, z: 1.1, rot: 90 },
    { piece: "printer", x: -8.35, y: 0.79, z: 1.4, rot: 90 },
    { piece: "books-row", x: -8.35, y: 0.79, z: 0.5, rot: 90 },
    { piece: "bin", x: -2.75, z: 3.6 },
    { piece: "bin", x: -2.75, z: -1.4 },
    { piece: "wall-clock", x: 8.96, y: 2.65, z: 0, rot: -90 },
  ],
  screens: [
    ...engineering.screens,
    ...practice.screens,
    { tile: "dashboard", x: 1.2, y: 1.95, z: -7.4, rot: 0, width: 2.7, height: 1.52, lit: true },
    { tile: "event-loop", x: -2.2, y: 1.6, z: -7.4, rot: 0, width: 2.7, height: 1.52, lit: false },
    { tile: "architecture", x: 8.94, y: 1.6, z: 0, rot: -90, width: 2.5, height: 1.4, lit: true },
  ],
  signs: [
    { text: "Node.js", x: -0.4, y: 3.12, z: -7.4, rot: 0, size: 0.56, color: "#8be068" },
    { text: "SERVER ROOM", x: 7.85, y: 2.76, z: -2.93, rot: 0, size: 0.09, color: "#d8efdc" },
    { text: "CORE TEAM", x: -7.8, y: 2.75, z: -7.46, rot: 0, size: 0.16, color: "#a9d79a" },
  ],
  lamps: [
    { x: -5.3, y: 3.05, z: 3.6, color: "#f3ffef", intensity: 23, distance: 11 },
    { x: -5.3, y: 3.05, z: -2.2, color: "#f3ffef", intensity: 23, distance: 11 },
    { x: 0.6, y: 3, z: -2.5, color: "#f3ffef", intensity: 19, distance: 11 },
    { x: 5.9, y: 2.2, z: 0.4, color: "#ffe0b0", intensity: 16, distance: 8 },
    { x: 6.2, y: 2.6, z: -5, color: "#8dffa0", intensity: 16, distance: 7 },
  ],
  ambient: { sky: "#dfeae4", ground: "#4d5550", intensity: 1.25, environment: 0.4 },
  entry: { x: 0.4, z: 4.2 },
  spots: [
    { id: "nodejs-interior-exit", kind: "exit", x: 0, z: 6.6, radius: 1.5 },
  ],
  racks: [...[4.45, 5.3, 6.15, 7, 7.85].map((x) => ({ x, z: -6.9, rot: 0 })), { x: 8.45, z: -4.5, rot: -90 }],
  laptopTiles: ["terminal", "code-stream", "metrics", "code-server"],
};
