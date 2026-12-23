import type { InteriorPlan, Placement, Screen } from "../types";
import { at, combine, station } from "./layout";

const DESK = { desk: "studio-desk", chair: "studio-chair", chairFront: 180, deskHeight: 0.74 } as const;

/** Four desks around a planter, each turned a quarter from the last: a pinwheel, not rows. */
const POD = { x: -4.6, z: -0.8 };
const pod = combine([
  station(POD.x + 0.4, POD.z + 0.8, 0, { ...DESK, tiles: ["code-route"], laptop: true, taken: true }),
  station(POD.x + 0.8, POD.z - 0.4, 90, { ...DESK, tiles: ["api-client"], laptop: true, chairTurn: 22 }),
  station(POD.x - 0.4, POD.z - 0.8, 180, { ...DESK, tiles: ["code-middleware"], laptop: true, cup: true, taken: true }),
  station(POD.x - 0.8, POD.z + 0.4, 270, { ...DESK, tiles: ["tests"], laptop: true, chairTurn: -20 }),
]);

/** The long shared table with eight places. The chair model faces -Z at rot 0. */
const TABLE = { x: 2.6, z: 0.4 };
const places: Placement[] = [-1.65, -0.55, 0.55, 1.65].flatMap((dx, i) => [
  { piece: "studio-chair", x: TABLE.x + dx, z: TABLE.z + 1.0, rot: i % 2 ? 14 : -8 },
  { piece: "studio-chair", x: TABLE.x + dx, z: TABLE.z - 1.0, rot: 180 + (i % 2 ? -10 : 16) },
  ...(i !== 2 ? [{ piece: "laptop", x: TABLE.x + dx, y: 0.76, z: TABLE.z + 0.3, rot: 0 }] : []),
  ...(i !== 1 ? [{ piece: "laptop", x: TABLE.x + dx, y: 0.76, z: TABLE.z - 0.3, rot: 180 }] : []),
]);

/** A small table in the corner for talking an endpoint through. */
const NOOK = { x: -5.1, z: -6.2 };
const nook: Placement[] = [
  { piece: "round-table", ...NOOK },
  ...[30, 150, 270].map((rot) => ({ piece: "studio-chair", ...at(NOOK.x, NOOK.z, rot, 0, 0.95), rot })),
  { piece: "laptop", x: NOOK.x + 0.1, y: 0.74, z: NOOK.z, rot: 40 },
  { piece: "cup", x: NOOK.x - 0.3, y: 0.74, z: NOOK.z + 0.2, rot: 10 },
];

const frames: { x: number; z: number; tile: string }[] = [
  { x: -7.44, z: 3.35, tile: "poster-get" },
  { x: -7.44, z: 2.3, tile: "poster-next" },
];
const posters: Screen[] = frames.map(({ x, z, tile }) => ({ tile, x: x + 0.045, y: 1.75, z, rot: 90, width: 0.74, height: 1.1, lit: false }));

const COUNTER = { minX: -4.9, maxX: -2.3, minZ: 3.5, maxZ: 4.15 };

/** Express.js Building: a creative API studio. A reception, a pinwheel of desks, a shared table, sofas around a stage. */
export const EXPRESS_STUDIO: InteriorPlan = {
  id: "expressjs-building",
  asset: "expressStudio",
  width: 15,
  depth: 17,
  height: 4.3,
  door: { x: -3.6, width: 1.9, height: 2.6 },
  windows: [
    { wall: "south", from: -1.9, to: 7, sill: 0.2, head: 3.7 },
    { wall: "south", from: -7, to: -5.3, sill: 0.2, head: 3.7 },
    { wall: "east", from: -2.6, to: 7.4, sill: 0.75, head: 3.5 },
  ],
  walls: { south: "wall", north: "plum", east: "wall", west: "brick", floor: "parquet", ceiling: "ceiling" },
  surfaces: {
    wall: { map: "wall", color: "#dccfd1", repeat: 2.4, reliefOnly: true },
    plum: { map: "wall", color: "#4a3350", repeat: 2.4, reliefOnly: true },
    rose: { map: "wall", color: "#a8648a", repeat: 2.4, reliefOnly: true },
    brick: { map: "brick", color: "#8f7682", repeat: 2, roughness: 0.9, reliefOnly: true },
    ceiling: { color: "#37303c", roughness: 0.95 },
    parquet: { map: "parquet", color: "#d6c3b4", repeat: 2, roughness: 0.42 },
    rug: { map: "rug", color: "#a0688f", repeat: 0.9, roughness: 1 },
    "rug-dark": { map: "rug", color: "#6d5b86", repeat: 0.9, roughness: 1 },
    metal: { color: "#2b2630", roughness: 0.4, metalness: 0.6 },
    counter: { color: "#efe8e6", roughness: 0.3 },
    copper: { color: "#9a7358", roughness: 0.35, metalness: 0.75 },
    glass: { color: "#f0d6e6", roughness: 0.05, opacity: 0.16 },
    light: { color: "#fff0e2", glow: 1.4 },
    pink: { color: "#ff9ecb", glow: 1.1 },
  },
  floors: [
    { surface: "rug", minX: 2.1, maxX: 6.6, minZ: 3.7, maxZ: 7.5 },
    { surface: "rug-dark", minX: -1.7, maxX: 4.7, minZ: -7.3, maxZ: -3.4 },
  ],
  slabs: [
    // The wall behind the reception carries the name; the counter stands in front of it.
    { surface: "rose", min: [-5.6, 0, 2.35], max: [-1.6, 3, 2.5] },
    { surface: "pink", min: [-5.6, 3, 2.35], max: [-1.6, 3.04, 2.52] },
    { surface: "copper", min: [COUNTER.minX, 0, COUNTER.minZ], max: [COUNTER.maxX, 1, COUNTER.maxZ] },
    { surface: "counter", min: [COUNTER.minX - 0.06, 1, COUNTER.minZ - 0.05], max: [COUNTER.maxX + 0.06, 1.06, COUNTER.maxZ + 0.08] },
    { surface: "pink", min: [COUNTER.minX, 0.06, COUNTER.maxZ], max: [COUNTER.maxX, 0.1, COUNTER.maxZ + 0.02] },
    // The planter in the middle of the pinwheel.
    { surface: "copper", min: [POD.x - 0.38, 0, POD.z - 0.38], max: [POD.x + 0.38, 0.92, POD.z + 0.38] },
    // The kitchen counter.
    { surface: "metal", min: [6.85, 0, -6.95], max: [7.5, 0.88, -4.3] },
    { surface: "counter", min: [6.8, 0.88, -6.97], max: [7.5, 0.93, -4.25] },
    { surface: "copper", min: [7.2, 1.7, -6.9], max: [7.5, 1.74, -4.4] },
    // A low stage for the wall screen, and a frame of light around the screen.
    { surface: "pink", min: [-0.98, 0.72, -8.5], max: [4.18, 3.54, -8.47] },
    { surface: "metal", min: [-0.94, 0.76, -8.5], max: [4.14, 3.5, -8.45] },
    // Open ceiling: ducts and tracks.
    { surface: "copper", min: [-6.9, 3.75, -8.5], max: [-6.4, 4.15, 8.5] },
    { surface: "metal", min: [-7.5, 3.95, -3.1], max: [7.5, 4.05, -3] },
    { surface: "metal", min: [-7.5, 3.95, 2.9], max: [7.5, 4.05, 3] },
    { surface: "metal", min: [0.4, 3.95, TABLE.z - 0.04], max: [4.8, 4.05, TABLE.z + 0.04] },
    { surface: "light", min: [-3.7, 4.02, 5.2], max: [-3.5, 4.05, 7.8] },
  ],
  furniture: [
    ...pod.furniture,
    { piece: "communal-table", ...TABLE },
    ...places,
    { piece: "succulent", x: TABLE.x, y: 0.76, z: TABLE.z + 0.02 },
    { piece: "cup", x: TABLE.x - 0.5, y: 0.76, z: TABLE.z - 0.2, rot: 50 },
    { piece: "cup", x: TABLE.x + 1.1, y: 0.76, z: TABLE.z + 0.05, rot: 170 },
    ...[-1.5, 0, 1.5].map((dx) => ({ piece: "globe-lamp", x: TABLE.x + dx, y: 3.95, z: TABLE.z, scale: 0.8 })),
    ...[-1.5, 0, 1.5].map((dx) => ({ piece: "pendant", x: 3.9 + dx * 0.55, y: 3.95, z: 5.6 + dx * 0.5 })),
    ...nook,
    { piece: "pendant", x: NOOK.x, y: 3.95, z: NOOK.z },
    { piece: "pendant", x: POD.x, y: 3.95, z: POD.z },
    { piece: "snake-plant", x: POD.x, y: 0.9, z: POD.z, scale: 0.85 },
    // Welcome lounge by the windows.
    { piece: "couch-corner", x: 5.35, z: 6.5, rot: 180 },
    { piece: "coffee-table", x: 4.1, z: 5.2 },
    { piece: "lounge-chair", x: 2.35, z: 5.4, rot: 75 },
    { piece: "lounge-chair", x: 4.4, z: 3.75, rot: 8 },
    { piece: "cup", x: 3.9, y: 0.39, z: 5.15, rot: 80 },
    { piece: "books-lean", x: 4.4, y: 0.39, z: 5.25, rot: 20 },
    { piece: "leaf-plant", x: 6.6, z: 3, scale: 0.8 },
    { piece: "leaf-plant", x: 0.2, z: 7.4, rot: 90, scale: 0.75 },
    // Reception.
    { piece: "laptop", x: -3.9, y: 1.06, z: 3.72, rot: 180 },
    { piece: "succulent", x: -2.75, y: 1.06, z: 3.85 },
    { piece: "shelves", x: -7.22, z: 5.3, rot: 90 },
    { piece: "books-row", x: -7.22, y: 1.06, z: 5.7, rot: 90 },
    { piece: "books-row", x: -7.22, y: 0.62, z: 4.9, rot: 90 },
    { piece: "books-lean", x: -7.22, y: 1.5, z: 5.3, rot: 90 },
    { piece: "succulent", x: -7.22, y: 1.5, z: 4.85 },
    { piece: "snake-plant", x: -7, z: 6.6 },
    { piece: "snake-plant", x: -1.7, z: 8, rot: 40 },
    ...frames.map(({ x, z }) => ({ piece: "picture-frame", x, y: 1.15, z, rot: 90 })),
    // Stage: sofas and armchairs in an arc in front of the wall screen.
    { piece: "credenza", x: 1.6, z: -8.15 },
    { piece: "speaker", x: -1.35, z: -8.15 },
    { piece: "speaker", x: 4.55, z: -8.15 },
    { piece: "couch", x: 1.6, z: -4.2, rot: 180 },
    { piece: "lounge-chair", x: -0.7, z: -4.9, rot: 145 },
    { piece: "lounge-chair", x: 3.9, z: -4.9, rot: 215 },
    { piece: "round-table", x: 1.6, z: -5.9, scale: 0.55 },
    { piece: "succulent", x: 1.6, y: 0.41, z: -5.9 },
    { piece: "zigzag-shelf", x: -2.6, z: -8.33 },
    { piece: "books-row", x: -2.65, y: 0.47, z: -8.33 },
    { piece: "books-lean", x: -2.55, y: 1.24, z: -8.33 },
    // Kitchen.
    { piece: "fridge", x: 7.05, z: -7.95, rot: -90 },
    { piece: "coffee-machine", x: 7.15, y: 0.93, z: -6.3, rot: -90 },
    ...[-5.6, -5.4, -5.2].map((z) => ({ piece: "cup", x: 7.15, y: 0.93, z, rot: 200 })),
    ...[-6.5, -6.2, -5.9, -5.6].map((z) => ({ piece: "cup", x: 7.35, y: 1.74, z, rot: 200 })),
    { piece: "bin", x: 7.15, z: -3.9 },
    // The practice kiosk between the reception and the shared table.
    { piece: "round-table", x: -0.2, z: 3.6, scale: 1.25 },
    { piece: "laptop", x: -0.2, y: 0.925, z: 3.55, scale: 1.2 },
    { piece: "corkboard", x: -7.44, y: 1.25, z: -4.3, rot: 90 },
  ],
  screens: [
    ...pod.screens,
    ...posters,
    { tile: "rest-api", x: 1.6, y: 2.13, z: -8.43, rot: 0, width: 4.6, height: 2.59, lit: true },
    { tile: "middleware", x: -7.46, y: 1.75, z: -6.6, rot: 90, width: 2.4, height: 1.35, lit: false },
  ],
  signs: [
    { text: "Express.js", x: -3.6, y: 2.2, z: 2.54, rot: 0, size: 0.6, color: "#ffd3e6" },
    { text: "API DEVELOPMENT STUDIO", x: -3.6, y: 1.68, z: 2.54, rot: 0, size: 0.15, color: "#f3dbe6" },
    { text: "res.json()", x: -3.6, y: 2.05, z: 2.31, rot: 180, size: 0.5, color: "#ffd3e6" },
    { text: "SMALL ROUTES · CLEAR ERRORS", x: -3.6, y: 1.6, z: 2.31, rot: 180, size: 0.12, color: "#f3dbe6" },
  ],
  lamps: [
    { x: -3.6, y: 3.2, z: 5.4, color: "#ffe6d2", intensity: 21, distance: 9 },
    { x: 2.6, y: 2.3, z: 0.4, color: "#ffdcb8", intensity: 21, distance: 9 },
    { x: -4.6, y: 2.6, z: -1.2, color: "#ffdcc8", intensity: 18, distance: 8 },
    { x: 1.6, y: 2.4, z: -6.6, color: "#e8a5ff", intensity: 18, distance: 9 },
    { x: 4.4, y: 2.9, z: 5.2, color: "#ffcfa0", intensity: 15, distance: 8 },
  ],
  ambient: { sky: "#efdfe6", ground: "#5b4a4e", intensity: 1.15, environment: 0.4 },
  entry: { x: -3.2, z: 5.7 },
  spots: [
    { id: "expressjs-interior-exit", kind: "exit", x: -3.6, z: 7.6, radius: 1.4 },
  ],
  racks: [],
  laptopTiles: ["api-client", "code-route", "code-middleware", "tests"],
};
