import type { SolidCollider } from "@/features/character/physics/collision";
import { createRandom, randomBetween } from "@/three/utils/random";
import type { ExclusionRect } from "../components/cityLayout";
import { DISTRICT_PROPS, SETTING_FOOTPRINTS } from "./districtSettings";
import {
  AVENUE,
  CANOPY_POSTS,
  CROSSING_OFFSET,
  MARKET_SQUARE,
  pavingHeightAt,
  POOL_RIM,
  POOLS,
  RING,
  SIGNS,
  STREET,
  STREET_HEIGHTS,
  STREET_ROADS,
  STREETS,
  surfaceAt,
  TECH_PLATE,
} from "./streets";

/** Nodes of street-props.glb (scripts/blender/city_kit.py). */
export type PropPiece =
  | "Street_Tree"
  | "Plaza_Tree"
  | "Tree_Lite"
  | "Plaza_Tree_Lite"
  | "Bush"
  | "Grass"
  | "Street_Light"
  | "Plaza_Lamp"
  | "Traffic_Light"
  | "Bench"
  | "Bin"
  | "Planter"
  | "Bollard";

export interface PropPlacement {
  piece: PropPiece;
  x: number;
  y: number;
  z: number;
  /** Heading of the piece's front, radians, 0 = +Z (the same convention as the avatar). */
  yaw: number;
  scale: number;
}

interface Solid {
  /** Radius for round pieces, or half extents along the piece's own x and z. */
  shape: number | readonly [number, number];
  height: number;
}

/** What the player bumps into. Pieces without an entry (grass, bushes) never block. */
export const PROP_SOLIDS: Partial<Record<PropPiece, Solid>> = {
  Street_Tree: { shape: 0.2, height: 5 },
  Plaza_Tree: { shape: 1.36, height: 0.9 },
  Street_Light: { shape: 0.14, height: 5.7 },
  Plaza_Lamp: { shape: 0.16, height: 3.4 },
  Traffic_Light: { shape: 0.12, height: 3.5 },
  Bench: { shape: [1, 0.26], height: 0.85 },
  Bin: { shape: [0.23, 0.23], height: 0.9 },
  Planter: { shape: [1.2, 0.42], height: 1 },
  Bollard: { shape: 0.1, height: 0.9 },
};

export interface StreetContext {
  /** Footprints that props must not touch. */
  solids: readonly ExclusionRect[];
  /** Doors, travel arrival points and other places that stay open. */
  clear: readonly { x: number; z: number; radius: number }[];
  /** Places a tree crown must not fill; lower furniture may stand there. */
  views: readonly { x: number; z: number; radius: number }[];
}

type Put = (piece: PropPiece, x: number, z: number, yaw?: number, scale?: number) => boolean;
type PutTree = (x: number, z: number) => boolean;

function groundAt(x: number, z: number): number {
  return Math.hypot(x, z) <= RING.deck ? STREET_HEIGHTS.deck : pavingHeightAt(x, z);
}

function distanceTo(rect: ExclusionRect, x: number, z: number): number {
  return Math.hypot(Math.max(rect.minX - x, 0, x - rect.maxX), Math.max(rect.minZ - z, 0, z - rect.maxZ));
}

interface Arm {
  axis: "x" | "z";
  sign: 1 | -1;
  /** Maps (across, along) to world coordinates. */
  at: (across: number, along: number) => readonly [number, number];
  /** Heading away from the plaza. */
  outward: number;
}

const ARMS: readonly Arm[] = [
  { axis: "z", sign: 1, at: (a, t) => [a, t], outward: 0 },
  { axis: "x", sign: 1, at: (a, t) => [t, -a], outward: Math.PI / 2 },
  { axis: "z", sign: -1, at: (a, t) => [-a, -t], outward: Math.PI },
  { axis: "x", sign: -1, at: (a, t) => [-t, a], outward: -Math.PI / 2 },
];

/** Free room each piece needs between its centre and other footprints. */
const ROOM: Partial<Record<PropPiece, number>> = { Street_Tree: 1.9, Street_Light: 0.8, Bench: 1.2 };

/**
 * Street furniture and planting, deterministic. Lights, trees and benches keep to the edges of the
 * pavement so at least two metres stay free to walk, and everything avoids doors and crossings.
 */
export function streetProps(context: StreetContext): PropPlacement[] {
  const props: PropPlacement[] = [];
  const random = createRandom(20261215);

  const put: Put = (piece, x, z, yaw = 0, scale = 1) => {
    const room = ROOM[piece] ?? 0.5;
    if (context.solids.some((r) => distanceTo(r, x, z) < room)) return false;
    if (context.clear.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius)) return false;
    if (piece === "Street_Tree" && context.views.some((v) => Math.hypot(x - v.x, z - v.z) < v.radius)) return false;
    props.push({ piece, x, y: groundAt(x, z), z, yaw, scale });
    return true;
  };
  const tree: PutTree = (x, z) => put("Street_Tree", x, z, random() * Math.PI * 2, randomBetween(random, 0.85, 1.12));

  plaza(put);
  for (const arm of ARMS) avenue(arm, put, tree);
  ringRoad(put, tree);
  secondaryStreets(put, tree);
  marketSquare(put, tree);
  techWalkways(put);
  for (const p of DISTRICT_PROPS) {
    if (p.piece === "Street_Tree") tree(p.x, p.z);
    else put(p.piece as PropPiece, p.x, p.z, p.yaw);
  }
  planting(context, props, random);
  return props;
}

function plaza(put: Put): void {
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    put("Plaza_Tree", sx * 11, sz * 16.5, sx + sz, 0.96);
    put("Plaza_Tree", sx * 17.5, sz * 9.5, sx * 2 + sz, 1.04);
    put("Plaza_Lamp", sx * 4.4, sz * 22);
    put("Plaza_Lamp", sx * 22, sz * 3.4);
    // Benches look at the tower from between the trees.
    const inward = Math.atan2(-sx, -sz);
    put("Bench", sx * 14.6, sz * 14.6, inward);
    put("Bin", sx * 16, sz * 13.2, inward);
    put("Planter", sx * 12.6, sz * 5.4, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
    if (sz < 0) put("Planter", sx * 5.4, -12.6, Math.PI);
  }
}

function avenue(arm: Arm, put: Put, tree: PutTree): void {
  const junctions: number[] = [];
  for (const road of STREET_ROADS) {
    const horizontal = road.maxX - road.minX > road.maxZ - road.minZ;
    if (horizontal !== (arm.axis === "z")) continue;
    const ends = horizontal ? [road.minX, road.maxX] : [road.minZ, road.maxZ];
    const along = horizontal ? (road.minZ + road.maxZ) / 2 : (road.minX + road.maxX) / 2;
    if (ends.some((e) => Math.abs(e) <= AVENUE.road) && Math.sign(along) === arm.sign) junctions.push(Math.abs(along));
  }
  const onMarket = (t: number) => arm.axis === "z" && arm.sign > 0 && t > MARKET_SQUARE.minZ - 2 && t < MARKET_SQUARE.maxZ + 2;
  const free = (t: number, margin: number) => !onMarket(t) && junctions.every((j) => Math.abs(t - j) > STREET.road + margin);

  for (const side of [-1, 1] as const) {
    // Pieces on this side of the road turn their front to it.
    const toRoad = arm.outward + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (let i = 0; i < 14; i += 1) {
      const t = CROSSING_OFFSET + 6 + i * 6.5;
      if ((i + (side > 0 ? 0 : 1)) % 3 === 0) {
        if (free(t, 0.8)) put("Street_Light", ...arm.at(side * (AVENUE.road + 0.55), t), toRoad);
      } else if (free(t, 2.4)) {
        tree(...arm.at(side * (AVENUE.road + 0.95), t));
      }
      if (i % 4 === 2 && free(t + 3, 2.6)) {
        put("Bench", ...arm.at(side * (AVENUE.walk - 0.42), t + 3), toRoad);
        put("Bin", ...arm.at(side * (AVENUE.walk - 0.42), t + 4.6), toRoad);
      }
    }
    put("Traffic_Light", ...arm.at(side * (AVENUE.road + 0.5), CROSSING_OFFSET + 2.2), arm.outward);
  }
}

/** Lights and trees on the outer pavement, between the avenues. */
function ringRoad(put: Put, tree: PutTree): void {
  const radius = RING.road + 0.55;
  for (let quarter = 0; quarter < 4; quarter += 1) {
    for (const [degrees, light] of [[26, true], [64, true], [35, false], [55, false]] as const) {
      const a = ((quarter * 90 + degrees) * Math.PI) / 180;
      if (light) put("Street_Light", Math.sin(a) * radius, Math.cos(a) * radius, a + Math.PI);
      else tree(Math.sin(a) * radius, Math.cos(a) * radius);
    }
  }
}

/** Lights on alternating sides, trees on the verge behind the opposite pavement. */
function secondaryStreets(put: Put, tree: PutTree): void {
  for (const street of STREETS) {
    const alongX = street.from[1] === street.to[1];
    const [from, to] = alongX ? [street.from[0], street.to[0]] : [street.from[1], street.to[1]];
    const centre = alongX ? street.from[1] : street.from[0];
    const step = Math.sign(to - from);
    const at = (t: number, offset: number) => (alongX ? ([t, centre + offset] as const) : ([centre + offset, t] as const));
    let side = 1;
    for (let t = from + step * 11; (to - t) * step > 4; t += step * 8) {
      const facing = alongX ? (side > 0 ? Math.PI : 0) : side > 0 ? -Math.PI / 2 : Math.PI / 2;
      const light = at(t, side * (STREET.road + 0.45));
      if (surfaceAt(...light) === "walk") put("Street_Light", ...light, facing);
      const verge = at(t, -side * (STREET.walk + 0.9));
      if (surfaceAt(...verge) === null) tree(...verge);
      side = -side;
    }
  }
}

function marketSquare(put: Put, tree: PutTree): void {
  for (const sx of [-1, 1] as const) {
    for (const z of [81, 88, 95]) tree(sx * 12.6, z);
    put("Bench", sx * 7.5, 98.2, Math.PI);
    put("Bin", sx * 9.2, 98.2, Math.PI);
    put("Plaza_Lamp", sx * 5.2, 98.6);
    put("Planter", sx * 10.6, 91.5, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
  }
  for (const x of [-3, -1.5, 0, 1.5, 3]) put("Bollard", x, MARKET_SQUARE.maxZ - 0.4);
}

/** Lamps along the two walkways of the Tech District. */
function techWalkways(put: Put): void {
  for (let x = 38; x <= 122; x += 14) {
    if (Math.abs(x - 78) < 5) continue;
    put("Plaza_Lamp", x, -68.4);
    put("Plaza_Lamp", x + 7, -75.6);
  }
  for (let z = -40; z >= -122; z -= 14) {
    if (Math.abs(z + 72) < 5) continue;
    put("Plaza_Lamp", 74.4, z);
    put("Plaza_Lamp", 81.6, z - 7);
  }
}

/** Bushes at building corners and loose grass on the verges: decoration without colliders. */
function planting(context: StreetContext, props: PropPlacement[], random: () => number): void {
  const onGrass = (x: number, z: number, room: number) => {
    if (Math.hypot(x, z) < RING.walk + room) return false;
    if (x > TECH_PLATE.minX - room && x < TECH_PLATE.maxX && z > TECH_PLATE.minZ && z < TECH_PLATE.maxZ + room) return false;
    const around = [[0, 0], [room, 0], [-room, 0], [0, room], [0, -room]] as const;
    return around.every(([dx, dz]) => surfaceAt(x + dx, z + dz) === null);
  };
  const near = (x: number, z: number, room: number) => context.solids.some((s) => distanceTo(s, x, z) < room);

  for (const r of context.solids) {
    const corners = [[r.minX - 1.7, r.minZ - 1.7], [r.maxX + 1.7, r.minZ - 1.7], [r.maxX + 1.7, r.maxZ + 1.7], [r.minX - 1.7, r.maxZ + 1.7]] as const;
    for (const [x, z] of corners) {
      if (random() > 0.62 || !onGrass(x, z, 1) || near(x, z, 1.6)) continue;
      if (context.clear.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius)) continue;
      props.push({ piece: "Bush", x, y: 0, z, yaw: random() * Math.PI * 2, scale: randomBetween(random, 0.85, 1.35) });
    }
  }
  let tufts = 0;
  for (let i = 0; i < 6000 && tufts < 700; i += 1) {
    const x = randomBetween(random, -128, 128);
    const z = randomBetween(random, -128, 128);
    if (!onGrass(x, z, 0.5) || near(x, z, 1.3)) continue;
    props.push({ piece: "Grass", x, y: 0, z, yaw: random() * Math.PI * 2, scale: randomBetween(random, 0.9, 1.7) });
    tufts += 1;
  }
}

/** Colliders of a box that may be turned: axis-aligned when it can be, otherwise a row of posts inside it. */
function boxColliders(
  common: { id: string; height: number; seeThrough: true },
  { x, z, yaw, halfWidth, halfDepth }: { x: number; z: number; yaw: number; halfWidth: number; halfDepth: number },
): SolidCollider[] {
  const c = Math.abs(Math.cos(yaw));
  const s = Math.abs(Math.sin(yaw));
  if (Math.min(c, s) < 0.1) {
    const halfX = c * halfWidth + s * halfDepth;
    const halfZ = s * halfWidth + c * halfDepth;
    return [{ kind: "box", ...common, minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ }];
  }
  const radius = Math.min(halfWidth, halfDepth);
  const reach = Math.max(halfWidth, halfDepth) - radius;
  // Along the longer side: the piece's own x, or its own z.
  const [dx, dz] = halfWidth >= halfDepth ? [Math.cos(yaw), -Math.sin(yaw)] : [Math.sin(yaw), Math.cos(yaw)];
  const posts = Math.max(1, Math.ceil(reach / Math.max(radius, 0.25)));
  return Array.from({ length: posts * 2 + 1 }, (_, i) => {
    const along = (reach * (i - posts)) / posts;
    return { kind: "cylinder" as const, ...common, x: x + dx * along, z: z + dz * along, radius };
  });
}

/** Colliders of placed pieces. */
export function propColliders(props: readonly PropPlacement[], prefix = "prop"): SolidCollider[] {
  const colliders: SolidCollider[] = [];
  props.forEach((p, index) => {
    const solid = PROP_SOLIDS[p.piece];
    if (!solid) return;
    const common = { id: `${prefix}-${index}`, height: p.y + solid.height * p.scale, seeThrough: true as const };
    if (typeof solid.shape === "number") {
      colliders.push({ kind: "cylinder", ...common, x: p.x, z: p.z, radius: solid.shape * p.scale });
      return;
    }
    const [w, d] = solid.shape;
    colliders.push(...boxColliders(common, { x: p.x, z: p.z, yaw: p.yaw, halfWidth: w, halfDepth: d }));
  });
  return colliders;
}

/** Colliders of everything solid on the streets and in the districts' settings. */
export function streetColliders(props: readonly PropPlacement[]): SolidCollider[] {
  const colliders = propColliders(props);
  SETTING_FOOTPRINTS.forEach((f, i) => {
    const common = { id: `prop-setting-${i}`, height: groundAt(f.x, f.z) + f.height, seeThrough: true as const };
    if (f.kind === "box") colliders.push(...boxColliders(common, f));
    else colliders.push({ kind: "cylinder", ...common, x: f.x, z: f.z, radius: f.radius });
  });
  POOLS.forEach((pool, i) => colliders.push({ kind: "box", id: `prop-pool-${i}`, ...pool, height: POOL_RIM, seeThrough: true }));
  CANOPY_POSTS.forEach(([x, z], i) => {
    colliders.push({ kind: "cylinder", id: `prop-canopy-${i}`, x, z, radius: 0.12, height: 4.3, seeThrough: true });
  });
  SIGNS.forEach((sign, i) => {
    const yaw = (sign.face * Math.PI) / 180;
    for (const u of [-1.2, -0.6, 0, 0.6, 1.2]) {
      const x = sign.at[0] + Math.cos(yaw) * u;
      const z = sign.at[1] - Math.sin(yaw) * u;
      colliders.push({ kind: "cylinder", id: `prop-sign-${i}`, x, z, radius: 0.25, height: 2.4, seeThrough: true });
    }
  });
  return colliders;
}
