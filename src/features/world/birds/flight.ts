import { createRandom, randomBetween } from "@/three/utils/random";
import { getBuilding } from "../config/buildings";
import { PERIMETER } from "../openworld/plan";
import { outside } from "../openworld/terrain";
import type { Bird } from "./bird";
import type { Conditions } from "./conditions";
import { safeHeightAt } from "./safeHeight";

const tower = getBuilding("developer-tower");

/** Metres, seconds and radians. */
export const FLIGHT = {
  speed: { min: 7, max: 12 },
  /** How far above the safe height of the place below them birds like to fly. */
  above: { min: 1, max: 12 },
  /** Nearer than this to the end of the world birds turn back; `limit` is never crossed. */
  area: { turnBack: 60, limit: 20 },
  /** This share of all targets lies around the player, so that the sky above is never empty for long. */
  company: { share: 0.5, from: 45, to: 190 },
  tower: {
    x: tower.center[0],
    z: tower.center[1],
    /** Never closer than this: the corner of the footprint and room for a wing. */
    keepOut: Math.hypot(tower.size[0], tower.size[1]) / 2 + 3,
    avoid: 45,
  },
  /** Birds make room within `notice`, and look `lookAhead` seconds forward for a pass closer than `clear`. `min` is what the tests hold them to. */
  spacing: { notice: 25, clear: 14, lookAhead: 6, min: 6 },
  turnRate: 0.9,
  /** Enough to follow the slope of the safe height at full speed. */
  climbRate: 4.5,
} as const;

/** Longest step simulated at once: after a stall birds carry on instead of jumping. */
const MAX_STEP = 0.1;
const ARRIVED = 12;
/** Seconds a bird looks ahead for higher roofs. */
const LOOK_UP = 1.5;
const MAX_BANK = 0.7;
/** Seconds of beating and of gliding in level flight. */
const BEATING = { min: 3, max: 7 };
const GLIDING = { min: 2, max: 6 };
/** Climbing or sinking faster than this decides between beating and gliding by itself, metres per second. */
const STEEP = 1;
/** How far a bird weaves off the straight line to its target, radians, and how often. */
const WEAVE = { angle: 0.35, rate: 0.45 };
const FULL_TURN = Math.PI * 2;

export interface Flock {
  readonly birds: readonly Bird[];
  readonly random: () => number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** Math.hypot is many times slower, and this runs for every pair of birds in every frame. */
const length = (x: number, y: number, z = 0) => Math.sqrt(x * x + y * y + z * z);
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

const pickSpeed = (random: () => number) => randomBetween(random, FLIGHT.speed.min, FLIGHT.speed.max);

export interface Focus {
  readonly x: number;
  readonly z: number;
}
const isInside = (x: number, z: number) => outside(PERIMETER, x, z) < -FLIGHT.area.turnBack && length(x - FLIGHT.tower.x, z - FLIGHT.tower.z) > FLIGHT.tower.avoid;

/** A point in the air anywhere over the world, neither near its end nor near the tower; often not far from the player. */
function pickPoint(random: () => number, focus: Focus | null): Bird["target"] {
  const { company } = FLIGHT;
  const above = randomBetween(random, FLIGHT.above.min, FLIGHT.above.max);
  const near = focus !== null && random() < company.share;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const angle = random() * FULL_TURN;
    // The square root spreads points evenly over the ring instead of crowding its centre.
    const radius = Math.sqrt(randomBetween(random, company.from ** 2, company.to ** 2));
    const [x, z] = near && focus ? [focus.x + Math.sin(angle) * radius, focus.z + Math.cos(angle) * radius] : [randomBetween(random, PERIMETER.minX, PERIMETER.maxX), randomBetween(random, PERIMETER.minZ, PERIMETER.maxZ)];
    if (isInside(x, z)) return { x, z, above };
  }
  return { x: 0, z: 100, above };
}

const heightOver = (point: Bird["target"]) => safeHeightAt(point.x, point.z) + point.above;

function pickFreePoint(random: () => number, birds: readonly Bird[], focus: Focus | null): Bird["target"] {
  let point = pickPoint(random, focus);
  const taken = () => birds.some((b) => length(b.x - point.x, b.y - heightOver(point), b.z - point.z) < FLIGHT.spacing.notice);
  for (let attempt = 0; attempt < 40 && taken(); attempt += 1) point = pickPoint(random, focus);
  return point;
}

export function createFlock(count: number, seed: number, focus: Focus | null = null): Flock {
  const random = createRandom(seed);
  const birds: Bird[] = [];
  for (let i = 0; i < count; i += 1) {
    const cruise = pickSpeed(random);
    const start = pickFreePoint(random, birds, focus);
    birds.push({
      x: start.x,
      y: heightOver(start),
      z: start.z,
      heading: random() * FULL_TURN,
      speed: cruise,
      cruise,
      climb: 0,
      bank: 0,
      flapPhase: random(),
      flapRate: randomBetween(random, 1.5, 2.1),
      flapEffort: 1,
      beating: true,
      phaseLeft: randomBetween(random, 0, BEATING.max),
      age: random() * 100,
      target: pickPoint(random, focus),
    });
  }
  return { birds, random };
}

/** Where `a` will be relative to `b` when they pass each other, if both keep their course within the look-ahead. */
function nearestPass(a: Bird, b: Bird): { x: number; z: number; distance: number } {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  const vx = Math.sin(a.heading) * a.speed - Math.sin(b.heading) * b.speed;
  const vy = a.climb - b.climb;
  const vz = Math.cos(a.heading) * a.speed - Math.cos(b.heading) * b.speed;
  const closing = vx * vx + vy * vy + vz * vz || 1;
  const time = clamp(-(dx * vx + dy * vy + dz * vz) / closing, 0, FLIGHT.spacing.lookAhead);
  const x = dx + vx * time;
  const z = dz + vz * time;
  return { x, z, distance: length(x, dy + vy * time, z) };
}

/** Direction in which the end of the world is nearest. */
function outwards(x: number, z: number): { x: number; z: number } {
  const dx = outside(PERIMETER, x + 0.5, z) - outside(PERIMETER, x - 0.5, z);
  const dz = outside(PERIMETER, x, z + 0.5) - outside(PERIMETER, x, z - 0.5);
  const size = length(dx, dz) || 1;
  return { x: dx / size, z: dz / size };
}

/** Where the bird wants to go: its target, bent by the tower, the edge and its neighbours. */
function steer(bird: Bird, birds: readonly Bird[]): { x: number; y: number; z: number } {
  const toTarget = length(bird.target.x - bird.x, bird.target.z - bird.z) || 1;
  let x = (bird.target.x - bird.x) / toTarget;
  let z = (bird.target.z - bird.z) / toTarget;
  const ahead = bird.speed * LOOK_UP;
  const safe = Math.max(safeHeightAt(bird.x, bird.z), safeHeightAt(bird.x + Math.sin(bird.heading) * ahead, bird.z + Math.cos(bird.heading) * ahead));
  let y = safe + bird.target.above - bird.y;

  const { tower: t, area, spacing } = FLIGHT;
  const outX = bird.x - t.x;
  const outZ = bird.z - t.z;
  const fromTower = length(outX, outZ) || 1;
  if (fromTower < t.avoid) {
    const push = (2 * (t.avoid - fromTower)) / (t.avoid - t.keepOut);
    // Sideways as well as outwards, on the side it already heads for: straight out alone could stall it in front of the tower.
    const side = outZ * Math.sin(bird.heading) - outX * Math.cos(bird.heading) >= 0 ? 1 : -1;
    x += ((outX + side * outZ) / fromTower) * push;
    z += ((outZ - side * outX) / fromTower) * push;
  }

  const toEdge = -outside(PERIMETER, bird.x, bird.z);
  if (toEdge < area.turnBack) {
    const push = (4 * (area.turnBack - toEdge)) / (area.turnBack - area.limit);
    const out = outwards(bird.x, bird.z);
    x -= out.x * push;
    z -= out.z * push;
  }

  let dodge = 0;
  for (const other of birds) {
    if (other === bird) continue;
    const dx = bird.x - other.x;
    const dy = bird.y - other.y;
    const dz = bird.z - other.z;
    const distance = length(dx, dy, dz) || 1;
    if (distance < spacing.notice) {
      const push = 2 * (1 - distance / spacing.notice);
      x += (dx / distance) * push;
      z += (dz / distance) * push;
    }
    const pass = nearestPass(bird, other);
    if (pass.distance >= spacing.clear) continue;
    const urgency = 1 - pass.distance / spacing.clear;
    dodge += (Math.sign(dy) || 1) * urgency;
    // Widen the side they will pass on anyway.
    const aside = length(pass.x, pass.z) || 1;
    x += (pass.x / aside) * urgency * 3;
    z += (pass.z / aside) * urgency * 3;
  }
  // Turning alone is too slow when two birds meet head-on: the higher one climbs and the lower one sinks, if the roofs allow.
  if (dodge !== 0) y = dodge * 120;
  return { x, y, z };
}

/** Keeps a bird out of the tower, inside the flight area and above the roofs. */
function confine(bird: Bird): void {
  const { tower: t, area } = FLIGHT;
  const fromTower = length(bird.x - t.x, bird.z - t.z) || 1;
  if (fromTower < t.keepOut) {
    bird.x = t.x + ((bird.x - t.x) / fromTower) * t.keepOut;
    bird.z = t.z + ((bird.z - t.z) / fromTower) * t.keepOut;
  }
  const over = outside(PERIMETER, bird.x, bird.z) + area.limit;
  if (over > 0) {
    const out = outwards(bird.x, bird.z);
    bird.x -= out.x * over;
    bird.z -= out.z * over;
  }
  bird.y = Math.max(bird.y, safeHeightAt(bird.x, bird.z));
}

function moveBird(bird: Bird, flock: Flock, dt: number, focus: Focus | null): void {
  if (length(bird.target.x - bird.x, bird.target.z - bird.z) < ARRIVED) {
    bird.target = pickPoint(flock.random, focus);
    bird.cruise = pickSpeed(flock.random);
  }
  bird.age += dt;

  const wish = steer(bird, flock.birds);
  const error = Math.atan2(wish.x, wish.z) + WEAVE.angle * Math.sin(bird.age * WEAVE.rate) - bird.heading;
  const turn = clamp(Math.atan2(Math.sin(error), Math.cos(error)) * 2, -FLIGHT.turnRate, FLIGHT.turnRate);
  bird.heading = (bird.heading + turn * dt + FULL_TURN) % FULL_TURN;
  bird.bank += ((turn / FLIGHT.turnRate) * MAX_BANK - bird.bank) * ease(3, dt);
  bird.climb += (clamp(wish.y * 0.5, -FLIGHT.climbRate, FLIGHT.climbRate) - bird.climb) * ease(3, dt);

  // Height is traded for speed, as in a real glide.
  bird.speed += (clamp(bird.cruise - bird.climb * 0.8, FLIGHT.speed.min, FLIGHT.speed.max) - bird.speed) * ease(0.6, dt);

  bird.x += Math.sin(bird.heading) * bird.speed * dt;
  bird.y += bird.climb * dt;
  bird.z += Math.cos(bird.heading) * bird.speed * dt;
  confine(bird);

  beatWings(bird, flock.random, dt);
}

/** Level flight alternates between beating and gliding; climbing is always work and sinking never is. */
function beatWings(bird: Bird, random: () => number, dt: number): void {
  bird.phaseLeft -= dt;
  if (bird.phaseLeft <= 0) {
    bird.beating = !bird.beating;
    const { min, max } = bird.beating ? BEATING : GLIDING;
    bird.phaseLeft = randomBetween(random, min, max);
  }
  const beats = bird.climb > STEEP || (bird.beating && bird.climb > -STEEP);
  bird.flapEffort += ((beats ? 1 : 0) - bird.flapEffort) * ease(2, dt);
  bird.flapPhase = (bird.flapPhase + bird.flapRate * (0.5 + bird.flapEffort / 2) * dt) % 1;
}

/** Advances every bird. Mutates the flock: it lives outside React and is read once per frame. */
export function stepFlock(flock: Flock, delta: number, focus: Focus | null = null): void {
  const dt = clamp(delta, 0, MAX_STEP);
  if (dt === 0) return;
  for (const bird of flock.birds) moveBird(bird, flock, dt, focus);
}

/** Farther away than this nobody sees a stork come or go. */
const UNSEEN = 260;
/** Storks keep to their nests at night and in heavy rain or storm, but some are always out. They come and go out of sight. */
export function thinFlock({ birds }: Flock, { night, rain, wind }: Conditions, focus: Focus): void {
  const out = Math.ceil(birds.length * (1 - 0.7 * Math.max(night, Math.min(1, rain * 1.5), clamp((wind - 9) / 8, 0, 1))));
  birds.forEach((bird, i) => {
    const wanted = i >= out;
    if ((bird.hidden ?? false) !== wanted && length(bird.x - focus.x, bird.z - focus.z) > UNSEEN) bird.hidden = wanted;
  });
}
