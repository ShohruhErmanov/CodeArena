import { resolveCircle, type CollisionWorld } from "@/features/character/physics/collision";
import { openLayout } from "../openworld/layout";
import { CITY_EDGE, ROADS, type RoadSpec } from "../openworld/plan";
import { halfWidths, openGroundAt, SEGMENTS, surfaceKindAt } from "../openworld/terrain";
import { animate, clearStreets, CROWD, type Crowd, type Viewer } from "./crowd";
import type { Person } from "./person";

/**
 * The same pedestrians in the open world. Its pavements and park paths are long simple lines, so people there follow a line
 * to its end instead of finding their way on the old city's map. Nobody steps onto a road.
 */
export interface Lane {
  /** Points about 1.5 m apart, free of roads and of anything solid. */
  points: readonly (readonly [number, number])[];
}
const SPACING = 1.5;
const SHORTEST = 10;
const BODY = 0.3;

function linesOf(road: RoadSpec): [number, number][][] {
  return [-1, 1].map((side) => {
    const line: [number, number][] = [];
    for (const s of SEGMENTS) {
      if (s.road !== road) continue;
      const [ux, uz] = [(s.b[0] - s.a[0]) / s.length, (s.b[1] - s.a[1]) / s.length];
      for (let t = 0; t < s.length; t += SPACING) {
        const [x, z] = [s.a[0] + ux * t, s.a[1] + uz * t];
        const { road: from, walk } = halfWidths(road, x, z);
        const out = road.kind === "path" ? 0.65 : (from + walk) / 2 + 0.5;
        line.push([x - uz * out * side, z + ux * out * side]);
      }
    }
    return line;
  });
}

function layLanes(): Lane[] {
  const world: CollisionWorld = { colliders: openLayout().colliders, walkables: [], bounds: { minX: -1e4, maxX: 1e4, minZ: -1e4, maxZ: 1e4 } };
  const lanes: Lane[] = [];
  for (const road of ROADS) {
    for (const line of linesOf(road)) {
      let run: [number, number][] = [];
      const finish = () => {
        if (run.length >= SHORTEST) lanes.push({ points: run });
        run = [];
      };
      for (const [x, z] of line) {
        const kind = surfaceKindAt(x, z);
        const free = kind !== null && kind !== "road" && !resolveCircle(world, x, z, BODY, openGroundAt(x, z), 0.35).collided;
        const last = run.at(-1);
        if (!free || (last && Math.hypot(last[0] - x, last[1] - z) > SPACING * 2)) finish();
        if (free) run.push([x, z]);
      }
      finish();
    }
  }
  return lanes;
}
let cached: Lane[] | null = null;
export const openLanes = (): readonly Lane[] => (cached ??= layLanes());

interface Walk {
  lane: Lane;
  /** Position along the lane, in points, and the way it is walked. */
  at: number;
  way: 1 | -1;
}
export interface Strollers {
  active: boolean;
  walks: Map<Person, Walk>;
  seenFrom: { x: number; z: number };
}
export const createStrollers = (): Strollers => ({ active: false, walks: new Map(), seenFrom: { x: 0, z: 0 } });

/** Whether the player is out of the old city; a few metres of slack at its edge. */
export function isOut(strollers: Strollers, { x, z }: Viewer): boolean {
  return Math.max(Math.abs(x), Math.abs(z)) > CITY_EDGE + (strollers.active ? 4 : 18);
}

function appear(crowd: Crowd, strollers: Strollers, near: readonly { lane: Lane; at: number }[], p: Person, viewer: Viewer, atOnce: boolean): void {
  const spot = near[Math.floor(crowd.random() * near.length)];
  if (!spot) return;
  const [x, z] = spot.lane.points[spot.at]!;
  const [dx, dz] = [x - viewer.x, z - viewer.z];
  const distance = Math.hypot(dx, dz);
  const seen = dx * viewer.lookX + dz * viewer.lookZ > distance * 0.2;
  if (!atOnce && seen && distance < CROWD.appear.unseenBeyond) return;
  if (crowd.people.some((o) => o !== p && o.opacity > 0 && Math.hypot(o.x - x, o.z - z) < 2)) return;
  strollers.walks.set(p, { ...spot, way: crowd.random() < 0.5 ? 1 : -1 });
  Object.assign(p, { x, z, activity: "walk", opacity: atOnce ? 1 : 0 });
}

function follow(p: Person, walk: Walk, viewer: Viewer, dt: number): boolean {
  const { points } = walk.lane;
  const next = points[Math.floor(walk.at) + walk.way];
  if (!next) return false;
  const [dx, dz] = [next[0] - p.x, next[1] - p.z];
  const distance = Math.hypot(dx, dz);
  if (distance < 0.4) {
    walk.at = Math.floor(walk.at) + walk.way;
    return true;
  }
  // Waits for a player who stands in the way.
  const [px, pz] = [viewer.x - p.x, viewer.z - p.z];
  const blocked = Math.hypot(px, pz) < 1.1 && px * dx + pz * dz > 0;
  const speed = blocked ? 0 : p.cruise;
  const k = Math.min(1, dt * 5);
  p.vx += ((dx / distance) * speed - p.vx) * k;
  p.vz += ((dz / distance) * speed - p.vz) * k;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  return true;
}

/** One frame in the open world. The first one takes the people over from the old city's streets. */
export function stepStrollers(crowd: Crowd, strollers: Strollers, viewer: Viewer, delta: number): void {
  const dt = Math.min(delta, 0.15);
  if (dt <= 0) return;
  const travelled = Math.hypot(viewer.x - strollers.seenFrom.x, viewer.z - strollers.seenFrom.z) > CROWD.travel * 2;
  strollers.seenFrom = { x: viewer.x, z: viewer.z };
  const fresh = !strollers.active || travelled;
  if (!strollers.active) {
    clearStreets(crowd);
    strollers.walks.clear();
    strollers.active = true;
  }
  let near: { lane: Lane; at: number }[] | null = null;
  const nearby = () =>
    (near ??= openLanes().flatMap((lane) =>
      lane.points.flatMap(([x, z], at) => {
        const d = Math.hypot(x - viewer.x, z - viewer.z);
        return at % 3 === 0 && d > 6 && d < CROWD.appear.to ? [{ lane, at }] : [];
      }),
    ));
  for (const p of crowd.people) {
    const walk = strollers.walks.get(p);
    if (!walk) {
      p.left -= dt;
      if (!fresh && p.left > 0) continue;
      p.left = 0.5 + crowd.random();
      appear(crowd, strollers, nearby(), p, viewer, fresh);
      continue;
    }
    const [fromX, fromZ] = [p.x, p.z];
    if (p.activity === "walk" && (!follow(p, walk, viewer, dt) || Math.hypot(p.x - viewer.x, p.z - viewer.z) > CROWD.forget)) p.activity = "fade";
    animate(p, fromX, fromZ, dt);
    if (p.activity === "fade" && p.opacity <= 0) {
      strollers.walks.delete(p);
      p.activity = "away";
      p.left = crowd.random() * 2;
    }
  }
}

/** Back in the old city: its own streets take over. */
export function endStroll(crowd: Crowd, strollers: Strollers): void {
  if (!strollers.active) return;
  strollers.active = false;
  strollers.walks.clear();
  clearStreets(crowd);
}
