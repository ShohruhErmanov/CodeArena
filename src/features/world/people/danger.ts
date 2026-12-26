import { worstThreat, type CarBody, type CarField, type Threat, CREEP } from "./cars";
import type { Ground } from "./ground";
import type { NearGrid } from "./nearGrid";
import type { Person } from "./person";
import { isDown, type Flight } from "./reactions";
import { BODY_RADIUS } from "./walkMap";

/** Seconds between two looks for cars, by the distance to the player: nobody sees whether those far away are quick. */
const LOOK = [{ within: 35, every: 0.1 }, { within: 70, every: 0.25 }, { within: Infinity, every: 0.6 }] as const;
/** People run between these speeds, m/s. */
const RUN = { slow: 2.7, fast: 4.3 };
const ASIDE = { slow: 0.9, fast: 1.6 };
/** Ways out, as shares to the side and forwards with the car. Straight to the side is shortest; ahead and to the side needs no turn. */
const WAYS = [[1, 0], [0.87, 0.5], [0.87, -0.5], [-1, 0], [-0.87, 0.5], [-0.87, -0.5]] as const;

/** How bad a way out is; Infinity where it is blocked. */
function costOf(p: Person, t: Threat, side: number, ahead: number, run: number, ground: Ground, cars: CarField, people: NearGrid<Person>): { cost: number; need: number } {
  const dirX = t.lx * side + t.fx * ahead;
  const dirZ = t.lz * side + t.fz * ahead;
  const need = Math.max(0.3, (t.needed + 0.25 - Math.sign(side) * t.across) / Math.abs(side));
  // Too far for the time that is left: across the bonnet of a car is no way out.
  const late = need / run / Math.max(0.15, t.time);
  let cost = late + Math.max(0, late - 1) * 3;
  const wasOnRoad = ground.isRoad(p.x, p.z);
  for (let d = 0.45; d < need + 0.45; d += 0.45) {
    const at = Math.min(d, need);
    const [x, z] = [p.x + dirX * at, p.z + dirZ * at];
    if (ground.isRoad(x, z)) cost += wasOnRoad ? 0.05 : 0.6;
    else if (!ground.isPassable(x, z) || ground.keepOut(x, z).collided) return { cost: Infinity, need };
  }
  const [endX, endZ] = [p.x + dirX * need, p.z + dirZ * need];
  if (!ground.isPavement(endX, endZ)) cost += 0.25;
  if (ground.isRoad(endX, endZ)) cost += 0.6;
  for (const car of cars.at(endX, endZ)) if (car !== t.car && worstThreat(cars, endX, endZ)?.car === car) cost += 1.5;
  for (const o of people.near(endX, endZ, 0.8)) if (o !== p && Math.hypot(o.x - endX, o.z - endZ) < 0.75) cost += 0.45;
  // The way somebody walks already needs no turning round.
  const pace = Math.hypot(p.vx, p.vz);
  if (pace > 0.3) cost -= (0.3 * (p.vx * dirX + p.vz * dirZ)) / pace;
  return { cost, need };
}

function escape(p: Person, t: Threat, ground: Ground, cars: CarField, people: NearGrid<Person>): Flight {
  let best = { cost: Infinity, need: 1, side: 0, x: t.fx, z: t.fz };
  for (const [side, ahead] of WAYS) {
    const { cost, need } = costOf(p, t, side, ahead, RUN.fast, ground, cars, people);
    if (cost < best.cost) best = { cost, need, side, x: t.lx * side + t.fx * ahead, z: t.lz * side + t.fz * ahead };
  }
  const hurry = best.need / Math.max(0.15, t.time - 0.15);
  // Walled in on both sides: ahead of the car, as fast as possible.
  const run = best.cost === Infinity || hurry > (Math.abs(t.car.speed) < 3.5 ? 2.2 : 1.25) || (Math.abs(t.car.speed) > 4.5 && t.time < 1.8);
  const { slow, fast } = run ? RUN : ASIDE;
  // A step aside is only that; the way itself goes on.
  if (!run) [best.x, best.z] = [t.lx * Math.sign(best.side), t.lz * Math.sign(best.side)];
  return { run, dirX: best.x, dirZ: best.z, speed: best.cost === Infinity ? fast : Math.min(fast, Math.max(slow, hurry * 1.3)), left: run ? 0.45 : 0.3 };
}

/**
 * Looks out for cars now and then, and says what this person does about them: nothing, a step aside, or a run for it. The
 * answer replaces or bends `wanted`; true while it comes from fear and not from where the person was going.
 */
export function mindCars(p: Person, wanted: { vx: number; vz: number }, cars: CarField, people: NearGrid<Person>, ground: Ground, fromPlayer: number, dt: number): boolean {
  const a = p.alert;
  if (isDown(a)) {
    wanted.vx = wanted.vz = 0;
    return true;
  }
  a.look -= dt;
  if (a.look <= 0) {
    const every = LOOK.find((l) => fromPlayer < l.within)!.every;
    a.look = every;
    // Judged by where the person was going, not by the sidestep: else the danger seems over as soon as it is dodged.
    const seen = a.flight ? worstThreat(cars, p.x, p.z, wanted.vx, wanted.vz) : worstThreat(cars, p.x, p.z, p.vx, p.vz, p.heading);
    if (seen) {
      a.watchX = seen.car.x;
      a.watchZ = seen.car.z;
      a.aware += every;
      const startled = (0.08 + (1 - a.nerve) * 0.22) * (seen.time < 0.8 ? 0.4 : 1);
      if (a.flight || a.aware > startled) {
        const next = escape(p, seen, ground, cars, people);
        // Whoever runs keeps running the same way, unless it leads nowhere.
        const kept = a.flight && a.flight.dirX * next.dirX + a.flight.dirZ * next.dirZ > -0.2;
        a.flight = a.flight && kept ? { ...next, run: a.flight.run || next.run, speed: Math.max(a.flight.speed, next.speed) } : next;
      }
    } else if (!a.flight) a.aware = 0;
  }
  const { flight } = a;
  if (!flight) {
    if (a.calm <= 0) return false;
    wanted.vx = wanted.vz = 0;
    return true;
  }
  flight.left -= dt;
  if (flight.left <= 0) {
    if (flight.run) a.calm = 0.5 + (1 - a.nerve) * 0.9;
    a.flight = null;
    a.aware = 0;
    return a.calm > 0;
  }
  if (flight.run) {
    wanted.vx = flight.dirX * flight.speed;
    wanted.vz = flight.dirZ * flight.speed;
    return true;
  }
  // Aside, and on: only what leads towards the car is given up.
  const along = wanted.vx * flight.dirX + wanted.vz * flight.dirZ;
  const [restX, restZ] = [wanted.vx - along * flight.dirX, wanted.vz - along * flight.dirZ];
  wanted.vx = restX * 0.7 + flight.dirX * flight.speed;
  wanted.vz = restZ * 0.7 + flight.dirZ * flight.speed;
  return true;
}

/** Air kept to a standing car, metres, and how far ahead one starts to walk around it. */
const CAR_GAP = BODY_RADIUS + 0.2;
const DETOUR = 3.4;

/** Walks around cars that stand in the way, past the corner that costs least and is free. */
export function goAroundCars(p: Person, wanted: { vx: number; vz: number }, cars: CarField, ground: Ground): void {
  const speed = Math.hypot(wanted.vx, wanted.vz);
  if (speed < 0.05) return;
  let blocking: CarBody | null = null;
  for (const car of cars.at(p.x, p.z)) if (Math.abs(car.speed) < CREEP && crosses(car, p.x, p.z, wanted.vx / speed, wanted.vz / speed, DETOUR, CAR_GAP)) blocking = car;
  if (!blocking) {
    p.alert.detour = null;
    return;
  }
  const car = blocking;
  const [fx, fz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
  const out = CAR_GAP + 0.12;
  const [goalX, goalZ] = [p.x + (wanted.vx / speed) * 9, p.z + (wanted.vz / speed) * 9];
  let best = { cost: Infinity, x: 0, z: 0, corner: 0, road: false };
  for (let corner = 0; corner < 4; corner += 1) {
    const along = corner < 2 ? car.front + out : -car.rear - out;
    const left = (car.half + out) * (corner % 2 === 0 ? 1 : -1);
    const [x, z] = [car.x + fx * along + fz * left, car.z + fz * along - fx * left];
    const [dx, dz] = [x - p.x, z - p.z];
    const distance = Math.hypot(dx, dz);
    if (distance < 0.25 || crosses(car, p.x, p.z, dx / distance, dz / distance, distance, BODY_RADIUS + 0.05)) continue;
    const road = ground.isRoad(x, z);
    if (!road && (!ground.isPassable(x, z) || ground.keepOut(x, z).collided)) continue;
    const kept = p.alert.detour?.car === car.id && p.alert.detour.corner === corner;
    const cost = distance + Math.hypot(goalX - x, goalZ - z) + (road ? 7 : 0) + (road && worstThreat(cars, x, z) ? 20 : 0) - (kept ? 1.2 : 0);
    if (cost < best.cost) best = { cost, x, z, corner, road };
  }
  if (best.cost === Infinity) return;
  p.alert.detour = { car: car.id, corner: best.corner };
  if (best.road) p.alert.offKerb = 0.6;
  const distance = Math.hypot(best.x - p.x, best.z - p.z);
  wanted.vx = ((best.x - p.x) / distance) * speed;
  wanted.vz = ((best.z - p.z) / distance) * speed;
}

/** Whether a straight way of `reach` metres leads through the car, made larger by `gap` on every side. */
function crosses(car: CarBody, x: number, z: number, dirX: number, dirZ: number, reach: number, gap: number): boolean {
  const [fx, fz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
  const [dx, dz] = [x - car.x, z - car.z];
  let from = 0;
  let to = reach;
  for (const [at, way, low, high] of [
    [dx * fx + dz * fz, dirX * fx + dirZ * fz, -car.rear - gap, car.front + gap],
    [dx * fz - dz * fx, dirX * fz - dirZ * fx, -car.half - gap, car.half + gap],
  ] as const) {
    if (Math.abs(way) < 1e-6) {
      if (at <= low || at >= high) return false;
      continue;
    }
    const [a, b] = [(low - at) / way, (high - at) / way];
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
  }
  // Leaving the car's surroundings is not walking into it.
  return to - from > 0.05 && to > 0.3;
}
