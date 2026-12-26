import type { CarBody, CarField } from "./cars";
import type { Ground } from "./ground";
import type { NearGrid } from "./nearGrid";
import type { Person } from "./person";
import { isDown, react, type Move } from "./reactions";
import { BODY_RADIUS } from "./walkMap";

/** Closing speeds, m/s: below the first a touch is only a touch, from the second on somebody loses their footing. */
export const CONTACT = {
  /** Middle to middle, metres. */
  apart: 0.54,
  playerRadius: 0.36,
  brush: 1.1,
  shove: 2.4,
  /** A car at walking pace nudges, a faster one takes people off their feet. */
  carNudge: 0.7,
  carKnock: 3,
  /** Nobody flies through the air, whatever hits them. */
  fastestPush: 7,
  /** Seconds before the same body can be hit again. */
  rest: 1,
} as const;

/** What the touch does to the player: a change of velocity, and a step out of somebody who cannot make room. */
export interface Recoil {
  vx: number;
  vz: number;
  x: number;
  z: number;
}

const isStanding = (p: Person) => p.activity === "stop" || p.activity === "talk";
const usesDoor = (p: Person) => p.activity === "enter" || p.activity === "leave";

function push(p: Person, vx: number, vz: number): void {
  const a = p.alert;
  a.pushX += vx;
  a.pushZ += vz;
  const speed = Math.hypot(a.pushX, a.pushZ);
  if (speed <= CONTACT.fastestPush) return;
  a.pushX *= CONTACT.fastestPush / speed;
  a.pushZ *= CONTACT.fastestPush / speed;
}

/** A jolt as strong as the bump: a brushed shoulder hardly shows. */
function jolt(p: Person, closing: number): void {
  p.alert.rest = CONTACT.rest;
  if (!isDown(p.alert)) react(p.alert, "Stumble", Math.min(1, 0.3 + (closing - CONTACT.brush) * 0.4), null);
}

/** Two people never share a place. Whoever stands keeps it, whoever walks gives way; a hard bump throws both back a little. */
function separate(a: Person, b: Person): void {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const distance = Math.hypot(dx, dz);
  if (distance >= CONTACT.apart) return;
  const [nx, nz] = distance > 1e-6 ? [dx / distance, dz / distance] : [1, 0];
  const closing = -((a.vx + a.alert.pushX - b.vx - b.alert.pushX) * nx + (a.vz + a.alert.pushZ - b.vz - b.alert.pushZ) * nz);
  const fixedA = isStanding(a) || isDown(a.alert);
  const fixedB = isStanding(b) || isDown(b.alert);
  const give = fixedA === fixedB ? 0.5 : fixedA ? 0.15 : 0.85;
  const depth = CONTACT.apart - distance;
  a.x += nx * depth * give;
  a.z += nz * depth * give;
  b.x -= nx * depth * (1 - give);
  b.z -= nz * depth * (1 - give);
  const friends = a.leader === b || b.leader === a || (a.leader !== null && a.leader === b.leader);
  if (closing < CONTACT.brush || friends || a.alert.rest > 0 || b.alert.rest > 0) return;
  push(a, nx * closing * 0.35, nz * closing * 0.35);
  push(b, -nx * closing * 0.35, -nz * closing * 0.35);
  jolt(a, closing);
  jolt(b, closing);
}

/** The player is a body like the others, but heavier to move: the push goes to the other one, the player only loses speed. */
function touchPlayer(p: Person, player: { x: number; z: number; vx: number; vz: number }, recoil: Recoil, dt: number): void {
  const reach = BODY_RADIUS + CONTACT.playerRadius;
  const dx = p.x - player.x;
  const dz = p.z - player.z;
  const distance = Math.hypot(dx, dz);
  if (distance >= reach) return;
  const [nx, nz] = distance > 1e-6 ? [dx / distance, dz / distance] : [1, 0];
  p.x += nx * (reach - distance);
  p.z += nz * (reach - distance);
  const own = Math.max(0, player.vx * nx + player.vz * nz);
  const closing = own - ((p.vx + p.alert.pushX) * nx + (p.vz + p.alert.pushZ) * nz);
  const drag = own * Math.min(1, dt * 7);
  recoil.vx -= nx * drag;
  recoil.vz -= nz * drag;
  if (closing < CONTACT.brush || p.alert.rest > 0) return;
  push(p, nx * closing * 0.55, nz * closing * 0.55);
  recoil.vx -= nx * own * 0.25;
  recoil.vz -= nz * own * 0.25;
  jolt(p, closing);
}

/** A place in a car's own frame. */
function inCar(car: CarBody, x: number, z: number): { along: number; left: number } {
  const [dx, dz, fx, fz] = [x - car.x, z - car.z, Math.sin(car.yaw), Math.cos(car.yaw)];
  return { along: dx * fx + dz * fz, left: dx * fz - dz * fx };
}

/** The nearest way out of a car's outline, or null outside it. A body that was in front of the bumper a moment ago leaves it there. */
function overlap(car: CarBody, p: Person, dt: number): { nx: number; nz: number; depth: number; side: number } | null {
  const { along, left } = inCar(car, p.x, p.z);
  const [front, rear, half] = [car.front + BODY_RADIUS, car.rear + BODY_RADIUS, car.half + BODY_RADIUS];
  if (along >= front || along <= -rear || Math.abs(left) >= half) return null;
  const [fx, fz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
  const own = (p.vx + p.alert.pushX) * fx + (p.vz + p.alert.pushZ) * fz;
  const before = along + (car.speed - own) * dt;
  const side = left < 0 ? -1 : 1;
  const [toFront, toRear, toSide] = [front - along, along + rear, half - Math.abs(left)];
  if (before >= front - 0.05 || (toFront < toSide && toFront < toRear)) return { nx: fx, nz: fz, depth: toFront, side };
  if (before <= 0.05 - rear || toRear < toSide) return { nx: -fx, nz: -fz, depth: toRear, side };
  return { nx: fz * side, nz: -fx * side, depth: toSide, side };
}

const angleBetween = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** From the front people fall back, from behind they tumble forwards: always away from the car, never with a full turn. */
function fallOf(p: Person, nx: number, nz: number): { move: Move; heading: number } {
  const away = Math.atan2(nx, nz);
  return angleBetween(p.heading, away) < Math.PI / 2 ? { move: "Tumble", heading: away } : { move: "Fall", heading: away + Math.PI };
}

function touchCar(p: Person, car: CarBody, ground: Ground, dt: number): void {
  const hit = overlap(car, p, dt);
  if (!hit) return;
  const { nx, nz, depth } = hit;
  const a = p.alert;
  const [carX, carZ] = [Math.sin(car.yaw) * car.speed, Math.cos(car.yaw) * car.speed];
  const closing = (carX - p.vx - a.pushX) * nx + (carZ - p.vz - a.pushZ) * nz;
  const coming = carX * nx + carZ * nz;
  p.x += nx * depth;
  p.z += nz * depth;
  // Out from in front of it, to the nearer side that is free: nobody is pushed along for ever.
  let side = hit.side;
  const [lx, lz] = [Math.cos(car.yaw), -Math.sin(car.yaw)];
  if (!ground.isPassable(p.x + lx * side, p.z + lz * side) && ground.isPassable(p.x - lx * side, p.z - lz * side)) side = -side;
  if (coming > 0.05) {
    a.offKerb = 1;
    const slip = Math.min(1.6, 0.7 + coming * 0.3) * dt;
    p.x += lx * side * slip;
    p.z += lz * side * slip;
  }
  const free = ground.keepOut(p.x, p.z);
  if (free.collided) {
    p.x = free.x;
    p.z = free.z;
    // Between a car and a wall: the car gives way.
    if (coming > 0 && (overlap(car, p, dt)?.depth ?? 0) > 0.08) car.onBlocked?.();
  }
  if (coming < CONTACT.carNudge || closing < CONTACT.carNudge || a.rest > 0 || isDown(a)) return;
  const thrown = Math.min(CONTACT.fastestPush, closing * 0.85);
  const aside = 0.7 + Math.min(1.8, closing * 0.12);
  push(p, nx * thrown + lx * side * aside, nz * thrown + lz * side * aside);
  if (closing < CONTACT.carKnock) {
    a.rest = CONTACT.rest;
    react(a, "Stumble", Math.min(1, 0.5 + closing * 0.2), null);
  } else {
    a.rest = 2.5;
    const { move, heading } = fallOf(p, nx, nz);
    react(a, move, 1, heading);
  }
  car.onHit?.(closing);
}

/**
 * The last word of a step: nobody stands inside somebody else, a car or a wall. `player` is null while the player sits in
 * a car, which is then what people meet.
 */
export function resolveContacts(
  out: readonly Person[],
  people: NearGrid<Person>,
  cars: CarField,
  ground: Ground,
  player: { x: number; z: number; vx: number; vz: number } | null,
  recoil: Recoil,
  dt: number,
): void {
  for (const p of out) if (!usesDoor(p)) for (const car of cars.at(p.x, p.z)) touchCar(p, car, ground, dt);
  // Twice, because moving out of one person's way can lead into another's.
  for (let round = 0; round < 2; round += 1) {
    for (const p of out) {
      for (const o of people.near(p.x, p.z, CONTACT.apart + 0.3)) if (o.id > p.id) separate(p, o);
      if (player) touchPlayer(p, player, recoil, round === 0 ? dt : 0);
    }
    for (const p of out) {
      if (usesDoor(p)) continue;
      const free = ground.keepOut(p.x, p.z);
      p.x = free.x;
      p.z = free.z;
    }
  }
  if (!player) return;
  // Somebody with a wall behind them: the player has to step back.
  for (const p of people.near(player.x, player.z, 1)) {
    const [dx, dz] = [player.x + recoil.x - p.x, player.z + recoil.z - p.z];
    const distance = Math.hypot(dx, dz);
    const depth = BODY_RADIUS + CONTACT.playerRadius - distance;
    if (depth < 0.03 || distance < 1e-6) continue;
    const back = Math.min(depth, 3.5 * dt);
    recoil.x += (dx / distance) * back;
    recoil.z += (dz / distance) * back;
    const into = -((player.vx + recoil.vx) * dx + (player.vz + recoil.vz) * dz) / distance;
    if (into <= 0) continue;
    recoil.vx += (dx / distance) * into;
    recoil.vz += (dz / distance) * into;
  }
}
