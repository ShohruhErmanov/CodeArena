/**
 * The Backend District: the northern boulevard between the Learning and Tech districts, on both sides of the
 * north avenue. Its buildings and furniture are third-party CC0 models (assets-src/third-party/README.md), combined
 * into public/assets/3d/districts/backend-district.glb by scripts/assets/build-backend-district.mjs and placed here.
 * World coordinates in metres, three.js axes (x east, z south); a yaw of 0 turns a piece's front to +Z (south).
 *
 * Only the Node.js Building can be entered (`nodejs-building` in buildings.ts). The plots further north are left
 * free for later technology buildings (Express, NestJS, PostgreSQL, Prisma).
 */

export type BackendPiece =
  | "skyscraper-glass"
  | "skyscraper-ribbed"
  | "skyscraper-corner"
  | "skyscraper-wide"
  | "tower-stacked"
  | "tower-slim"
  | "office-large"
  | "streetlight-double"
  | "tree"
  | "bush"
  | "bench"
  | "satellite-dish"
  | "roof-radar"
  | "roof-antenna"
  | "air-conditioner"
  | "metal-fence"
  | "solar-panels";

/** Width (x), height and depth (z) of each piece in the file; checked against the file by tests/assets. */
export const PIECE_SIZE: Record<BackendPiece, readonly [number, number, number]> = {
  "skyscraper-glass": [1.24, 4.48, 1.24],
  "skyscraper-ribbed": [1.24, 4.08, 1.24],
  "skyscraper-corner": [1.24, 5.5, 1.368],
  "skyscraper-wide": [1.24, 2.88, 1.24],
  "tower-stacked": [0.5, 2.1, 0.5],
  "tower-slim": [0.5, 1.85, 0.5],
  "office-large": [2.04, 1.5, 0.845],
  "streetlight-double": [1.351, 2.649, 1.186],
  tree: [3.728, 5.568, 2.264],
  bush: [2.069, 1.188, 2.065],
  bench: [0.665, 0.316, 0.242],
  "satellite-dish": [0.7, 0.616, 0.7],
  "roof-radar": [1.627, 2.713, 1.649],
  "roof-antenna": [1.412, 3.543, 1.433],
  "air-conditioner": [1.038, 0.686, 0.771],
  "metal-fence": [3.549, 2.875, 0.115],
  "solar-panels": [4, 3.069, 4],
};

/** How a piece blocks the player: a box around its footprint, a thin post at its centre, or nothing. */
export type Solid = "box" | "post" | "none";

/** Colour of the windows and trims: Node.js green on its building, electric blue elsewhere. */
export type Accent = "node" | "blue";

export interface BackendPlacement {
  piece: BackendPiece;
  x: number;
  z: number;
  /** Height of its base: 0 on the ground, a roof height for rooftop units. */
  y?: number;
  /** Quarter turns only, so footprints stay axis-aligned. */
  quarterTurns?: 0 | 1 | 2 | 3;
  /** Drawn height, metres; the piece is scaled uniformly to it. */
  height: number;
  solid: Solid;
  accent?: Accent;
}

/** Inside these bounds the player is in the Backend District (districts.ts). */
export const BACKEND_BOUNDS = { minX: -29.5, maxX: 29.5, minZ: -130, maxZ: -36 } as const;

/** The Node.js Building. Its door faces south, towards the Tech street and the plaza. */
const NODEJS_HEIGHT = 44;
const NODEJS_CENTER = [19, -97] as const;

export const BACKEND_BUILDINGS: readonly BackendPlacement[] = [
  { piece: "skyscraper-glass", x: NODEJS_CENTER[0], z: NODEJS_CENTER[1], height: NODEJS_HEIGHT, solid: "box", accent: "node" },
  { piece: "skyscraper-corner", x: -19, z: -58, height: 38, solid: "box" },
  { piece: "skyscraper-ribbed", x: -21, z: -82, height: 30, solid: "box" },
  { piece: "tower-stacked", x: -12.5, z: -76, height: 18, solid: "box" },
  { piece: "skyscraper-wide", x: -20, z: -104, height: 22, solid: "box" },
  { piece: "tower-slim", x: -13, z: -123, height: 16, solid: "box" },
  { piece: "office-large", x: 19, z: -52, height: 12, solid: "box" },
  { piece: "tower-stacked", x: 13, z: -123, height: 15, solid: "box" },
];

/** Lamps, planting, benches and the rooftop and yard equipment of a backend quarter. */
export const BACKEND_PROPS: readonly BackendPlacement[] = [
  // Lamps along the plots and around the Node.js plaza.
  ...[-48, -67, -92, -113].map((z): BackendPlacement => ({ piece: "streetlight-double", x: -11, z, height: 6, solid: "post" })),
  ...[
    [11, -62],
    [11, -79],
    [27, -79],
    [11, -110],
  ].map(([x, z]): BackendPlacement => ({ piece: "streetlight-double", x: x!, z: z!, height: 6, solid: "post" })),
  // Trees between the towers.
  ...[
    [-25, -70],
    [-26, -92],
    [-27, -114],
    [14, -41],
    [25, -41],
    [27, -63],
    [26.5, -106.5],
  ].map(([x, z]): BackendPlacement => ({ piece: "tree", x: x!, z: z!, height: 7, solid: "post" })),
  // The plaza in front of the Node.js Building.
  { piece: "bush", x: 11.5, z: -88, height: 1.2, solid: "none" },
  { piece: "bush", x: 26.5, z: -88, height: 1.2, solid: "none" },
  { piece: "bush", x: -11, z: -58, height: 1.2, solid: "none" },
  { piece: "bush", x: -11, z: -104, height: 1.2, solid: "none" },
  { piece: "bench", x: 14.5, z: -81, height: 0.9, solid: "box" },
  { piece: "bench", x: 23.5, z: -81, height: 0.9, solid: "box" },
  // Rooftop units on the office building.
  { piece: "satellite-dish", x: 14, z: -52, y: 12, height: 2.4, solid: "none" },
  { piece: "air-conditioner", x: 22, z: -50.5, y: 12, height: 1.2, solid: "none" },
  { piece: "air-conditioner", x: 25, z: -53, y: 12, height: 1.2, solid: "none" },
  // The equipment yard north of the Node.js Building.
  { piece: "roof-radar", x: 18, z: -118, height: 6, solid: "box" },
  { piece: "satellite-dish", x: 25, z: -118, height: 4, solid: "box" },
  { piece: "roof-antenna", x: 22, z: -126, height: 8, solid: "post" },
  ...[16.5, 19.5, 22.5, 25.5].map((x): BackendPlacement => ({ piece: "metal-fence", x, z: -110, height: 2.4, solid: "box" })),
  { piece: "solar-panels", x: -23.5, z: -121, height: 3, solid: "box" },
];

/** Uniform scale that gives a placement its height. */
export const scaleOf = (p: BackendPlacement): number => p.height / PIECE_SIZE[p.piece][1];

/** Footprint (x, z) of a placement in metres, turned with it. */
export function footprintOf(p: BackendPlacement): readonly [number, number] {
  const [w, , d] = PIECE_SIZE[p.piece];
  const s = scaleOf(p);
  return (p.quarterTurns ?? 0) % 2 === 0 ? [w * s, d * s] : [d * s, w * s];
}

const nodejs = BACKEND_BUILDINGS[0]!;
const round = (value: number) => Math.round(value * 100) / 100;

/** What buildings.ts needs to know about the Node.js Building. */
export const NODEJS_TOWER = {
  center: NODEJS_CENTER,
  size: footprintOf(nodejs).map(round) as unknown as readonly [number, number],
  height: NODEJS_HEIGHT,
} as const;

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Paving of the plots, just above the grass. It stops short of the avenue's own pavement (|x| < 8), whose
 * benches and trees stay where they are, and of the Learning and Tech side streets that cross the district.
 */
export const BACKEND_PAVING: readonly Rect[] = [
  // The Learning District's trees and lamp stand at the corner west of x = -25.5, north to z = -60.
  { minX: -25.5, maxX: -9.5, minZ: -60, maxZ: -44.6 },
  { minX: -29.5, maxX: -9.5, minZ: -130, maxZ: -60 },
  { minX: 9.5, maxX: 29.5, minZ: -68.6, maxZ: -36 },
  { minX: 9.5, maxX: 29.5, minZ: -130, maxZ: -75.4 },
];
export const BACKEND_PAVING_HEIGHT = 0.02;

/** On the district's paving: pedestrians walk there, and no grass grows through it. */
export const onBackendPaving = (x: number, z: number): boolean => BACKEND_PAVING.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);

/** Lit lines in the paving, like the traces of a circuit board: the district's mark. Width 0.18 m. */
export const BACKEND_TRACES: readonly Rect[] = [
  { minX: -9.89, maxX: -9.71, minZ: -130, maxZ: -44.6 },
  { minX: 9.71, maxX: 9.89, minZ: -68.6, maxZ: -36 },
  { minX: 9.71, maxX: 9.89, minZ: -130, maxZ: -75.4 },
  // The lit path from the Tech street to the door of the Node.js Building.
  { minX: NODEJS_CENTER[0] - 0.09, maxX: NODEJS_CENTER[0] + 0.09, minZ: NODEJS_CENTER[1] + footprintOf(nodejs)[1] / 2, maxZ: -75.4 },
  { minX: 9.71, maxX: 29.5, minZ: -75.49, maxZ: -75.31 },
  { minX: -25.5, maxX: -9.71, minZ: -44.69, maxZ: -44.51 },
];

/** A solid part as an axis-aligned box: what the player, the pedestrians and the birds avoid. */
export interface Solid3 extends Rect {
  id: string;
  height: number;
}

const POST_RADIUS = 0.35;

/** Every solid part of the district except the Node.js Building, which buildings.ts lists like the other landmarks. */
export const BACKEND_SOLIDS: readonly Solid3[] = [...BACKEND_BUILDINGS.slice(1), ...BACKEND_PROPS]
  .filter((p) => p.solid !== "none")
  .map((p, index) => {
    const [w, d] = p.solid === "post" ? [POST_RADIUS * 2, POST_RADIUS * 2] : footprintOf(p);
    return {
      id: `backend-${index}-${p.piece}`,
      minX: p.x - w / 2,
      maxX: p.x + w / 2,
      minZ: p.z - d / 2,
      maxZ: p.z + d / 2,
      height: (p.y ?? 0) + p.height,
    };
  });

/** Roofs of the buildings that are not landmarks, for the birds' safe height. */
export const BACKEND_ROOFS: readonly Solid3[] = BACKEND_SOLIDS.filter((s) => s.height > 10);
