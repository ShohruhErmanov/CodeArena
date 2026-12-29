import type { InteriorPlan } from "./types";

/** Footprint and height of the pieces that stand in the way, metres: [width, height, depth] at rot 0. Checked against the files by tests/assets/offices.test.ts. */
const SOLID_PIECES: Readonly<Record<string, readonly [number, number, number]>> = {
  desk: [2, 0.79, 0.95],
  "studio-desk": [1.6, 0.74, 0.8],
  "meeting-table": [3.2, 0.75, 1.25],
  "communal-table": [4.4, 0.76, 1.3],
  "round-table": [1.15, 0.74, 1.15],
  "coffee-table": [1.2, 0.42, 1.1],
  sofa: [2.15, 0.84, 0.97],
  couch: [2.2, 0.85, 1],
  "couch-corner": [2.7, 0.86, 2],
  shelves: [2.35, 2.31, 0.72],
  "zigzag-shelf": [0.87, 2, 0.23],
  credenza: [2.44, 0.68, 0.52],
  "coffee-cart": [1.65, 1.72, 0.79],
  fridge: [0.82, 1.75, 0.81],
  speaker: [0.47, 0.95, 0.43],
  "lounge-chair": [0.95, 1.1, 0.95],
  "office-chair": [0.6, 1.13, 0.6],
  "studio-chair": [0.55, 1.05, 0.55],
  "potted-plant": [0.7, 1.14, 0.7],
  "snake-plant": [0.42, 1.15, 0.42],
  "leaf-plant": [0.8, 1.35, 0.8],
  bin: [0.37, 0.42, 0.37],
  // The starter home (scripts/blender/starter_home.py).
  bed: [1.4, 0.95, 2.1],
  nightstand: [0.46, 0.5, 0.44],
  wardrobe: [1.2, 2, 0.62],
  "home-desk": [1.6, 0.74, 0.76],
  "home-chair": [0.6, 0.98, 0.56],
  computer: [0.2, 0.435, 0.44],
  bookcase: [0.8, 1.8, 0.3],
  kitchenette: [1.6, 1.13, 0.6],
  "home-armchair": [0.78, 0.8, 0.74],
  "home-plant": [0.55, 0.95, 0.55],
};

/** The dearer homes and what can be bought for them (scripts/blender/home_furniture.py). */
const HOME_FURNITURE: typeof SOLID_PIECES = {
  "large-bed": [1.8, 1.06, 2.15],
  kitchen: [3, 2.1, 0.64],
  "kitchen-island": [1.8, 1.02, 0.8],
  "bar-stool": [0.38, 0.7, 0.38],
  "dining-table": [1.7, 1.19, 0.85],
  "dining-chair": [0.45, 0.83, 0.47],
  "home-sofa": [2.2, 0.84, 0.9],
  "low-table": [1.1, 0.47, 0.55],
  television: [1.8, 1.46, 0.43],
  fireplace: [1.6, 1.37, 0.5],
  piano: [1.52, 1.26, 0.62],
  "piano-stool": [0.52, 0.5, 0.32],
  workstation: [0.24, 0.51, 0.5],
  "ergonomic-chair": [0.64, 1.21, 0.64],
  "reading-chair": [0.8, 1.06, 0.94],
  loveseat: [1.5, 0.8, 0.85],
  monstera: [0.6, 0.96, 0.6],
  "olive-tree": [0.5, 1.77, 0.5],
  "floor-lamp": [0.42, 1.6, 0.42],
  "arc-lamp": [0.36, 2.08, 0.36],
  aquarium: [1, 1.26, 0.45],
  telescope: [0.62, 1.48, 1.02],
};
/** On a wall, a table or the floor: nobody bumps into these. */
const FLAT = new Set(["second-monitor", "coffee-machine", "round-rug", "woven-rug", "framed-print", "wood-relief"]);
export const hangsOrLies = (piece: string): boolean => FLAT.has(piece);
/** Whether a piece is in the second file of the homes. */
export const isHomeFurniture = (piece: string): boolean => FLAT.has(piece) || Object.hasOwn(HOME_FURNITURE, piece);

/** Pieces that turn about their own middle: a circle stands in for them, so any angle works. */
const ROUND = new Set(["lounge-chair", "office-chair", "studio-chair", "round-table", "potted-plant", "snake-plant", "leaf-plant", "bin", "home-chair", "home-armchair", "home-plant", "bar-stool", "dining-chair", "ergonomic-chair", "monstera", "olive-tree", "floor-lamp", "arc-lamp"]);
export const isRound = (piece: string): boolean => ROUND.has(piece);

/** The studio's own models behind a shared name. */
const STUDIO_PIECES: typeof SOLID_PIECES = { shelves: [1.3, 1.9, 0.42], "coffee-table": [1.2, 0.39, 0.6] };

export function pieceSize(asset: InteriorPlan["asset"] | "homeFurniture", piece: string): readonly [number, number, number] | undefined {
  return (asset === "expressStudio" ? STUDIO_PIECES[piece] : undefined) ?? SOLID_PIECES[piece] ?? HOME_FURNITURE[piece];
}

export const RACK = { width: 0.8, height: 2.15, depth: 1 } as const;
