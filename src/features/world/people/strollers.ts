import { atOnce, inSteps } from "@/lib/inSteps";
import { resolveCircle, type CollisionWorld } from "@/features/character/physics/collision";
import { openLayout } from "../openworld/layout";
import { CITY_EDGE, ROADS, type RoadSpec } from "../openworld/plan";
import { halfWidths, openGroundAt, SEGMENTS, surfaceKindAt } from "../openworld/terrain";
import type { CarBody } from "./cars";
import { resolveContacts } from "./contact";
import { animate, clearStreets, CROWD, giveWay, move, type Crowd, type Viewer } from "./crowd";
import { goAroundCars, mindCars } from "./danger";
import type { Ground } from "./ground";
import type { Person } from "./person";
import { calmDown, isDown } from "./reactions";
import type { RoadRules } from "./roadRules";
import { BODY_RADIUS } from "./walkMap";

/**
 * The same pedestrians in the open world. Its pavements and park paths are long simple lines, so people there follow a line
 * to its end instead of finding their way on the old city's map. Roads are crossed at the painted crossings only.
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

function* laneSteps(): Generator<void, Lane[], void> {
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
        yield;
      }
      finish();
    }
  }
  return lanes;
}
let cached: Lane[] | null = null;
export const openLanes = (): readonly Lane[] => (cached ??= atOnce(laneSteps()));
/** Lays them out ahead of time, a little per frame: at once it would be felt when the player leaves the old city. */
export async function loadLanes(): Promise<void> {
  if (cached) return;
  const lanes = await inSteps(laneSteps());
  cached ??= lanes;
}

/** A way over a crossing, from the end of one line to a place on another. */
interface Link {
  points: readonly Point[];
  to: { lane: Lane; at: number; way: 1 | -1 };
}
type Point = readonly [number, number];

/** Metres from the end of a line to a crossing that people walk to. */
const NEAR_CROSSING = 7.5;

function layLinks(crossings: RoadRules["crossings"]): Map<Lane, { start: Link[]; end: Link[] }> {
  const world: CollisionWorld = { colliders: openLayout().colliders, walkables: [], bounds: { minX: -1e4, maxX: 1e4, minZ: -1e4, maxZ: 1e4 } };
  const lanes = openLanes();
  const links = new Map(lanes.map((lane) => [lane, { start: [] as Link[], end: [] as Link[] }]));
  const ends = lanes.flatMap((lane) => [
    { lane, end: "start" as const, at: 0, way: 1 as const, p: lane.points[0]! },
    { lane, end: "end" as const, at: lane.points.length - 1, way: -1 as const, p: lane.points.at(-1)! },
  ]);
  const isWalkable = (a: Point, b: Point) => {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4);
    for (let i = 0; i <= steps; i += 1) {
      const [x, z] = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps];
      const kind = surfaceKindAt(x, z);
      if (kind === null || kind === "road" || resolveCircle(world, x, z, BODY, openGroundAt(x, z), 0.35).collided) return false;
    }
    return true;
  };
  for (const crossing of crossings) {
    const [a, b] = crossing.ends.map((kerb) => ends.filter((e) => Math.hypot(e.p[0] - kerb[0], e.p[1] - kerb[1]) < NEAR_CROSSING && isWalkable(e.p, kerb))) as [typeof ends, typeof ends];
    for (const [from, to, kerbs] of [[a, b, crossing.ends], [b, a, [crossing.ends[1], crossing.ends[0]]]] as const) {
      for (const one of from) for (const two of to) if (one.lane !== two.lane) links.get(one.lane)![one.end].push({ points: [...kerbs, two.p], to: { lane: two.lane, at: two.at, way: two.way } });
    }
  }
  return links;
}
const linkCache = new WeakMap<RoadRules["crossings"], ReturnType<typeof layLinks>>();
function linksOf(rules: RoadRules): ReturnType<typeof layLinks> {
  let links = linkCache.get(rules.crossings);
  if (!links) linkCache.set(rules.crossings, (links = layLinks(rules.crossings)));
  return links;
}
export const openLinks = (rules: RoadRules): ReadonlyMap<Lane, { start: readonly Link[]; end: readonly Link[] }> => linksOf(rules);

/** Grass, pavement and paths are free for a step aside; water, walls and trees are solids. */
const solids: CollisionWorld = { colliders: [], walkables: [], bounds: { minX: -1e4, maxX: 1e4, minZ: -1e4, maxZ: 1e4 } };
const keepOut = (x: number, z: number) => {
  solids.colliders = openLayout().colliders;
  return resolveCircle(solids, x, z, BODY_RADIUS, openGroundAt(x, z), 0.35);
};
const openGround: Ground = {
  isPassable: (x, z) => surfaceKindAt(x, z) !== "road" && !keepOut(x, z).collided,
  isRoad: (x, z) => surfaceKindAt(x, z) === "road",
  isPavement: (x, z) => {
    const kind = surfaceKindAt(x, z);
    return kind !== null && kind !== "road";
  },
  keepOut,
};

interface Walk {
  lane: Lane;
  /** Position along the lane, in points, and the way it is walked. */
  at: number;
  way: 1 | -1;
  /** On the way over a crossing: the next of its points. */
  link?: { over: Link; next: number };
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
  Object.assign(p, { x, z, activity: "walk", opacity: atOnce ? 1 : 0, vx: 0, vz: 0, stuck: 0, markAge: 0 });
  calmDown(p.alert);
}

/** The next point of the way: along the line, or at its end over a crossing to another one. */
function aimOf(walk: Walk, random: () => number, rules: RoadRules | null): Point | null {
  if (walk.link) return walk.link.over.points[walk.link.next]!;
  const next = walk.lane.points[Math.floor(walk.at) + walk.way];
  if (next || !rules) return next ?? null;
  const links = linksOf(rules).get(walk.lane)![walk.way > 0 ? "end" : "start"];
  const over = links[Math.floor(random() * links.length)];
  if (!over) return null;
  walk.link = { over, next: 0 };
  return over.points[0]!;
}

function arriveAt(walk: Walk): void {
  if (!walk.link) walk.at = Math.floor(walk.at) + walk.way;
  else if (walk.link.next < walk.link.over.points.length - 1) walk.link.next += 1;
  else {
    Object.assign(walk, walk.link.over.to);
    delete walk.link;
  }
}

const wanted = { vx: 0, vz: 0 };

/** After a run, or a fall, the way goes on from the nearest point of the line and not from where it was left. */
function pickUp(p: Person, walk: Walk): void {
  if (walk.link) return;
  let best = Infinity;
  const here = Math.floor(walk.at);
  for (let at = Math.max(0, here - 8); at <= Math.min(walk.lane.points.length - 1, here + 8); at += 1) {
    const [x, z] = walk.lane.points[at]!;
    const distance = Math.hypot(x - p.x, z - p.z);
    if (distance >= best) continue;
    best = distance;
    walk.at = at;
  }
}

/** Turns round when something will not let them through; gives up the second time. */
function checkProgress(p: Person, walk: Walk, dt: number, waits: boolean): boolean {
  p.markAge = waits ? 0 : p.markAge + dt;
  if (p.markAge === 0) [p.markX, p.markZ] = [p.x, p.z];
  if (p.markAge < 4) return true;
  const moved = Math.hypot(p.x - p.markX, p.z - p.markZ);
  p.markAge = 0;
  p.stuck = moved > 0.8 ? 0 : p.stuck + 1;
  if (p.stuck === 1 && !walk.link) walk.way = walk.way > 0 ? -1 : 1;
  return p.stuck < 2;
}

/** One step of somebody on a line; false when the way is over. */
function follow(crowd: Crowd, p: Person, walk: Walk, viewer: Viewer, dt: number, rules: RoadRules | null): boolean {
  const wasBusy = p.alert.flight !== null || isDown(p.alert);
  const next = aimOf(walk, crowd.random, rules);
  if (!next) return false;
  const [dx, dz] = [next[0] - p.x, next[1] - p.z];
  const distance = Math.hypot(dx, dz) || 1;
  if (distance < 0.6) {
    arriveAt(walk);
    rules?.mayGoOn(p.x, p.z, p.vx, p.vz, p.cruise);
  }
  const goes = rules?.mayGoOn(p.x, p.z, dx, dz, p.cruise) ?? true;
  // Behind somebody who waits at the kerb.
  const queues = crowd.near.near(p.x, p.z, 1).some((o) => o !== p && o.activity === "walk" && o.pace < 0.25 && !isDown(o.alert) && Math.hypot(o.x - p.x, o.z - p.z) < 0.75 && (o.x - p.x) * dx + (o.z - p.z) * dz > 0.3 * distance && Math.cos(o.heading - p.heading) > 0.3);
  const waits = !goes || queues;
  const speed = waits ? 0 : p.cruise;
  wanted.vx = (dx / distance) * speed;
  wanted.vz = (dz / distance) * speed;
  const afraid = mindCars(p, wanted, crowd.cars, crowd.near, openGround, Math.hypot(viewer.x - p.x, viewer.z - p.z), dt);
  if (!afraid) {
    giveWay(crowd, p, wanted, viewer, openGround);
    goAroundCars(p, wanted, crowd.cars, openGround);
  }
  if (wasBusy && !p.alert.flight && !isDown(p.alert)) pickUp(p, walk);
  move(p, wanted, openGround, dt, walk.link !== undefined);
  return checkProgress(p, walk, dt, waits || afraid);
}

/** One frame in the open world. The first one takes the people over from the old city's streets. */
export function stepStrollers(crowd: Crowd, strollers: Strollers, viewer: Viewer, delta: number, rules: RoadRules | null = null, cars: readonly CarBody[] = []): void {
  crowd.cars.fill(cars);
  // Short enough to stay stable after a slow frame.
  const total = Math.min(delta, 0.15);
  const steps = Math.ceil(total / 0.05);
  for (let i = 0; i < steps; i += 1) stepOnce(crowd, strollers, viewer, total / steps, rules);
}

function stepOnce(crowd: Crowd, strollers: Strollers, viewer: Viewer, dt: number, rules: RoadRules | null): void {
  rules?.begin();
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
  const from = crowd.people.map((p) => ({ x: p.x, z: p.z }));
  crowd.near.fill(crowd.people.filter((p) => strollers.walks.has(p)));
  for (const [i, p] of crowd.people.entries()) {
    const walk = strollers.walks.get(p);
    if (!walk) {
      p.left -= dt;
      if (!fresh && p.left > 0) continue;
      p.left = 0.5 + crowd.random();
      appear(crowd, strollers, nearby(), p, viewer, fresh);
      from[i] = { x: p.x, z: p.z };
      continue;
    }
    if (p.activity === "walk" && (!follow(crowd, p, walk, viewer, dt, rules) || Math.hypot(p.x - viewer.x, p.z - viewer.z) > CROWD.forget)) p.activity = "fade";
  }
  const out = crowd.people.filter((p) => strollers.walks.has(p));
  crowd.near.fill(out);
  resolveContacts(out, crowd.near, crowd.cars, openGround, viewer.riding ? null : viewer, crowd.recoil, dt);
  crowd.people.forEach((p, i) => {
    if (!strollers.walks.has(p)) return;
    animate(p, from[i]!.x, from[i]!.z, dt);
    if (p.activity !== "fade" || p.opacity > 0) return;
    strollers.walks.delete(p);
    calmDown(p.alert);
    p.activity = "away";
    p.left = crowd.random() * 2;
  });
}

/** Back in the old city: its own streets take over. */
export function endStroll(crowd: Crowd, strollers: Strollers): void {
  if (!strollers.active) return;
  strollers.active = false;
  strollers.walks.clear();
  clearStreets(crowd);
}
