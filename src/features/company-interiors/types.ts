/**
 * Shape of data/<company>.layout.json, the one description of an interior. Blender builds the rooms from it
 * (scripts/blender/company_interior.py) and the app the collision, doors, furniture and interactions.
 * Coordinates are metres in the building's own frame: x east, z south, y up from the pavement; `rot` in degrees, 0 = facing south.
 */
export type Point = readonly [x: number, z: number];
/** minX, minZ, maxX, maxZ. */
export type RectSpec = readonly [number, number, number, number];

export interface FloorSpec {
  id: string;
  level: number;
  y: number;
  ceiling: number;
  /** The floor plan: half the width of a square one, a rectangle, or the radius of a round one. */
  half?: number;
  rect?: RectSpec;
  round?: number;
  /** Porch of a round floor, south of the circle, up to the entrance. */
  porch?: RectSpec;
  /** Openings in this floor (and in the ceiling below it) besides stairs and lift: one looks down into the storey below. */
  voids?: readonly RectSpec[];
  /** What closes the storey seen from inside (Blender only): glass in frames, a wall with windows, or a wall. */
  facade?: Partial<Record<"north" | "south" | "west" | "east" | "ring", "glass" | "windows" | "solid">>;
  finish: string;
}

export interface RoomSpec {
  id: string;
  floor: string;
  /** minX, minZ, maxX, maxZ. The first room that contains a point owns it. */
  rect: RectSpec;
  /** Brightness of the furniture, 1 = the lobby. */
  light: number;
  finish?: string;
}

export type WallKind = "timber" | "solid" | "glass" | "rail";

export interface WallSpec {
  id: string;
  kind: WallKind;
  from: Point;
  to: Point;
  floor?: string;
  /** Walls of the stair and lift core run through several floors. */
  core?: boolean;
  y?: readonly [number, number];
}

/** Cosmetic: decides whether a virtual door opens, not what the server returns. */
export type DoorAccess = "public" | "signed-in";

export interface DoorSpec {
  id: string;
  wall: string;
  /** Middle of the doorway along the wall. */
  at: number;
  /** Which end of the doorway carries the hinges: -1 = the lower coordinate. */
  hinge: -1 | 1;
  access: DoorAccess;
}

export interface ItemSpec {
  id: string;
  piece: string;
  floor: string;
  at: Point;
  rot?: number;
  y?: number;
}

export type StaffRole = "receptionist" | "recruiter" | "developer" | "teamLead" | "projectManager" | "ceo" | "instructor" | "librarian" | "engineer" | "researcher" | "maintainer" | "host" | "curator";

export interface StaffSpec {
  id: string;
  role: StaffRole;
  floor: string;
  at: Point;
  rot: number;
  pose: "stand" | "sit";
  model: string;
}

/** A square or round post from floor to ceiling. */
export interface ColumnSpec {
  floor: string;
  at: Point;
  size: number;
  round?: boolean;
}

/** A raised part of a floor: a stage or a step of the stands. Up to 0.4 m one can step onto it. */
export interface PlatformSpec {
  id: string;
  floor: string;
  rect: RectSpec;
  height: number;
  finish: string;
}

/** Letters on a wall; the wall is behind them. `y` above the floor. Drawn by Blender only. */
export interface LabelSpec {
  text: string;
  floor: string;
  at: Point;
  y: number;
  size: number;
  rot?: number;
  material?: string;
}

export interface StairsSpec {
  x: readonly [number, number, number];
  z: readonly [number, number, number];
  flights: { from: string; to: string; steps: number }[];
}

export interface LiftSpec {
  id: string;
  center: Point;
  shaft: Point;
  cab: readonly [number, number, number];
  door: number;
  frontZ: number;
  lobbyZ: number;
  /** Back wall of the shaft, and the top speed in m/s (default 1.7). */
  back: number;
  /** The same on the top floor, where the outer wall may stand further out. */
  topBack?: number;
  speed?: number;
}

export type ObjectKind =
  | "reception"
  | "directory"
  | "coffee"
  | "servers"
  | "computer"
  | "roadmap"
  | "bookshelf"
  | "projects"
  | "career"
  | "staff"
  | "skills"
  | "exhibit"
  | "stage"
  | "view";

export interface ObjectSpec {
  id: string;
  kind: ObjectKind;
  floor: string;
  at: Point;
  radius: number;
  look: Point;
  staff?: string;
}

export interface InteriorLayout {
  buildingId: string;
  floors: FloorSpec[];
  rooms: RoomSpec[];
  entrance: { z: number; width: number; leaf: number; height: number; outside: Point; inside: Point };
  /** Paving in front of the door, above the ground of the city. */
  apron: { rect: RectSpec; y: number }[];
  /** How many storeys show through the glass from the street (default 1). */
  seen?: number;
  /** The colours of this building: library materials of its rooms (Blender) and of the shared furniture replaced by others. */
  theme?: { rooms?: Readonly<Record<string, string>>; furniture?: Readonly<Record<string, string>> };
  stairs?: StairsSpec;
  lift?: LiftSpec;
  columns?: ColumnSpec[];
  platforms?: PlatformSpec[];
  labels?: LabelSpec[];
  walls: WallSpec[];
  doors: DoorSpec[];
  items: ItemSpec[];
  staff: StaffSpec[];
  interactions: ObjectSpec[];
}
