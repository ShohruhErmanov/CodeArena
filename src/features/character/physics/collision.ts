/**
 * Minimal static-world collision for a kinematic character on a flat city:
 * axis-aligned boxes (buildings) and vertical cylinders (round structures),
 * tested in the XZ plane against a circle (the character's capsule footprint),
 * long thin barriers (shores, railings), raised walkable discs (the plaza deck) and,
 * around the city, ground that is not flat. Pure functions, no three.js.
 */

export interface BoxCollider {
  kind: "box";
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Top of the solid, metres. Used by the camera ray and to skip low obstacles. */
  height: number;
  /** Street furniture: blocks the player but not the camera, which would jump at every lamp post. */
  seeThrough?: boolean;
  /** Underside, for things on an upper storey. Default: stands on the ground. */
  minY?: number;
  /** The other way round: blocks the camera but not the player (ceilings). */
  passable?: boolean;
}

export interface CylinderCollider {
  kind: "cylinder";
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  seeThrough?: boolean;
  minY?: number;
  passable?: boolean;
  /** Moved in place while the world is in use (cars). */
  moves?: true;
}

/** A barrier of any direction: everything within `radius` of the line from a to b. Never blocks the camera. */
export interface SegmentCollider {
  kind: "segment";
  id: string;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  radius: number;
  height: number;
  seeThrough: true;
  minY?: number;
  passable?: boolean;
}

export type SolidCollider = BoxCollider | CylinderCollider;
export type Collider = SolidCollider | SegmentCollider;

export interface WalkableDisc {
  x: number;
  z: number;
  radius: number;
  /** Surface height of the disc. */
  height: number;
}

/** A raised floor, or a ramp (stairs) when `slope` is given. Storeys lie above each other: only what is within reach of the feet counts. */
export interface WalkableRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  /** Height at minZ and at maxZ; `height` is then the upper limit. */
  slope?: { atMinZ: number; atMaxZ: number };
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CollisionWorld<C extends Collider = Collider> {
  colliders: readonly C[];
  walkables: readonly WalkableDisc[];
  /** Floors and stairs inside buildings. */
  surfaces?: readonly WalkableRect[];
  bounds: WorldBounds;
  /** Height of the ground where it is not the flat 0. Bridges above `reach` do not count. */
  terrain?: (x: number, z: number, reach?: number) => number;
  /** Set in rooms: the camera stays under the ceiling (its height) and this near to the player. */
  indoor?: { ceiling: number; cameraReach: number };
}

export function boxCollider(id: string, center: readonly [number, number], size: readonly [number, number], height: number): BoxCollider {
  return {
    kind: "box",
    id,
    minX: center[0] - size[0] / 2,
    maxX: center[0] + size[0] / 2,
    minZ: center[1] - size[1] / 2,
    maxZ: center[1] + size[1] / 2,
    height,
  };
}

/** Space a standing character needs above the feet, metres. */
const HEADROOM = 1.8;

function surfaceHeight(surface: WalkableRect, z: number): number {
  if (!surface.slope) return surface.height;
  const { atMinZ, atMaxZ } = surface.slope;
  return Math.min(surface.height, atMinZ + ((z - surface.minZ) / (surface.maxZ - surface.minZ)) * (atMaxZ - atMinZ));
}

/** The ground itself, without the raised surfaces on it. */
export const terrainAt = (world: CollisionWorld, x: number, z: number, reach?: number): number => world.terrain?.(x, z, reach) ?? 0;

/** Highest walkable surface under (x, z); the ground plane is 0. Floors above `reach` belong to another storey. */
export function groundHeightAt(world: CollisionWorld, x: number, z: number, reach = Infinity): number {
  let height = terrainAt(world, x, z, reach);
  for (const disc of world.walkables) {
    const dx = x - disc.x;
    const dz = z - disc.z;
    if (dx * dx + dz * dz <= disc.radius * disc.radius && disc.height > height) height = disc.height;
  }
  for (const s of world.surfaces ?? []) {
    if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
    const top = surfaceHeight(s, z);
    if (top > height && top <= reach) height = top;
  }
  return height;
}

/** Side of an index square, metres, and how many colliders make an index worth its while. */
const SQUARE = 16;
const FEW = 48;
interface ColliderIndex {
  squares: Map<number, Collider[]>;
  moving: Collider[];
}
const indexes = new WeakMap<readonly Collider[], ColliderIndex>();
const squareKey = (sx: number, sz: number) => (sx + 4096) * 8192 + sz + 4096;

function extentOf(c: Collider): WorldBounds {
  if (c.kind === "box") return c;
  if (c.kind === "cylinder") return { minX: c.x - c.radius, maxX: c.x + c.radius, minZ: c.z - c.radius, maxZ: c.z + c.radius };
  return { minX: Math.min(c.ax, c.bx) - c.radius, maxX: Math.max(c.ax, c.bx) + c.radius, minZ: Math.min(c.az, c.bz) - c.radius, maxZ: Math.max(c.az, c.bz) + c.radius };
}

function indexOf(colliders: readonly Collider[]): ColliderIndex {
  let index = indexes.get(colliders);
  if (index) return index;
  index = { squares: new Map(), moving: [] };
  for (const c of colliders) {
    if (c.kind === "cylinder" && c.moves) {
      index.moving.push(c);
      continue;
    }
    const e = extentOf(c);
    for (let sx = Math.floor(e.minX / SQUARE); sx <= Math.floor(e.maxX / SQUARE); sx += 1) {
      for (let sz = Math.floor(e.minZ / SQUARE); sz <= Math.floor(e.maxZ / SQUARE); sz += 1) {
        const list = index.squares.get(squareKey(sx, sz));
        if (list) list.push(c);
        else index.squares.set(squareKey(sx, sz), [c]);
      }
    }
  }
  indexes.set(colliders, index);
  return index;
}

/** Everything that may touch a rectangle. Small worlds are simply searched whole. */
export function collidersIn({ colliders }: CollisionWorld, minX: number, maxX: number, minZ: number, maxZ: number): readonly Collider[] {
  if (colliders.length <= FEW) return colliders;
  const { squares, moving } = indexOf(colliders);
  const [fromX, toX, fromZ, toZ] = [minX, maxX, minZ, maxZ].map((v) => Math.floor(v / SQUARE)) as [number, number, number, number];
  if (fromX === toX && fromZ === toZ && moving.length === 0) return squares.get(squareKey(fromX, fromZ)) ?? [];
  const found = new Set<Collider>();
  for (let sx = fromX; sx <= toX; sx += 1) for (let sz = fromZ; sz <= toZ; sz += 1) for (const c of squares.get(squareKey(sx, sz)) ?? []) found.add(c);
  for (const c of moving) found.add(c);
  return [...found];
}

/** How far one collider may push into the reach of the next while they are resolved, metres. */
const SLACK = 2;

/**
 * Pushes a circle (x, z, radius) out of every collider that is taller than the
 * character's feet can step over. Iterates a few times so corners between two
 * colliders resolve cleanly. Returns the corrected position and whether any
 * collision happened.
 */
export function resolveCircle(
  world: CollisionWorld,
  x: number,
  z: number,
  radius: number,
  feetY: number,
  stepHeight: number,
): { x: number; z: number; collided: boolean } {
  let px = x;
  let pz = z;
  let collided = false;
  const reach = radius + SLACK;
  const nearby = collidersIn(world, x - reach, x + reach, z - reach, z + reach);

  for (let iteration = 0; iteration < 4; iteration += 1) {
    let moved = false;
    for (const c of nearby) {
      if (c.passable || c.height <= feetY + stepHeight) continue; // low enough to step onto/over
      if (c.minY !== undefined && c.minY >= feetY + HEADROOM) continue; // on a storey above
      if (c.kind === "box") {
        const nearestX = Math.max(c.minX, Math.min(px, c.maxX));
        const nearestZ = Math.max(c.minZ, Math.min(pz, c.maxZ));
        const dx = px - nearestX;
        const dz = pz - nearestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq >= radius * radius) continue;
        if (distSq > 1e-12) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          // Centre inside the box: leave through the nearest face.
          const exits = [
            { d: px - c.minX, x: c.minX - radius, z: pz },
            { d: c.maxX - px, x: c.maxX + radius, z: pz },
            { d: pz - c.minZ, x: px, z: c.minZ - radius },
            { d: c.maxZ - pz, x: px, z: c.maxZ + radius },
          ].sort((a, b) => a.d - b.d);
          const exit = exits[0]!;
          px = exit.x;
          pz = exit.z;
        }
        moved = true;
        collided = true;
      } else {
        let [cx, cz] = c.kind === "cylinder" ? [c.x, c.z] : [c.ax, c.az];
        if (c.kind === "segment") {
          const [lx, lz] = [c.bx - c.ax, c.bz - c.az];
          const t = Math.max(0, Math.min(1, ((px - c.ax) * lx + (pz - c.az) * lz) / (lx * lx + lz * lz || 1)));
          cx += lx * t;
          cz += lz * t;
        }
        const dx = px - cx;
        const dz = pz - cz;
        const min = c.radius + radius;
        const distSq = dx * dx + dz * dz;
        if (distSq >= min * min) continue;
        const dist = Math.sqrt(distSq) || 1e-6;
        const nx = distSq > 1e-12 ? dx / dist : 1;
        const nz = distSq > 1e-12 ? dz / dist : 0;
        px = cx + nx * min;
        pz = cz + nz * min;
        moved = true;
        collided = true;
      }
    }
    if (!moved) break;
  }

  const b = world.bounds;
  const clampedX = Math.min(b.maxX - radius, Math.max(b.minX + radius, px));
  const clampedZ = Math.min(b.maxZ - radius, Math.max(b.minZ + radius, pz));
  if (clampedX !== px || clampedZ !== pz) collided = true;
  return { x: clampedX, z: clampedZ, collided };
}

/**
 * Ray (origin + dir * t, t in [0, maxT]) against the colliders' solid volumes
 * (underside, or ground, to height). Returns the nearest hit distance, or maxT when clear.
 * Used to pull the follow camera in front of buildings. `padding` makes every solid larger on all sides.
 */
export function raycastColliders(
  world: CollisionWorld,
  origin: readonly [number, number, number],
  dir: readonly [number, number, number],
  maxT: number,
  padding = 0,
): number {
  let nearest = maxT;
  const [endX, endZ] = [origin[0] + dir[0] * maxT, origin[2] + dir[2] * maxT];
  for (const c of collidersIn(world, Math.min(origin[0], endX) - padding, Math.max(origin[0], endX) + padding, Math.min(origin[2], endZ) - padding, Math.max(origin[2], endZ) + padding)) {
    // Segments are always see-through.
    if (c.seeThrough) continue;
    const t =
      c.kind === "box"
        ? rayBox(origin, dir, [c.minX - padding, (c.minY ?? 0) - padding, c.minZ - padding], [c.maxX + padding, c.height + padding, c.maxZ + padding])
        : rayCylinder(origin, dir, c, padding);
    if (t !== null && t >= 0 && t < nearest) nearest = t;
  }
  if (world.indoor && dir[1] > 1e-9) nearest = Math.min(nearest, Math.max(0, (world.indoor.ceiling - origin[1]) / dir[1]));
  return nearest;
}

function rayBox(
  o: readonly [number, number, number],
  d: readonly [number, number, number],
  min: readonly [number, number, number],
  max: readonly [number, number, number],
): number | null {
  let tMin = -Infinity;
  let tMax = Infinity;
  for (let axis = 0; axis < 3; axis += 1) {
    const origin = o[axis]!;
    const direction = d[axis]!;
    const lo = min[axis]!;
    const hi = max[axis]!;
    if (Math.abs(direction) < 1e-9) {
      if (origin < lo || origin > hi) return null;
      continue;
    }
    let t1 = (lo - origin) / direction;
    let t2 = (hi - origin) / direction;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  if (tMax < 0) return null;
  return tMin >= 0 ? tMin : 0;
}

function rayCylinder(o: readonly [number, number, number], d: readonly [number, number, number], c: CylinderCollider, padding: number): number | null {
  const ox = o[0] - c.x;
  const oz = o[2] - c.z;
  const a = d[0] * d[0] + d[2] * d[2];
  const b = 2 * (ox * d[0] + oz * d[2]);
  const k = ox * ox + oz * oz - (c.radius + padding) ** 2;
  const bottom = (c.minY ?? 0) - padding;
  const top = c.height + padding;
  if (k <= 0 && o[1] >= bottom && o[1] <= top) return 0; // starts inside
  if (a < 1e-12) return null;
  const disc = b * b - 4 * a * k;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  if (t < 0) return null;
  const y = o[1] + d[1] * t;
  return y >= bottom && y <= top ? t : null;
}
