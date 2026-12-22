import layout from "./district-settings.layout.json";
import type { DistrictId } from "./districts";

/**
 * Grounds and settings of the districts. The numbers live in district-settings.layout.json, which
 * scripts/blender/district_settings.py reads too, so what is drawn and what blocks the player agree.
 */
export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface SettingItem {
  type: string;
  x: number;
  z: number;
  /** Heading of the front, radians, 0 = +Z. */
  yaw: number;
}

/** One solid part of an item in world coordinates. Boxes keep the item's heading. */
export type Footprint =
  | { kind: "box"; x: number; z: number; yaw: number; halfWidth: number; halfDepth: number; height: number }
  | { kind: "post"; x: number; z: number; radius: number; height: number };

interface DistrictGround {
  rects: readonly Rect[];
  /** Straight paths: from, to, half width. */
  paths: readonly { ax: number; az: number; bx: number; bz: number; half: number }[];
  discs: readonly { x: number; z: number; radius: number }[];
}

export interface DistrictProp {
  piece: string;
  x: number;
  z: number;
  yaw: number;
}

export const DISTRICT_PAVING_HEIGHT = layout.heights.paving;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function numbers(value: readonly unknown[], count: number, what: string): number[] {
  if (value.length !== count || value.some((v) => typeof v !== "number")) throw new Error(`district-settings.layout.json: ${what} needs ${count} numbers`);
  return value as number[];
}

interface RawDistrict {
  paving: readonly (readonly number[])[];
  paths: readonly (readonly number[])[];
  discs: readonly (readonly number[])[];
  items: readonly { type: string; at: readonly number[]; face: number }[];
  props: readonly (readonly (string | number)[])[];
}
interface RawPiece {
  box?: readonly (readonly number[])[];
  post?: readonly (readonly number[])[];
  arc?: readonly (readonly number[])[];
}

/** Districts with a Blender-made setting. The Backend District draws its own (src/features/world/backend/). */
export type SettingDistrictId = Exclude<DistrictId, "backend">;

const DISTRICTS = layout.districts as Record<SettingDistrictId, RawDistrict>;
const PIECES = layout.pieces as Record<string, RawPiece>;
export const SETTING_IDS = Object.keys(DISTRICTS) as SettingDistrictId[];

export const hasSetting = (id: DistrictId): id is SettingDistrictId => id in DISTRICTS;

const GROUNDS = SETTING_IDS.map((id): DistrictGround => {
  const d = DISTRICTS[id];
  return {
    rects: d.paving.map((r) => {
      const [minX, maxX, minZ, maxZ] = numbers(r, 4, `${id} paving`) as [number, number, number, number];
      return { minX, maxX, minZ, maxZ };
    }),
    paths: d.paths.map((p) => {
      const [ax, az, bx, bz, half] = numbers(p, 5, `${id} path`) as [number, number, number, number, number];
      return { ax, az, bx, bz, half };
    }),
    discs: d.discs.map((c) => {
      const [x, z, radius] = numbers(c, 3, `${id} disc`) as [number, number, number];
      return { x, z, radius };
    }),
  };
});

/** Paved courts, for the 2D map and for keeping the skyline off them. */
export const DISTRICT_COURTS: readonly Rect[] = GROUNDS.flatMap((g) => g.rects);

/** Paving that belongs to a district rather than to the street network. */
export function onDistrictPaving(x: number, z: number): boolean {
  return GROUNDS.some(
    (g) =>
      g.rects.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ) ||
      g.discs.some((d) => Math.hypot(x - d.x, z - d.z) < d.radius) ||
      g.paths.some((p) => {
        const length = Math.hypot(p.bx - p.ax, p.bz - p.az);
        const [dx, dz] = [(p.bx - p.ax) / length, (p.bz - p.az) / length];
        const along = (x - p.ax) * dx + (z - p.az) * dz;
        return along > 0 && along < length && Math.abs((z - p.az) * dx - (x - p.ax) * dz) < p.half;
      }),
  );
}

export function settingItems(id: SettingDistrictId): SettingItem[] {
  return DISTRICTS[id].items.map((item) => {
    const [x, z] = numbers(item.at, 2, `${id} ${item.type}`) as [number, number];
    if (!PIECES[item.type]) throw new Error(`district-settings.layout.json: unknown piece ${item.type}`);
    return { type: item.type, x, z, yaw: radians(item.face) };
  });
}

/** What the player bumps into, in world coordinates. */
export function footprintsOf(item: SettingItem): Footprint[] {
  const { box = [], post = [], arc = [] } = PIECES[item.type] ?? {};
  const c = Math.cos(item.yaw);
  const s = Math.sin(item.yaw);
  // u runs along the front, out points away from it.
  const at = (u: number, out: number) => ({ x: item.x + c * u + s * out, z: item.z - s * u + c * out });
  return [
    ...box.map((value): Footprint => {
      const [u, out, halfWidth, halfDepth, height] = numbers(value, 5, item.type) as [number, number, number, number, number];
      return { kind: "box", ...at(u, out), yaw: item.yaw, halfWidth, halfDepth, height };
    }),
    ...post.map((value): Footprint => {
      const [u, out, radius, height] = numbers(value, 4, item.type) as [number, number, number, number];
      return { kind: "post", ...at(u, out), radius, height };
    }),
    ...arc.flatMap((value) => {
      const [r, from, to, radius, height] = numbers(value, 5, item.type) as [number, number, number, number, number];
      const steps = Math.ceil((radians(to - from) * r) / radius);
      return Array.from({ length: steps + 1 }, (_, i): Footprint => {
        const angle = radians(from + ((to - from) * i) / steps);
        return { kind: "post", ...at(Math.sin(angle) * r, Math.cos(angle) * r), radius, height };
      });
    }),
  ];
}

export const SETTING_FOOTPRINTS: readonly Footprint[] = SETTING_IDS.flatMap((id) => settingItems(id).flatMap(footprintsOf));

/** Axis-aligned area a footprint covers. */
export function boundsOf(f: Footprint): Rect {
  const c = Math.abs(f.kind === "box" ? Math.cos(f.yaw) : 1);
  const s = Math.abs(f.kind === "box" ? Math.sin(f.yaw) : 0);
  const halfX = f.kind === "box" ? c * f.halfWidth + s * f.halfDepth : f.radius;
  const halfZ = f.kind === "box" ? s * f.halfWidth + c * f.halfDepth : f.radius;
  return { minX: f.x - halfX, maxX: f.x + halfX, minZ: f.z - halfZ, maxZ: f.z + halfZ };
}

/** Street furniture kit pieces that belong to a district. */
export const DISTRICT_PROPS: readonly DistrictProp[] = SETTING_IDS.flatMap((id) =>
  DISTRICTS[id].props.map(([piece, x, z, face = 0]) => {
    if (typeof piece !== "string" || typeof x !== "number" || typeof z !== "number" || typeof face !== "number") {
      throw new Error(`district-settings.layout.json: ${id} props need [piece, x, z, face]`);
    }
    return { piece, x, z, yaw: radians(face) };
  }),
);
