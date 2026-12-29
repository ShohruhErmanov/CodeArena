import { avoid, pushApart, type Obstacle } from "@/features/world/people/avoidance";
import { CROWD } from "@/features/world/people/crowd";
import type { Person } from "@/features/world/people/person";
import { BODY_RADIUS } from "@/features/world/people/walkMap";
import type { Point, RoomMap } from "./roomMap";

/** Walking through rooms: along a way found once, around each other, and never in the player's way. */
export type Walker = Person & { way: Point[] };

/** The player: where, and how fast. */
export interface Visitor extends Point {
  vx: number;
  vz: number;
}

/** The velocity somebody would like to have; written by the steering functions, read by `move`. */
const wanted = { vx: 0, vz: 0 };

const between = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export function stand(): void {
  wanted.vx = wanted.vz = 0;
}

export function head(p: Point, to: Point, speed: number): void {
  const distance = between(p, to) || 1;
  wanted.vx = ((to.x - p.x) / distance) * speed;
  wanted.vz = ((to.z - p.z) / distance) * speed;
}

/** Back to the own place after stepping aside for the player, once there is room. */
export function keepPlace(p: Person): void {
  const away = Math.hypot(p.standX - p.x, p.standZ - p.z);
  if (away > 0.12) head(p, { x: p.standX, z: p.standZ }, Math.min(0.7, away * 2));
}

/** Finds the way; false when there is none. */
export function setOff(map: RoomMap, p: Walker, goal: Point): boolean {
  p.way = map.path(p, goal) ?? [];
  p.markAge = 0;
  p.markX = p.x;
  p.markZ = p.z;
  return p.way.length > 0;
}

/** Steers along the way. "stuck": waits too long, and needs another way or another goal. */
export function follow(map: RoomMap, p: Walker, goal: Point, dt: number): "walking" | "arrived" | "stuck" {
  p.markAge += dt;
  if (p.markAge >= 1.5) {
    const isStuck = Math.hypot(p.x - p.markX, p.z - p.markZ) < 0.25;
    p.markAge = 0;
    p.markX = p.x;
    p.markZ = p.z;
    if (isStuck) return "stuck";
    // Who was pushed off the way looks for another one from where they are.
    if (p.way.length > 0 && !map.isLineFree(p, p.way[0]!)) p.way = map.path(p, goal) ?? p.way;
  }
  const last = p.way.length === 1;
  if (p.way.length > 0 && between(p, p.way[0]!) < (last ? 0.12 : 0.3)) p.way.shift();
  if (p.way.length === 0) return "arrived";
  head(p, p.way[0]!, last ? Math.min(p.cruise, 0.25 + between(p, p.way[0]!) * 1.6) : p.cruise);
  return "walking";
}

const obstacles: Obstacle[] = [];

export function move(map: RoomMap, p: Person, others: readonly Person[], player: Visitor | null, dt: number): void {
  obstacles.length = 0;
  if (player) obstacles.push({ ...player, radius: CROWD.playerRadius });
  for (const o of others) if (o !== p && !o.seated) obstacles.push({ x: o.x, z: o.z, vx: o.vx, vz: o.vz, radius: BODY_RADIUS });
  avoid(p, wanted, obstacles, map);
  const limit = CROWD.acceleration * dt;
  const change = Math.hypot(wanted.vx - p.vx, wanted.vz - p.vz);
  const share = change > limit ? limit / change : 1;
  p.vx += (wanted.vx - p.vx) * share;
  p.vz += (wanted.vz - p.vz) * share;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
}

export function separate(map: RoomMap, onFoot: readonly Person[], player: Visitor | null): void {
  onFoot.forEach((a, i) => {
    for (const b of onFoot.slice(i + 1)) {
      const give = a.activity === b.activity ? 0.5 : a.activity === "walk" ? 0.85 : 0.15;
      const before = { x: a.x, z: a.z, vx: 0, vz: 0 };
      pushApart(a, b, CROWD.apart, give);
      pushApart(b, before, CROWD.apart, 1 - give);
    }
    // The player is never stopped: people make way.
    if (player) pushApart(a, player, BODY_RADIUS + CROWD.playerRadius, 1);
    const free = map.keepOutOfSolids(a.x, a.z);
    a.x = free.x;
    a.z = free.z;
  });
}
