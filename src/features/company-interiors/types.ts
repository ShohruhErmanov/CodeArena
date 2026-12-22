/**
 * Shape of data/<company>.layout.json, the one description of an interior. Blender builds the rooms from it
 * (scripts/blender/company_interior.py) and the app the collision, doors, furniture and interactions.
 * Coordinates are metres in the building's own frame: x east, z south, y up from the pavement; `rot` in degrees, 0 = facing south.
 */
export type Point = readonly [x: number, z: number];

export interface FloorSpec {
  id: string;
  level: number;
  y: number;
  ceiling: number;
  /** Half the width of the (square) floor. */
  half: number;
  finish: string;
}

export interface RoomSpec {
  id: string;
  floor: string;
  /** minX, minZ, maxX, maxZ. The first room that contains a point owns it. */
  rect: readonly [number, number, number, number];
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

export type StaffRole = "receptionist" | "developer" | "teamLead" | "projectManager" | "ceo";

export interface StaffSpec {
  id: string;
  role: StaffRole;
  floor: string;
  at: Point;
  rot: number;
  pose: "stand" | "sit";
  model: string;
}

export type ObjectKind = "reception" | "directory" | "coffee" | "servers" | "computer" | "roadmap" | "bookshelf" | "projects" | "career" | "staff";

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
  stairs: { x: readonly [number, number, number]; z: readonly [number, number, number]; flights: { from: string; to: string; steps: number }[] };
  lift: { id: string; center: Point; shaft: Point; cab: readonly [number, number, number]; door: number; frontZ: number; lobbyZ: number };
  walls: WallSpec[];
  doors: DoorSpec[];
  items: ItemSpec[];
  staff: StaffSpec[];
  interactions: ObjectSpec[];
}
