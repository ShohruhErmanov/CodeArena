/**
 * The developer campus: what stands on the ground between the towers of the Backend District. Five courtyards, each
 * with a colour of its own: one in front of the Node.js Building, one around the Express.js Building with an open-air
 * classroom behind it, a fountain garden, and two terraces at the office. The buildings, lamps, trees and paving stay
 * in backendDistrict.ts. Same models, axes and units as there; the ways to both doors are kept free.
 */
import { BACKEND_BUILDINGS, EXPRESS_TOWER, footprintOf, NODEJS_TOWER, type BackendPlacement, type Rect, type Solid3 } from "./backendDistrict";

export type CourtyardId = "node" | "express" | "classroom" | "fountain" | "terrace" | "arrival";

/** A flat lit line in the paving. */
export type Inlay = { kind: "ring"; x: number; z: number; radius: number; sides: number } | ({ kind: "strip" } & Rect);

export interface CampusSign {
  text: string;
  x: number;
  y: number;
  z: number;
  size: number;
  /** Leans back with the board it is written on, radians. */
  tilt: number;
  /** Lines centred instead of left-aligned like code. */
  centred?: boolean;
}

export interface Courtyard {
  id: CourtyardId;
  /** Lit lines and lettering. */
  color: string;
  center: readonly [number, number];
  placements: readonly BackendPlacement[];
  inlays: readonly Inlay[];
  signs: readonly CampusSign[];
}

type Turn = 0 | 1 | 2 | 3;
type Accent = NonNullable<BackendPlacement["accent"]>;
/** Upholstery per accent, multiplied with the white fabric of the models. */
const FABRIC: Record<Accent, string> = { node: "#74b06c", express: "#e79cc2", blue: "#7f9fd0" };
const TABLE = 0.75;

const piece = (name: BackendPlacement["piece"], x: number, z: number, height: number, rest: Partial<BackendPlacement> = {}): BackendPlacement => ({ piece: name, x, z, height, solid: "box", ...rest });

/** A chair looking +Z, turned: 1 looks east, 2 north, 3 west. */
const chair = (x: number, z: number, quarterTurns: Turn) => piece("cafe-chair", x, z, 0.95, { quarterTurns });
const onTable = (name: "laptop" | "cup", x: number, z: number, height: number, accent: Accent, quarterTurns: Turn = 0) => piece(name, x, z, height, { y: TABLE, solid: "none", accent, quarterTurns });

/** Work table for four with two open laptops and a cup. */
const workTable = (x: number, z: number, accent: Accent): BackendPlacement[] => [
  piece("long-table", x, z, TABLE),
  chair(x - 0.5, z - 0.86, 0),
  chair(x + 0.5, z - 0.86, 0),
  chair(x - 0.5, z + 0.86, 2),
  chair(x + 0.5, z + 0.86, 2),
  // The models' fronts look north, so a laptop used from the south side is turned round.
  onTable("laptop", x - 0.5, z - 0.22, 0.23, accent),
  onTable("laptop", x + 0.5, z + 0.22, 0.23, accent, 2),
  onTable("cup", x + 0.1, z - 0.2, 0.11, accent),
];

/** Round café table with chairs to the east and west, one laptop. */
const cafeTable = (x: number, z: number, accent: Accent): BackendPlacement[] => [
  piece("round-table", x, z, TABLE),
  chair(x - 0.95, z, 1),
  chair(x + 0.95, z, 3),
  onTable("laptop", x - 0.25, z, 0.23, accent, 1),
  onTable("cup", x + 0.3, z + 0.12, 0.11, accent),
];

/** Picnic table with a chair on each long side. */
const picnicTable = (x: number, z: number, accent: Accent): BackendPlacement[] => [
  piece("picnic-table", x, z, TABLE),
  chair(x - 0.4, z - 0.86, 0),
  chair(x + 0.4, z + 0.86, 2),
  onTable("cup", x - 0.3, z - 0.15, 0.11, accent),
  onTable("cup", x + 0.35, z + 0.1, 0.11, accent),
];

const pot = (x: number, z: number) => piece("large-pot", x, z, 0.6);
const leafPot = (x: number, z: number): BackendPlacement[] => [pot(x, z), piece("leaf-plant", x, z, 0.85, { y: 0.5, solid: "none" })];
const flowerPot = (x: number, z: number): BackendPlacement[] => [
  pot(x, z),
  piece("flowers", x - 0.16, z + 0.05, 1, { y: 0.5, solid: "none" }),
  piece("flowers", x + 0.18, z - 0.06, 0.8, { y: 0.5, solid: "none", quarterTurns: 1 }),
];
const hedge = (x: number, z: number, quarterTurns: Turn = 0) => piece("hedge", x, z, 0.9, { quarterTurns });
const totem = (x: number, z: number) => piece("light-totem", x, z, 2.2);
const seat = (name: "lounge-sofa" | "lounge-chair" | "corner-sofa", x: number, z: number, accent: Accent, quarterTurns: Turn) =>
  piece(name, x, z, name === "lounge-chair" ? 0.8 : 0.75, { quarterTurns, tint: FABRIC[accent] });
const lowTable = (x: number, z: number) => piece("round-table", x, z, 0.42);
const bin = (x: number, z: number) => piece("bin", x, z, 0.85);

/** Lettering on the south side of an information board `height` metres high. The model's board leans back. */
function boardText(x: number, z: number, height: number, text: string, size: number): CampusSign {
  return { text, x, y: height * 0.672, z: z + height * 0.152 + 0.03, size, tilt: -0.29 };
}
const totemText = (x: number, z: number, text: string): CampusSign => ({ text, x, y: 1.25, z: z + 0.5, size: 0.26, tilt: 0, centred: true });

const NODE_X = NODEJS_TOWER.center[0];
const NODE_DOOR = NODEJS_TOWER.center[1] + NODEJS_TOWER.size[1] / 2;
const EXPRESS_X = EXPRESS_TOWER.center[0];
const EXPRESS_DOOR = EXPRESS_TOWER.center[1] + EXPRESS_TOWER.size[1] / 2;
/** Half the width of the free way to a door, metres. */
export const DOOR_AISLE = 1.9;

const strip = (minX: number, maxX: number, minZ: number, maxZ: number): Inlay => ({ kind: "strip", minX, maxX, minZ, maxZ });

/** Broken lines on both sides of the way to the Express.js door: a request on its route. */
function expressDashes(): Inlay[] {
  const dashes: Inlay[] = [];
  for (let z = EXPRESS_DOOR + 0.3; z + 1 < -44.8; z += 1.7) {
    for (const side of [-1, 1]) {
      const x = EXPRESS_X + side * DOOR_AISLE;
      dashes.push(strip(x - 0.06, x + 0.06, z, z + 1));
    }
  }
  return dashes;
}

export const COURTYARDS: readonly Courtyard[] = [
  {
    // Node.js: a ring around a core, the event loop, in a hexagon like the Node.js mark.
    id: "node",
    color: "#7fd65a",
    center: [NODE_X, -83],
    placements: [
      piece("pedestal", 14.2, -84.7, 1),
      piece("orbit-sculpture", 14.2, -84.7, 4, { y: 0.95, solid: "none", accent: "node" }),
      totem(16.2, -77.2),
      totem(21.8, -77.2),
      ...leafPot(16.2, -90),
      ...leafPot(21.8, -90),
      ...cafeTable(23.6, -84.8, "node"),
      ...cafeTable(26.8, -84.8, "node"),
      ...[-81.8, -84.3, -86.8].map((z) => hedge(28.9, z, 1)),
      ...flowerPot(11.1, -81.2),
      piece("info-board", 23.7, -78, 2.2),
      bin(25.9, -81.1),
      piece("snake-plant", 13.6, -90.2, 1.4),
      piece("snake-plant", 24.4, -90.2, 1.4),
    ],
    inlays: [
      { kind: "ring", x: 14.2, z: -84.7, radius: 2.7, sides: 6 },
      { kind: "ring", x: 14.2, z: -84.7, radius: 1.5, sides: 6 },
      strip(NODE_X - DOOR_AISLE - 0.06, NODE_X - DOOR_AISLE + 0.06, NODE_DOOR, -75.4),
      strip(NODE_X + DOOR_AISLE - 0.06, NODE_X + DOOR_AISLE + 0.06, NODE_DOOR, -75.4),
    ],
    signs: [totemText(16.2, -77.2, "event\nloop"), totemText(21.8, -77.2, "async\nI/O"), boardText(23.7, -78, 2.2, 'import http from\n  "node:http";\n\nhttp.createServer()\n  .listen(3000);', 0.125)],
  },
  {
    // Express.js: two strands wound around each other, request and response through the middleware.
    id: "express",
    color: "#ff9ecb",
    center: [EXPRESS_X, -49],
    placements: [
      piece("helix-sculpture", -13.2, -49.6, 4.6, { accent: "express" }),
      totem(-16.2, -46),
      totem(-21.8, -46),
      ...flowerPot(-16.3, -52.4),
      ...flowerPot(-21.7, -52.4),
      seat("lounge-sofa", -24.6, -49.3, "express", 3),
      seat("lounge-chair", -23.1, -51.2, "express", 2),
      seat("lounge-chair", -23.1, -47.4, "express", 0),
      lowTable(-23.2, -49.3),
      piece("info-board", -11.2, -53.4, 2.2),
      piece("snake-plant", -14.2, -55, 1.4),
      piece("snake-plant", -14.2, -61, 1.4),
      bin(-14.3, -52.6),
    ],
    inlays: [{ kind: "ring", x: -13.2, z: -49.6, radius: 1.75, sides: 48 }, { kind: "ring", x: -13.2, z: -49.6, radius: 2.1, sides: 48 }, ...expressDashes()],
    signs: [totemText(-16.2, -46, "req\nres"), totemText(-21.8, -46, "next()"), boardText(-11.2, -53.4, 2.2, 'app.get("/tasks",\n  (req, res) =>\n    res.json(tasks)\n);', 0.125)],
  },
  {
    // The open-air classroom in the shade behind the Express.js Building.
    id: "classroom",
    color: "#ff9ecb",
    center: [-19, -69.5],
    placements: [
      ...workTable(-21.6, -67.2, "express"),
      ...workTable(-17.4, -67.2, "express"),
      ...workTable(-21.6, -71.8, "express"),
      ...workTable(-17.4, -71.8, "express"),
      ...[-25.4, -22.9, -20.4, -17.9].map((x) => hedge(x, -75.6)),
      ...[-66.5, -73].map((z) => hedge(-28, z, 1)),
      seat("corner-sofa", -12.2, -71.6, "express", 2),
      lowTable(-14.4, -69.8),
      ...leafPot(-14.2, -64.4),
      ...flowerPot(-24.6, -64.4),
      bin(-15.2, -75.4),
    ],
    inlays: [strip(-24, -9.8, -69.56, -69.44)],
    signs: [],
  },
  {
    id: "fountain",
    color: "#5fa8ff",
    center: [-18.5, -92.8],
    placements: [
      piece("fountain", -18.5, -92.8, 2),
      piece("bench", -18.5, -88.6, 0.9),
      piece("bench", -18.5, -97, 0.9, { quarterTurns: 2 }),
      piece("bench", -14.1, -92.8, 0.9, { quarterTurns: 1 }),
      piece("bench", -22.9, -92.8, 0.9, { quarterTurns: 3 }),
      ...flowerPot(-14.4, -88.9),
      ...leafPot(-22.6, -88.9),
      ...leafPot(-14.4, -96.7),
      ...flowerPot(-22.6, -96.7),
      ...[-90, -92.5, -95].map((z) => hedge(-28.6, z, 1)),
    ],
    inlays: [{ kind: "ring", x: -18.5, z: -92.8, radius: 3.1, sides: 64 }],
    signs: [],
  },
  {
    // Behind the office: tables to work at, and a corner to rest in.
    id: "terrace",
    color: "#5fa8ff",
    center: [19, -62],
    placements: [
      piece("spiral-sculpture", 14, -58.4, 4.2),
      ...workTable(16.4, -64.6, "blue"),
      ...workTable(20.8, -64.6, "blue"),
      seat("corner-sofa", 25.6, -58.6, "blue", 1),
      lowTable(23.6, -59.8),
      seat("lounge-chair", 21.9, -59.6, "blue", 3),
      ...leafPot(18.6, -56.8),
      ...flowerPot(12, -66.6),
      bin(23.4, -66),
    ],
    inlays: [{ kind: "ring", x: 14, z: -58.4, radius: 1.6, sides: 48 }],
    signs: [],
  },
  {
    // The first thing seen on the way from the plaza.
    id: "arrival",
    color: "#5fa8ff",
    center: [18, -42],
    placements: [
      piece("info-board", 11.5, -38.6, 2.6),
      piece("signpost", 11.2, -42.2, 2.8),
      ...picnicTable(17.4, -44.6, "blue"),
      ...picnicTable(21.6, -44.6, "blue"),
      ...[17, 19.5, 22].map((x) => hedge(x, -37.2)),
      piece("bench", 19.5, -39, 0.9),
      ...flowerPot(14.8, -37.4),
      ...flowerPot(24.2, -37.4),
      bin(24.6, -44.4),
    ],
    inlays: [],
    signs: [boardText(11.5, -38.6, 2.6, "BACKEND\nCAMPUS\n\nExpress.js   left\nNode.js   right", 0.17)],
  },
];

/** Every solid piece of the campus. Low things, so the camera may look over and through them. */
export const CAMPUS_SOLIDS: readonly Solid3[] = COURTYARDS.flatMap((yard) =>
  yard.placements
    .filter((p) => p.solid !== "none")
    .map((p, index) => {
      const [w, d] = footprintOf(p);
      return { id: `backend-campus-${yard.id}-${index}-${p.piece}`, minX: p.x - w / 2, maxX: p.x + w / 2, minZ: p.z - d / 2, maxZ: p.z + d / 2, height: (p.y ?? 0) + p.height };
    }),
);

const rectOf = (x: number, z: number, [w, d]: readonly [number, number]): Rect => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });

/** The buildings' own footprints, for the checks that nothing leans on them. The Node.js Building is a landmark, not a piece. */
export const BUILDING_RECTS: readonly Rect[] = [
  rectOf(NODEJS_TOWER.center[0], NODEJS_TOWER.center[1], NODEJS_TOWER.size),
  ...BACKEND_BUILDINGS.map((b) => rectOf(b.x, b.z, footprintOf(b))),
];
