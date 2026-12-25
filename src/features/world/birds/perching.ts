import { createRandom, randomBetween } from "@/three/utils/random";
import { useCalendar } from "../climate/calendarStore";
import { treePiece } from "../climate/seasonal/seasonLook";
import { PERIMETER } from "../openworld/plan";
import { outside } from "../openworld/terrain";
import { FAIR, liveliness, RAINING, STORMY, type Conditions } from "./conditions";
import { groundLanding, shorePoint, waterLanding, type BirdWorld, type Landing, type LandingKind } from "./landings";
import { exitsOf, placeOn, planRoute, type Heading, type Place, type Route } from "./route";

export type Species = "pigeon" | "crow" | "gull";
export const SPECIES: readonly Species[] = ["pigeon", "crow", "gull"];

interface Nature {
  /** Speeds in the air and on foot, m/s; wing beats per second. */
  cruise: readonly [number, number];
  walk: number;
  beats: number;
  /** Seconds of beating and of gliding on the way. */
  beating: readonly [number, number];
  gliding: readonly [number, number];
  /** Metres at which a person on foot is too near. */
  wary: number;
  /** Metres above roofs and trees at which it flies. */
  above: readonly [number, number];
  /** Birds that keep together. */
  party: number;
  /** Where it likes to be on a fair day. */
  likes: Readonly<Record<LandingKind | "shore", number>>;
}
export const NATURE: Record<Species, Nature> = {
  pigeon: { cruise: [8.5, 11.5], walk: 0.42, beats: 5.2, beating: [2.5, 6], gliding: [0.5, 1.4], wary: 4, above: [1, 7], party: 4, likes: { ground: 5, shore: 0.4, water: 0, branch: 2.6, crown: 0.6, roof: 2, rail: 0.8 } },
  crow: { cruise: [7.5, 10], walk: 0.5, beats: 3.3, beating: [2.5, 7], gliding: [1, 3], wary: 7.5, above: [2, 14], party: 2, likes: { ground: 2.6, shore: 0.5, water: 0, branch: 5, crown: 1.6, roof: 1.6, rail: 0.3 } },
  gull: { cruise: [7, 10], walk: 0.45, beats: 2.5, beating: [1.5, 4], gliding: [3, 8], wary: 6, above: [4, 18], party: 3, likes: { ground: 0.6, shore: 3, water: 4, branch: 0, crown: 0, roof: 1, rail: 2 } },
};

type Act = "look" | "walk" | "peck" | "preen" | "sleep" | "alert";

/** Birds of a feather: whoever leaves first says where the others go. */
interface Party {
  x: number;
  z: number;
  kind: LandingKind;
  /** Seconds for which the others still follow. */
  fresh: number;
}

/** One bird that flies, lands and lives on the ground and in the trees. Changed in place; heading in radians, 0 = +Z. */
export interface PerchingBird {
  species: Species;
  party: Party;
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  bank: number;
  speed: number;
  cruise: number;
  /** Where it sits or walks; null in the air. */
  at: Landing | null;
  /** Where it is going; kept while it gets ready to leave. */
  goal: Landing | null;
  route: Route | null;
  /** Share of the route that lies behind it. */
  share: number;
  /** Seconds until it jumps off, once it has decided to. */
  ready: number;
  looked: boolean;
  /** 1 with spread wings, 0 with folded ones. */
  spread: number;
  flapPhase: number;
  flapEffort: number;
  beating: boolean;
  beatLeft: number;
  act: Act;
  actLeft: number;
  /** Seconds it still wants to stay, on a fair day. */
  stay: number;
  walkTo: Heading | null;
  turnTo: number;
  headTurn: number;
  headTurnTo: number;
  /** 0 upright, 1 bill on the ground, negative stretched up. */
  dip: number;
  stride: number;
  striding: number;
  /** Searches for a new place that came to nothing. */
  tries: number;
  /** Personal share of the usual distance to people. */
  nerve: number;
  /** Seconds until it flies up from fright; null while it is calm. */
  startle: number | null;
  /** Where it was frightened away from. */
  home: Heading | null;
  age: number;
  /** Time not simulated yet: far birds are moved in larger steps. */
  owed: number;
  tint: number;
}

/** Whoever is in the streets. */
export interface Scene {
  player: { x: number; y: number; z: number; speed: number };
  /** Cars that move, with their speed; pedestrians. */
  cars: readonly { x: number; z: number; speed: number }[];
  people: readonly { x: number; z: number; opacity: number }[];
  conditions: Conditions;
}

export interface PerchingFlock {
  readonly birds: readonly PerchingBird[];
  readonly world: BirdWorld;
  readonly random: () => number;
  /** Where the player was, to notice travel; seconds until the numbers around them are looked at again. */
  seen: { x: number; z: number };
  recount: number;
  /** Looking for a way takes much longer than anything else: only one bird does so in a frame, the others wait their turn. */
  mayPlan: boolean;
}

export const LIFE = {
  /** Around the player live this share of all birds, within this many metres. The rest is spread over the whole world. */
  company: 0.62,
  near: 170,
  /** Nobody sees a bird from farther away than this. */
  unseen: 250,
  /** The player went somewhere else at once. */
  jump: 110,
  /** Beyond these distances birds are simulated in steps of this many seconds. */
  steps: [[260, 0.5], [110, 0.12], [55, 1 / 25]] as const,
} as const;

const FULL_TURN = Math.PI * 2;
const MAX_STEP = 0.1;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const turned = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const flat = (a: Heading, b: Heading) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
const between = (random: () => number, [min, max]: readonly [number, number]) => randomBetween(random, min, max);
const place: Place = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

// ── Where to go ────────────────────────────────────────────────────────────────────────────────────

/** How much a kind of place is worth to a bird in this weather, at this hour. */
export function appeal(species: Species, kind: LandingKind | "shore", c: Conditions): number {
  let worth = NATURE[species].likes[kind];
  const open = kind === "ground" || kind === "shore" || kind === "roof" || kind === "rail";
  // Leaves that have fallen carry nobody, and tops of trees swing in a storm.
  if (kind === "crown" && (c.bare > 0.2 || c.wind > STORMY)) return 0;
  if (c.night > 0.5) {
    if (kind === "ground" || kind === "shore") return 0;
    if (kind === "branch") worth *= 2.5;
  }
  if (c.rain > RAINING) worth *= kind === "branch" ? 3 : kind === "crown" ? 0.2 : open ? 0.25 : 1;
  if (c.snow > RAINING && kind === "branch") worth *= 1.6;
  if (c.wind > STORMY && (kind === "roof" || kind === "rail")) worth *= 0.2;
  return worth;
}

function pickKind(species: Species, conditions: Conditions, random: () => number): LandingKind | "shore" {
  const kinds = Object.keys(NATURE[species].likes) as (LandingKind | "shore")[];
  const worth = kinds.map((k) => appeal(species, k, conditions));
  let at = random() * worth.reduce((a, b) => a + b, 0);
  return kinds.find((_, i) => (at -= worth[i]!) < 0) ?? "ground";
}

/** The tree looks right for this perch today. */
const stands = ({ only }: Landing): boolean => !only || treePiece(useCalendar.getState(), only.spot) === only.piece;

/** Metres between two birds that sit. */
const ROOM = 0.6;
const isFree = (birds: readonly PerchingBird[], own: PerchingBird | null, l: Landing): boolean =>
  birds.every((b) => {
    if (b === own) return true;
    const spot = b.goal ?? b.at;
    const [x, y, z] = b.at && !b.goal ? [b.x, b.y, b.z] : spot ? [spot.x, spot.y, spot.z] : [Infinity, 0, 0];
    return (x - l.x) ** 2 + (z - l.z) ** 2 + (y - l.y) ** 2 > ROOM * ROOM;
  });

interface Search {
  x: number;
  z: number;
  /** Metres from there within which the new place lies. */
  reach: number;
  least?: number;
  /** Nobody lands beside a person. */
  danger?: { x: number; z: number; room: number } | null;
  kind?: LandingKind;
}

function findLanding(flock: Pick<PerchingFlock, "world" | "random" | "birds">, bird: PerchingBird | null, species: Species, conditions: Conditions, search: Search): Landing | null {
  const { world, random, birds } = flock;
  const { danger, least = 0 } = search;
  const good = (l: Landing | null): l is Landing =>
    l !== null && outside(PERIMETER, l.x, l.z) < 25 && (!danger || flat(l, danger) > danger.room) && flat(l, search) >= least && stands(l) && isFree(birds, bird, l);
  for (let attempt = 0; attempt < 14; attempt += 1) {
    const kind = search.kind ?? pickKind(species, conditions, random);
    const angle = random() * FULL_TURN;
    const far = Math.sqrt(randomBetween(random, (least / search.reach) ** 2, 1)) * search.reach;
    const [x, z] = kind === "shore" ? shorePoint(random) : [search.x + Math.sin(angle) * far, search.z + Math.cos(angle) * far];
    let landing: Landing | null = null;
    if (kind === "ground" || kind === "shore") {
      if (kind === "shore" && flat({ x, z }, search) > Math.max(160, search.reach)) continue;
      landing = groundLanding(world, x, z);
    } else if (kind === "water") landing = waterLanding(world, x, z, Math.max(160, search.reach), random);
    else {
      let seen = 0;
      world.visitPerches(x, z, Math.min(30, search.reach), (l) => {
        if (l.kind !== kind) return;
        seen += 1;
        if (random() * seen < 1) landing = l;
      });
    }
    const fits = kind === "shore" || kind === "water" ? landing && isFree(birds, bird, landing) && (!danger || flat(landing, danger) > danger.room) : good(landing);
    // Last, because it takes longest.
    if (landing && fits && exitsOf(world, landing).length > 0) return landing;
  }
  return null;
}

/** Any point of the playable world. */
function anywhere(random: () => number): Heading {
  for (;;) {
    const point = { x: randomBetween(random, PERIMETER.minX, PERIMETER.maxX), z: randomBetween(random, PERIMETER.minZ, PERIMETER.maxZ) };
    if (outside(PERIMETER, point.x, point.z) < -15) return point;
  }
}

// ── Life on the ground and in the trees ────────────────────────────────────────────────────────────

const STAY: Record<LandingKind, readonly [number, number]> = { ground: [10, 45], water: [20, 80], branch: [14, 70], crown: [10, 40], roof: [12, 60], rail: [8, 35] };

function settle(bird: PerchingBird, landing: Landing, random: () => number): void {
  Object.assign(bird, { at: landing, goal: null, route: null, x: landing.x, y: landing.y, z: landing.z, speed: 0, pitch: 0, bank: 0, startle: null, walkTo: null, looked: false });
  bird.turnTo = bird.heading;
  bird.stay = between(random, STAY[landing.kind]);
  bird.act = "look";
  bird.actLeft = randomBetween(random, 0.5, 2);
}

function createBird(species: Species, party: Party, landing: Landing, random: () => number): PerchingBird {
  const nature = NATURE[species];
  const bird: PerchingBird = {
    species, party, x: 0, y: 0, z: 0, heading: random() * FULL_TURN, pitch: 0, bank: 0, speed: 0, cruise: between(random, nature.cruise), at: null, goal: null, route: null, share: 0, ready: 0, looked: false,
    spread: 0, flapPhase: random(), flapEffort: 0, beating: true, beatLeft: 0, act: "look", actLeft: 0, stay: 0, walkTo: null, turnTo: 0, headTurn: 0, headTurnTo: 0, dip: 0, stride: random(), striding: 0,
    nerve: randomBetween(random, 0.7, 1.5), startle: null, tries: 0, home: null, age: random() * 100, owed: random() * 0.5, tint: randomBetween(random, 0.8, 1.2),
  };
  settle(bird, landing, random);
  // They have been here for a while already.
  bird.stay *= random();
  return bird;
}

/** Out of twelve birds six are pigeons, four crows and two gulls. */
const MIX: readonly Species[] = ["pigeon", "crow", "pigeon", "gull", "crow", "pigeon"];

const searchAround = (random: () => number, player: Heading, party: Party | null): Search =>
  party ? { x: party.x, z: party.z, reach: 9 } : random() < LIFE.company ? { x: player.x, z: player.z, reach: LIFE.near * 0.8, least: 9 } : { ...anywhere(random), reach: 60 };

export function createPerchingFlock(world: BirdWorld, count: number, seed: number, player: Heading, conditions: Conditions = FAIR): PerchingFlock {
  const random = createRandom(seed);
  const birds: PerchingBird[] = [];
  const flock: PerchingFlock = { birds, world, random, seen: { x: player.x, z: player.z }, recount: 2, mayPlan: true };
  for (let group = 0; birds.length < count; group += 1) {
    const species = MIX[group % MIX.length]!;
    const party: Party = { x: 0, z: 0, kind: "ground", fresh: 0 };
    const size = 1 + Math.floor(random() * NATURE[species].party);
    for (let i = 0; i < size && birds.length < count; i += 1) {
      const landing = findLanding(flock, null, species, conditions, searchAround(random, player, i > 0 ? party : null)) ?? findLanding(flock, null, species, conditions, { ...anywhere(random), reach: 200 });
      if (!landing) continue;
      if (i === 0) Object.assign(party, { x: landing.x, z: landing.z, kind: landing.kind });
      birds.push(createBird(species, party, landing, random));
    }
    // A world without any place for them stays empty.
    if (group > count * 6) break;
  }
  return flock;
}

/** Metres from which this bird no longer bears a person, who counts for more when running. */
export const alarmOf = (bird: PerchingBird, speed: number): number => NATURE[bird.species].wary * bird.nerve * (speed > 4.2 ? 1.5 : speed < 0.3 ? 0.75 : 1) + (bird.at && bird.at.kind !== "ground" ? 1.5 : 0);

/** Looks for danger. The nearer, the sooner it goes; every bird takes its own moment to notice. */
function watch(bird: PerchingBird, { player, cars, people }: Scene, random: () => number): void {
  if (bird.startle !== null || !bird.at) return;
  const away = flat(bird, player);
  // High up on a roof nobody is near.
  const reachable = Math.abs(bird.y - player.y) < 8;
  const alarm = alarmOf(bird, player.speed);
  if (reachable && away < alarm) {
    bird.startle = randomBetween(random, 0.04, 0.75) * clamp(away / alarm, 0.25, 1);
    return;
  }
  if (cars.some((c) => c.speed > 1.5 && flat(bird, c) < 5 + c.speed * 0.45) && reachable) {
    bird.startle = randomBetween(random, 0.03, 0.35);
    return;
  }
  if (bird.at.kind === "ground" && people.some((p) => p.opacity > 0.4 && Math.abs(p.x - bird.x) < 1.7 && Math.abs(p.z - bird.z) < 1.7)) {
    bird.startle = randomBetween(random, 0.05, 0.4);
    return;
  }
  if (reachable && away < alarm * 1.7 && bird.act !== "sleep") {
    bird.act = "alert";
    bird.actLeft = 0.6;
    bird.headTurnTo = clamp(turned(bird.heading, Math.atan2(player.x - bird.x, player.z - bird.z)), -1.3, 1.3);
  }
}

function nextAct(bird: PerchingBird, { world, random }: PerchingFlock, c: Conditions): void {
  const chance = random();
  const ground = bird.at?.kind === "ground";
  bird.walkTo = null;
  if (c.night > 0.6 && !ground) {
    bird.act = "sleep";
    bird.actLeft = randomBetween(random, 8, 30);
    bird.headTurnTo = 0;
    return;
  }
  if (ground && chance < 0.42) {
    const angle = bird.heading + randomBetween(random, -1.6, 1.6);
    const far = randomBetween(random, 0.5, 2.6);
    const to = { x: bird.x + Math.sin(angle) * far, z: bird.z + Math.cos(angle) * far };
    if (groundLanding(world, to.x, to.z) && groundLanding(world, (to.x + bird.x) / 2, (to.z + bird.z) / 2)) {
      bird.act = "walk";
      bird.walkTo = to;
      bird.actLeft = 9;
      bird.headTurnTo = 0;
      return;
    }
  }
  if (ground && chance < 0.8) {
    bird.act = "peck";
    bird.actLeft = randomBetween(random, 1.2, 3.6);
    bird.headTurnTo = 0;
    return;
  }
  if (chance > 0.88) {
    bird.act = "preen";
    bird.actLeft = randomBetween(random, 1.5, 4);
    bird.headTurnTo = random() < 0.5 ? -1.9 : 1.9;
    return;
  }
  bird.act = "look";
  bird.actLeft = randomBetween(random, 0.7, 3);
  bird.headTurnTo = randomBetween(random, -1.2, 1.2);
  // In a strong wind birds face it, so that it does not lift their feathers.
  if (c.wind > 6) bird.turnTo = Math.atan2(-c.windX, -c.windZ) + randomBetween(random, -0.3, 0.3);
  else if (random() < 0.3 && bird.at?.kind !== "roof" && bird.at?.kind !== "rail") bird.turnTo = bird.heading + randomBetween(random, -1.4, 1.4);
}

/** Seconds of one peck. */
const PECK = 0.55;

function live(bird: PerchingBird, flock: PerchingFlock, scene: Scene, dt: number, near: boolean): void {
  const { random, world } = flock;
  const c = scene.conditions;
  bird.age += dt;
  bird.spread = Math.max(0, bird.spread - dt / 0.3);
  bird.flapEffort *= 1 - ease(9, dt);
  const { kind } = bird.at!;
  const unsuitable = kind !== "water" && appeal(bird.species, kind, c) < NATURE[bird.species].likes[kind] * 0.3;
  bird.stay -= dt * (unsuitable ? 1 : liveliness(c));
  bird.actLeft -= dt;
  if (bird.act === "sleep" && c.night < 0.4) bird.actLeft = 0;
  if (bird.actLeft <= 0) nextAct(bird, flock, c);
  if (near) watch(bird, scene, random);

  // Bad weather and dusk move those who sit in the open, one after the other.
  if (unsuitable && bird.stay > 1 && random() < dt * 0.12) bird.stay = randomBetween(random, 0, 1);

  let walking = 0;
  if (bird.walkTo && bird.act === "walk") {
    const [dx, dz] = [bird.walkTo.x - bird.x, bird.walkTo.z - bird.z];
    const left = Math.sqrt(dx * dx + dz * dz);
    if (left < 0.08) bird.actLeft = 0;
    else {
      const off = turned(bird.heading, Math.atan2(dx, dz));
      bird.heading += clamp(off, -4 * dt, 4 * dt);
      walking = Math.abs(off) > 0.7 ? 0 : NATURE[bird.species].walk;
      const step = Math.min(left, walking * dt);
      bird.x += (dx / left) * step;
      bird.z += (dz / left) * step;
    }
    bird.turnTo = bird.heading;
    bird.y += (world.groundAt(bird.x, bird.z) - bird.y) * ease(14, dt);
  } else bird.heading += clamp(turned(bird.heading, bird.turnTo), -2.6 * dt, 2.6 * dt);
  bird.striding += ((walking > 0 ? 1 : 0) - bird.striding) * ease(10, dt);
  bird.stride = (bird.stride + (walking / 0.24) * dt) % 1;
  bird.headTurn += (bird.headTurnTo - bird.headTurn) * ease(bird.act === "sleep" ? 1.5 : 9, dt);
  const peck = bird.act === "peck" ? Math.max(0, Math.sin((bird.age / PECK) * Math.PI)) * (Math.sin(bird.age * 1.7) > -0.5 ? 1 : 0.15) : 0;
  const dip = bird.act === "peck" ? peck : bird.act === "preen" ? 0.3 + 0.1 * Math.sin(bird.age * 9) : bird.act === "sleep" ? 0.22 : bird.act === "alert" ? -0.15 : 0;
  bird.dip += (dip - bird.dip) * ease(bird.act === "peck" ? 22 : 7, dt);
}

// ── In the air ─────────────────────────────────────────────────────────────────────────────────────

/** Decides where to go and jumps off; false when there is no way out right now. */
function leave(bird: PerchingBird, flock: PerchingFlock, scene: Scene, frightened: boolean): boolean {
  const { random, world, birds } = flock;
  const { player, conditions } = scene;
  const danger = { x: player.x, z: player.z, room: frightened ? Math.max(20, alarmOf(bird, 5) * 1.8) : alarmOf(bird, 2) * 1.4 };
  const { party } = bird;
  const searches: Search[] = [];
  if (frightened) {
    // From tree to tree, from the lawn to anywhere safe.
    if (bird.at?.kind === "branch" || bird.at?.kind === "crown") searches.push({ x: bird.x, z: bird.z, reach: 75, least: 12, danger, kind: "branch" });
    searches.push({ x: bird.x, z: bird.z, reach: 80, least: 14, danger }, { x: bird.x, z: bird.z, reach: 160, danger });
  } else {
    if (party.fresh > 0) searches.push({ x: party.x, z: party.z, reach: 9, danger, kind: party.kind });
    else if (bird.home && flat(bird.home, player) > 22) searches.push({ x: bird.home.x, z: bird.home.z, reach: 12, danger });
    const far = random();
    searches.push({ x: bird.x, z: bird.z, reach: far < 0.55 ? 60 : far < 0.88 ? 150 : 420, least: far < 0.55 ? 6 : 40, danger }, { x: bird.x, z: bird.z, reach: 120, danger });
  }
  const storm = clamp((conditions.wind - 6) / 8, 0, 1);
  // One search in a frame; the next follows with the next frame that has time for it.
  const goal = findLanding(flock, bird, bird.species, conditions, searches[bird.tries % searches.length]!);
  bird.tries += 1;
  if (!goal) return false;
  const from: Landing = bird.at!.kind === "ground" ? { ...bird.at!, x: bird.x, y: bird.y, z: bird.z } : bird.at!;
  const route = planRoute(world, from, goal, { above: between(random, NATURE[bird.species].above) * (1 - 0.75 * storm), avoid: frightened ? player : null }, random);
  if (!route) return false;
  Object.assign(bird, { goal, route, share: 0, tries: 0, startle: null, looked: false, act: "look", actLeft: 1 });
  bird.ready = frightened ? 0.08 : randomBetween(random, 0.2, 0.45);
  bird.cruise = between(random, NATURE[bird.species].cruise) * (frightened ? 1.2 : 1);
  // Once back it stays or leaves as it likes.
  if (!frightened && bird.home && flat(goal, bird.home) < 13) bird.home = null;
  if (frightened) {
    bird.home ??= { x: bird.x, z: bird.z };
    // Alarm runs through those beside it, but not through all.
    for (const b of birds) if (b !== bird && b.at && !b.goal && b.startle === null && flat(b, bird) < 5 && random() < 0.55) b.startle = randomBetween(random, 0.15, 1.1);
  } else if (party.fresh <= 0) {
    Object.assign(party, { x: goal.x, z: goal.z, kind: goal.kind, fresh: 6 });
    for (const b of birds) if (b.party === party && b !== bird && b.at && !b.goal && flat(b, bird) < 14 && random() < 0.8) b.stay = Math.min(b.stay, randomBetween(random, 0.2, 1.4));
  }
  return true;
}

function fly(bird: PerchingBird, flock: PerchingFlock, scene: Scene, dt: number): void {
  const { random, world } = flock;
  const { player, conditions: c } = scene;
  const nature = NATURE[bird.species];
  let route = bird.route!;
  bird.age += dt;
  bird.spread = Math.min(1, bird.spread + dt / 0.14);
  const left = (1 - bird.share) * route.length;

  // Somebody stands where it wants to land: it flies on to another place.
  if (!bird.looked && left < 17) {
    bird.looked = true;
    if (left > 9 && flat(bird.goal!, player) < alarmOf(bird, player.speed) * 1.3) {
      const goal = findLanding(flock, bird, bird.species, c, { x: bird.x, z: bird.z, reach: 90, least: 22, danger: { x: player.x, z: player.z, room: 20 } });
      const other = goal && planRoute(world, { x: bird.x, y: bird.y, z: bird.z, heading: bird.heading }, goal, { above: between(random, nature.above) }, random);
      if (other) {
        Object.assign(bird, { goal, route: other, share: 0, looked: false });
        route = other;
      }
    }
  }

  placeOn(route, bird.share, place);
  // Where points lie close together the curve hardly moves: without a lower limit the bird would leap ahead.
  const size = Math.max(1, Math.sqrt(place.dx ** 2 + place.dy ** 2 + place.dz ** 2));
  // With the wind it gets on faster, against it slower; before the perch it brakes.
  const wind = clamp(((place.dx * c.windX + place.dz * c.windZ) / size) * 0.3, -3, 4);
  const wanted = Math.min(bird.cruise + wind, 1.2 + Math.sqrt(6.4 * Math.max(0, left - 0.4)));
  bird.speed = Math.min(wanted, bird.speed + 7.5 * dt);
  bird.share += Math.min((bird.speed * dt) / size, 0.9) / (route.count - 1);
  if (bird.share >= 1) {
    settle(bird, bird.goal!, random);
    if (bird.home) bird.stay = randomBetween(random, 15, 50);
    return;
  }
  placeOn(route, bird.share, place);
  bird.x = place.x;
  bird.y = place.y;
  bird.z = place.z;
  const level = Math.sqrt(place.dx ** 2 + place.dz ** 2);
  if (level > 0.05) {
    const off = turned(bird.heading, Math.atan2(place.dx, place.dz));
    const turn = off * ease(9, dt);
    bird.heading += turn;
    const gusts = c.wind > 5 ? Math.sin(bird.age * 2.7) * Math.min(0.25, (c.wind - 5) * 0.03) : 0;
    bird.bank += (clamp(((turn / dt) * bird.speed) / 14, -0.8, 0.8) + gusts - bird.bank) * ease(5, dt);
  }
  const rise = Math.atan2(place.dy, level);
  // Before it touches down it stands up in the air and beats against its own speed.
  const flare = clamp(1 - left / 4.5, 0, 1);
  bird.pitch += (rise * 0.8 + flare * 0.75 - bird.pitch) * ease(8, dt);
  bird.headTurn *= 1 - ease(6, dt);
  bird.dip *= 1 - ease(6, dt);

  bird.beatLeft -= dt;
  if (bird.beatLeft <= 0) {
    bird.beating = !bird.beating;
    bird.beatLeft = between(random, bird.beating ? nature.beating : nature.gliding);
  }
  const works = flare > 0 || bird.speed < bird.cruise * 0.7 || rise > 0.12 || (bird.beating && rise > -0.25);
  bird.flapEffort += ((works ? 1 : 0) - bird.flapEffort) * ease(works ? 9 : 4, dt);
  bird.flapPhase = (bird.flapPhase + nature.beats * (flare > 0 || bird.speed < 5 ? 1.25 : 1) * dt) % 1;
}

function stepBird(bird: PerchingBird, flock: PerchingFlock, scene: Scene, dt: number, near: boolean): void {
  if (bird.route && !bird.at) return fly(bird, flock, scene, dt);
  if (bird.goal) {
    // Turns to where it will go, crouches, and is off.
    bird.ready -= dt;
    placeOn(bird.route!, 0.01, place);
    bird.heading += turned(bird.heading, Math.atan2(place.dx, place.dz)) * ease(16, dt);
    bird.dip += (0.25 - bird.dip) * ease(14, dt);
    bird.striding *= 1 - ease(14, dt);
    if (bird.ready <= 0) {
      Object.assign(bird, { at: null, speed: 2.2, flapEffort: 1, beating: true, beatLeft: 2, pitch: 0.5 });
    }
    return;
  }
  live(bird, flock, scene, dt, near);
  const frightened = bird.startle !== null;
  if (bird.startle !== null) bird.startle -= dt;
  if ((bird.startle ?? bird.stay) > 0 || !flock.mayPlan) return;
  flock.mayPlan = false;
  if (leave(bird, flock, scene, frightened)) return;
  if (frightened) bird.startle = 0.03;
  else bird.stay = bird.tries % 4 === 0 ? randomBetween(flock.random, 2, 6) : 0.1;
}

/** Keeps life around the player: whoever nobody can see comes flying in from afar. */
function gather(flock: PerchingFlock, { player, conditions }: Scene): void {
  const { birds, random, world } = flock;
  const around = birds.filter((b) => flat(b, player) < LIFE.near || (b.goal && flat(b.goal, player) < LIFE.near)).length;
  if (around >= birds.length * LIFE.company) return;
  const bird = birds.find((b) => flat(b, player) > LIFE.unseen && (!b.goal || flat(b.goal, player) > LIFE.unseen));
  if (!bird) return;
  const goal = findLanding(flock, bird, bird.species, conditions, { x: player.x, z: player.z, reach: 120, least: 18 });
  if (!goal) return;
  const angle = random() * FULL_TURN;
  const from = { x: player.x + Math.sin(angle) * 235, z: player.z + Math.cos(angle) * 235 };
  if (outside(PERIMETER, from.x, from.z) > -10) return;
  const y = Math.max(world.groundAt(from.x, from.z) + 12, world.topAt(from.x, from.z, 4) + 6);
  const route = planRoute(world, { ...from, y, heading: Math.atan2(goal.x - from.x, goal.z - from.z) }, goal, { above: between(random, NATURE[bird.species].above) }, random);
  if (!route) return;
  Object.assign(bird, { ...from, y, at: null, goal, route, share: 0, looked: false, speed: bird.cruise, spread: 1, startle: null, home: null, heading: Math.atan2(goal.x - from.x, goal.z - from.z) });
}

/** After a journey across the map the new place is alive at once. */
function resettle(flock: PerchingFlock, { player, conditions }: Scene): void {
  const { birds, random } = flock;
  let around = birds.filter((b) => flat(b, player) < LIFE.near).length;
  for (const bird of birds) {
    if (around >= birds.length * LIFE.company) return;
    if (flat(bird, player) < LIFE.near) continue;
    const goal = findLanding(flock, bird, bird.species, conditions, { x: player.x, z: player.z, reach: LIFE.near * 0.8, least: 14 });
    if (!goal) continue;
    settle(bird, goal, random);
    Object.assign(bird, { spread: 0, flapEffort: 0, home: null });
    around += 1;
  }
}

/** Advances every bird: those near the player in every frame, the others in larger steps. */
export function stepPerchingFlock(flock: PerchingFlock, scene: Scene, delta: number): void {
  const { player } = scene;
  if (delta <= 0) return;
  if (flat(flock.seen, player) > LIFE.jump) resettle(flock, scene);
  flock.seen.x = player.x;
  flock.seen.z = player.z;
  const dt = Math.min(delta, 0.5);
  flock.recount -= dt;
  flock.mayPlan = true;
  if (flock.recount <= 0) {
    flock.mayPlan = false;
    flock.recount = 0.8;
    gather(flock, scene);
  }
  const parties = new Set<Party>();
  for (const bird of flock.birds) {
    if (!parties.has(bird.party)) {
      parties.add(bird.party);
      bird.party.fresh -= dt;
    }
    const away = flat(bird, player);
    const step = LIFE.steps.find(([from]) => away > from)?.[1] ?? 0;
    bird.owed += dt;
    if (bird.owed < step) continue;
    // Large steps are cut up, so that far birds do the same as near ones, only less often looked at.
    const pieces = Math.max(1, Math.ceil(bird.owed / (step > 0.2 ? 0.25 : MAX_STEP)));
    const piece = bird.owed / pieces;
    for (let i = 0; i < pieces; i += 1) stepBird(bird, flock, scene, piece, away < 60);
    bird.owed = 0;
  }
}
