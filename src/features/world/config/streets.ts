import layout from "./city-streets.layout.json";
import { BACKEND_PAVING_HEIGHT, onBackendPaving } from "./backendDistrict";
import { DISTRICT_PAVING_HEIGHT, onDistrictPaving } from "./districtSettings";

/**
 * Where the paving of the city lies. The numbers live in city-streets.layout.json, which
 * scripts/blender/city_streets.py reads too, so the drawn ground and these answers agree.
 */
export type Surface = "road" | "walk";

export interface StreetRect {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const STREET_HEIGHTS = layout.heights;
export const RING = { deck: layout.plaza.radius, apron: layout.plaza.walkOuter, road: layout.ring.roadOuter, walk: layout.ring.walkOuter } as const;
export const AVENUE = layout.avenue;
export const STREET = layout.street;
export const MARKET_SQUARE = layout.square;
export const CROSSING_OFFSET = layout.crossings.ringOffset;
export const TECH_PLATE = layout.tech;

function pair(value: readonly number[]): readonly [number, number] {
  const [a, b] = value;
  if (value.length !== 2 || a === undefined || b === undefined) throw new Error("city-streets.layout.json: expected [x, z]");
  return [a, b];
}

export const STREETS = layout.streets.map((s) => ({ id: s.id, from: pair(s.from), to: pair(s.to) }));
export const SIGNS = layout.signs.map((s) => ({ text: s.text, at: pair(s.at), face: s.face }));
export const POOLS = layout.pools;
export const POOL_RIM = layout.poolRim;
export const CANOPY_POSTS = layout.canopyPosts.map(pair);

/** Same rule as rect_of() in city_streets.py: ends meeting an avenue or the Tech plate stop there, corners close. */
function rectOf(street: (typeof STREETS)[number], half: number): StreetRect {
  const [ax, az] = street.from;
  const [bx, bz] = street.to;
  const pad = (value: number, sign: number) =>
    Math.abs(value) <= AVENUE.road || Math.abs(value) === TECH_PLATE.minX ? value : value + sign * half;
  const minX = Math.min(ax, bx);
  const maxX = Math.max(ax, bx);
  const minZ = Math.min(az, bz);
  const maxZ = Math.max(az, bz);
  return az === bz
    ? { id: street.id, minX: pad(minX, -1), maxX: pad(maxX, 1), minZ: minZ - half, maxZ: maxZ + half }
    : { id: street.id, minX: minX - half, maxX: maxX + half, minZ: pad(minZ, -1), maxZ: pad(maxZ, 1) };
}

export const STREET_ROADS: readonly StreetRect[] = STREETS.map((s) => rectOf(s, STREET.road));
export const STREET_WALKS: readonly StreetRect[] = STREETS.map((s) => rectOf(s, STREET.walk));

const inside = (r: Omit<StreetRect, "id">, x: number, z: number) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ;

/** Road or pavement of the street network under (x, z). */
function streetSurfaceAt(x: number, z: number): Surface | null {
  const ax = Math.abs(x);
  const az = Math.abs(z);
  const across = Math.min(ax, az);
  const along = Math.max(ax, az);
  const radius = Math.hypot(x, z);
  if (radius <= RING.apron) return "walk";
  if (radius <= RING.road) return "road";
  const square = inside(MARKET_SQUARE, x, z);
  if (across < AVENUE.road && along < AVENUE.end && !square) return "road";
  if (radius <= RING.walk) return "walk";
  if (STREET_ROADS.some((r) => inside(r, x, z))) return "road";
  if (square || (across < AVENUE.walk && along < AVENUE.end) || STREET_WALKS.some((r) => inside(r, x, z))) return "walk";
  return null;
}

/** Road or any paving under (x, z) around and beyond the plaza deck; null on grass and on the bare Tech plate. */
export function surfaceAt(x: number, z: number): Surface | null {
  return streetSurfaceAt(x, z) ?? (onDistrictPaving(x, z) || onBackendPaving(x, z) ? "walk" : null);
}

/** Drawn height of the paving at (x, z), metres. The plaza deck itself is a collision surface, not listed here. */
export function pavingHeightAt(x: number, z: number): number {
  const surface = streetSurfaceAt(x, z);
  if (surface) return STREET_HEIGHTS[surface];
  if (onDistrictPaving(x, z)) return DISTRICT_PAVING_HEIGHT;
  if (onBackendPaving(x, z)) return BACKEND_PAVING_HEIGHT;
  return inside(TECH_PLATE, x, z) ? TECH_PLATE.plate : 0;
}
