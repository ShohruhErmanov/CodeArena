import type { AssetId } from "../../three/loaders/assetRegistry";

/** The buildings that can be walked into, by their building (and location) id. */
export type HomeId = "starter-home" | "improved-apartment" | "premium-apartment" | "luxury-home";
export type InteriorId = "nodejs-building" | "expressjs-building" | HomeId;

/**
 * A plan is in room coordinates, metres: x to the right, z towards the entrance wall (+Z, like the building's own
 * front), y above the floor, the origin in the middle of the floor. `rot` is in degrees about y; at 0 a piece faces +Z.
 */
export interface Placement {
  piece: string;
  x: number;
  z: number;
  y?: number;
  rot?: number;
  scale?: number;
}

/** A plain box of the shell: walls, partitions, counters, ceiling lights. */
export interface Slab {
  surface: string;
  min: readonly [number, number, number];
  max: readonly [number, number, number];
}

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type WallSide = "south" | "north" | "east" | "west";

/** An opening in a wall. `from`/`to` run along the wall (x for south and north, z for east and west). */
export interface Opening {
  wall: WallSide;
  from: number;
  to: number;
  sill: number;
  head: number;
}

/** A flat picture from the room's canvas: a lit screen, or a board that takes the room's light. */
export interface Screen {
  tile: string;
  x: number;
  y: number;
  z: number;
  rot: number;
  width: number;
  height: number;
  lit: boolean;
  /** Leaned back, degrees. */
  tilt?: number;
  /** The screen of a computer one can sit down at (computers/). */
  computer?: boolean;
}

export interface Sign {
  text: string;
  x: number;
  y: number;
  z: number;
  rot: number;
  size: number;
  color: string;
}

export interface Lamp {
  x: number;
  y: number;
  z: number;
  color: string;
  intensity: number;
  distance: number;
}

/** Where E does something inside. */
export interface Spot {
  id: string;
  kind: "exit";
  x: number;
  z: number;
  radius: number;
}

export interface SurfaceStyle {
  /** Name of a `surface:` material in the office's file; plain colour without it. */
  map?: string;
  color: string;
  /** Size of one repeat of the map, metres. */
  repeat?: number;
  roughness?: number;
  metalness?: number;
  opacity?: number;
  /** Lit by itself (ceiling lights). */
  glow?: number;
  /** The relief of the map only: its colours would fight the paint. */
  reliefOnly?: boolean;
}

export interface InteriorPlan {
  id: InteriorId;
  asset: Extract<AssetId, "nodeOffice" | "expressStudio" | "starterHome">;
  /** A second file with more pieces, loaded only where the plan needs one of them. */
  extra?: Extract<AssetId, "homeFurniture">;
  /** Set when a home has bought furniture in it: changes with what stands there. */
  look?: string;
  width: number;
  depth: number;
  height: number;
  door: { x: number; width: number; height: number };
  windows: readonly Opening[];
  /** Paint of each wall; `floor` and `ceiling` too. */
  walls: Record<WallSide | "floor" | "ceiling", string>;
  surfaces: Readonly<Record<string, SurfaceStyle>>;
  /** Rugs, tiled areas and lit lines on the floor. */
  floors: readonly (Rect & { surface: string })[];
  slabs: readonly Slab[];
  furniture: readonly Placement[];
  screens: readonly Screen[];
  signs: readonly Sign[];
  lamps: readonly Lamp[];
  /** Soft light from above and below, and how much of the sky's reflections comes in. */
  ambient: { sky: string; ground: string; intensity: number; environment: number };
  entry: { x: number; z: number };
  /** Beside the bed: where a new player begins. Without it, at the door. */
  wake?: { x: number; z: number };
  spots: readonly Spot[];
  /** Solids that are not furniture or slabs (server racks). */
  racks: readonly { x: number; z: number; rot: number }[];
  /** What the laptops show, in turn. */
  laptopTiles: readonly string[];
}

/** The places for bought furniture; codes of SLOTS in backend/src/config/homes.ts. */
export type SlotCode = "computer" | "monitor" | "chair" | "seat" | "rug" | "plant" | "lamp" | "wall" | "kitchen" | "display";
export interface SlotPlace {
  x: number;
  z: number;
  y?: number;
  rot?: number;
  /** x and z are a point of a wall: the thing stands in front of it, as deep as it is. */
  against?: boolean;
  /** The piece of the home that makes room. */
  instead?: string;
}
/** A home: a room with a place for everything one can buy. */
export interface HomePlan extends InteriorPlan {
  id: HomeId;
  slots: Readonly<Record<SlotCode, SlotPlace>>;
}
