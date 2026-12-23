import { cameraFadeOpacity } from "@/features/character/visual/cameraFade";
import { avoid, pushApart, type Obstacle } from "@/features/world/people/avoidance";
import { animate, createPerson, CROWD } from "@/features/world/people/crowd";
import { GESTURE_SECONDS } from "@/features/world/people/look";
import type { Person } from "@/features/world/people/person";
import type { SeatedAct } from "@/features/world/people/seated";
import { BODY_RADIUS } from "@/features/world/people/walkMap";
import { createRandom, randomBetween } from "@/three/utils/random";
import { INTERIORS } from "../plans";
import { FLOOR_Y, interiorWorld, toWorld } from "../room";
import type { InteriorId } from "../types";
import { CREWS, type Stop, type Walking } from "./crew";
import { RoomMap, type Point } from "./roomMap";

/** Somebody who works in an office. World coordinates; plain numbers, changed in place. */
export type Colleague = Person & { seated?: SeatedAct } & {
  group: string | null;
  /** What the group talks about: a board, a screen, the table. */
  topic: Point;
  /** Seated: the hands are at work or talking, not resting. */
  busy: boolean;
  /** Walking: where to, one after the other, and the way to the next one. */
  stops: readonly Stop[];
  next: number;
  way: Point[];
};

export interface Staff {
  people: Colleague[];
  map: RoomMap;
  random: () => number;
  /** Per group that talks: who speaks, for how long still, and whether they look at each other or at the topic. */
  talks: Map<string, { speaker: number; left: number; eyes: "topic" | "each other" }>;
}

/** The player: where, and how fast. */
export interface Visitor extends Point {
  vx: number;
  vz: number;
}

/** What is around the people in a frame. */
export interface Surroundings {
  player: Visitor;
  camera: { x: number; y: number; z: number };
  /** Seat of the computer the player is using: whoever sits there makes room for the view. */
  usedSeat: readonly [number, number] | null;
}

const MAX_STEP = 1 / 30;
const MAX_DELTA = 0.1;
const HIDE_SECONDS = 0.35;
/** Whoever sits this near to the seat of a computer sits at it, metres. */
const AT_SEAT = 0.75;
const EYES = { sitting: 1.15, standing: 1.6 } as const;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const between = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export function createStaff(id: InteriorId, seed: number, light = false): Staff {
  const plan = INTERIORS[id];
  const crew = CREWS[id];
  const random = createRandom(seed);
  const present = <T extends { extra?: boolean }>(list: readonly T[]) => list.filter((m) => !light || !m.extra);
  const people: Colleague[] = [];
  const add = (outfit: Walking["outfit"], x: number, z: number, heading: number): Colleague => {
    const rig = outfit.model.startsWith("Man_") ? "Man" : "Woman";
    const [wx, wz] = toWorld(plan, x, z);
    const base = createPerson(people.length, random);
    const person: Colleague = {
      ...base,
      // One size per rig: hands and feet then meet the desks and the floor.
      look: { ...outfit, rig, scale: 1 },
      x: wx, z: wz, standX: wx, standZ: wz, heading, opacity: 1, activity: "stop", left: 0, cruise: randomBetween(random, 0.95, 1.15),
      seated: undefined, group: null, topic: { x: 0, z: 0 }, busy: false, stops: [], next: 0, way: [],
    };
    people.push(person);
    return person;
  };
  const look = (p: Colleague, x: number, z: number) => ([p.faceX, p.faceZ] = toWorld(plan, x, z));

  for (const s of present(crew.seated)) {
    const p = add(s.outfit, s.x, s.z, s.heading);
    p.busy = random() < 0.6;
    p.seated = { clip: s.work === "computer" ? "Type" : "Discuss", share: p.busy ? 1 : 0 };
    p.left = randomBetween(random, 1, 6);
  }
  for (const s of present(crew.standing)) {
    const p = add(s.outfit, s.x, s.z, Math.atan2(s.faceX - s.x, s.faceZ - s.z));
    look(p, s.faceX, s.faceZ);
    p.group = s.group;
    p.topic = { x: p.faceX, z: p.faceZ };
    p.activity = "talk";
  }
  for (const w of present(crew.walking)) {
    const first = w.stops[0]!;
    const p = add(w.outfit, first.x, first.z, 0);
    look(p, first.faceX, first.faceZ);
    p.stops = w.stops.map((s) => {
      const [x, z] = toWorld(plan, s.x, s.z);
      const [faceX, faceZ] = toWorld(plan, s.faceX, s.faceZ);
      return { x, z, faceX, faceZ };
    });
    p.left = randomBetween(random, 0.5, 4);
  }
  const standing = people.filter((p) => p.group !== null).map((p) => ({ x: p.x, z: p.z, radius: BODY_RADIUS }));
  return { people, map: new RoomMap(interiorWorld(id), standing), random, talks: new Map() };
}

/** Typing comes in bursts, with reading in between. */
function work(staff: Staff, p: Colleague, dt: number): void {
  const seated = p.seated!;
  p.idle += dt;
  p.left -= dt;
  if (p.left <= 0) {
    p.busy = !p.busy;
    p.left = p.busy ? randomBetween(staff.random, 5, 14) : randomBetween(staff.random, 1.5, 5);
  }
  seated.share = clamp(seated.share + (p.busy ? dt : -dt) / 0.45, 0, 1);
}

/** One of a group speaks for a while; meanwhile they look at each other, or all at what they talk about. */
function talk(staff: Staff, dt: number): void {
  const groups = new Map<string, Colleague[]>();
  for (const p of staff.people) if (p.group) groups.set(p.group, [...(groups.get(p.group) ?? []), p]);
  for (const [name, members] of groups) {
    const state = staff.talks.get(name) ?? { speaker: 0, left: 0, eyes: "topic" };
    staff.talks.set(name, state);
    state.left -= dt;
    if (state.left <= 0) {
      state.speaker = (state.speaker + 1) % members.length;
      state.left = randomBetween(staff.random, 4, 9);
      state.eyes = state.eyes === "topic" ? "each other" : "topic";
      for (const p of members) {
        const speaker = members[state.speaker]!;
        const listener = members[(state.speaker + 1) % members.length]!;
        const partner = p === speaker ? listener : speaker;
        const target = state.eyes === "topic" || partner === p ? p.topic : { x: partner.standX, z: partner.standZ };
        p.faceX = target.x;
        p.faceZ = target.z;
      }
    }
    const speaker = members[state.speaker]!;
    // A gesture, a breath, the next one.
    if (!speaker.gesture && speaker.moving < 0.05 && state.left > GESTURE_SECONDS[speaker.look.rig].Talk && staff.random() < dt * 0.9) {
      speaker.gesture = "Talk";
      speaker.gestureTime = 0;
    }
  }
}

const wanted = { vx: 0, vz: 0 };

function head(p: Colleague, to: Point, speed: number): void {
  const distance = between(p, to) || 1;
  wanted.vx = ((to.x - p.x) / distance) * speed;
  wanted.vz = ((to.z - p.z) / distance) * speed;
}

function setOff(staff: Staff, p: Colleague): void {
  p.next = (p.next + 1) % p.stops.length;
  p.way = staff.map.path(p, p.stops[p.next]!) ?? [];
  p.activity = p.way.length > 0 ? "walk" : "stop";
  p.left = p.way.length > 0 ? 0 : 3;
  p.markAge = 0;
  p.markX = p.x;
  p.markZ = p.z;
}

function arrive(staff: Staff, p: Colleague): void {
  const stop = p.stops[p.next]!;
  Object.assign(p, { activity: "stop", way: [], left: randomBetween(staff.random, 4, 11), standX: p.x, standZ: p.z, faceX: stop.faceX, faceZ: stop.faceZ });
}

/** Who was pushed off the way, or waits too long, looks for another one from where they are. */
function checkWay(staff: Staff, p: Colleague, dt: number): void {
  p.markAge += dt;
  if (p.markAge < 1.5) return;
  const isStuck = Math.hypot(p.x - p.markX, p.z - p.markZ) < 0.25;
  p.markAge = 0;
  p.markX = p.x;
  p.markZ = p.z;
  if (isStuck) setOff(staff, p);
  else if (!staff.map.isLineFree(p, p.way[0]!)) p.way = staff.map.path(p, p.stops[p.next]!) ?? p.way;
}

function decide(staff: Staff, p: Colleague, dt: number): void {
  wanted.vx = wanted.vz = 0;
  if (p.activity === "walk") {
    checkWay(staff, p, dt);
    const last = p.way.length === 1;
    if (p.way.length > 0 && between(p, p.way[0]!) < (last ? 0.12 : 0.3)) p.way.shift();
    if (p.way.length === 0) return arrive(staff, p);
    head(p, p.way[0]!, last ? Math.min(p.cruise, 0.25 + between(p, p.way[0]!) * 1.6) : p.cruise);
    return;
  }
  if (p.stops.length > 0 && (p.left -= dt) <= 0) return setOff(staff, p);
  // Stepped aside for the player: back to the old place, once there is room.
  const away = Math.hypot(p.standX - p.x, p.standZ - p.z);
  if (away > 0.12) head(p, { x: p.standX, z: p.standZ }, Math.min(0.7, away * 2));
}

const obstacles: Obstacle[] = [];

function move(staff: Staff, p: Colleague, player: Visitor, dt: number): void {
  obstacles.length = 0;
  obstacles.push({ ...player, radius: CROWD.playerRadius });
  for (const o of staff.people) if (o !== p && !o.seated) obstacles.push({ x: o.x, z: o.z, vx: o.vx, vz: o.vz, radius: BODY_RADIUS });
  avoid(p, wanted, obstacles, staff.map);
  const limit = CROWD.acceleration * dt;
  const change = Math.hypot(wanted.vx - p.vx, wanted.vz - p.vz);
  const share = change > limit ? limit / change : 1;
  p.vx += (wanted.vx - p.vx) * share;
  p.vz += (wanted.vz - p.vz) * share;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
}

function separate(staff: Staff, onFoot: readonly Colleague[], player: Visitor): void {
  onFoot.forEach((a, i) => {
    for (const b of onFoot.slice(i + 1)) {
      const give = a.activity === b.activity ? 0.5 : a.activity === "walk" ? 0.85 : 0.15;
      const before = { x: a.x, z: a.z, vx: 0, vz: 0 };
      pushApart(a, b, CROWD.apart, give);
      pushApart(b, before, CROWD.apart, 1 - give);
    }
    // The player is never stopped: people make way.
    pushApart(a, player, BODY_RADIUS + CROWD.playerRadius, 1);
    const free = staff.map.keepOutOfSolids(a.x, a.z);
    a.x = free.x;
    a.z = free.z;
  });
}

function step(staff: Staff, player: Visitor, dt: number): void {
  talk(staff, dt);
  const onFoot = staff.people.filter((p) => !p.seated);
  const from = onFoot.map(({ x, z }) => ({ x, z }));
  for (const p of onFoot) {
    decide(staff, p, dt);
    move(staff, p, player, dt);
  }
  separate(staff, onFoot, player);
  onFoot.forEach((p, i) => animate(p, from[i]!.x, from[i]!.z, dt));
  for (const p of staff.people) if (p.seated) work(staff, p, dt);
}

/** Nobody is cut open by the camera, and nobody sits between the player and the screen of the computer in use. */
function show(p: Colleague, { camera, usedSeat }: Surroundings, delta: number): void {
  const eyes = FLOOR_Y + (p.seated ? EYES.sitting : EYES.standing);
  const near = cameraFadeOpacity(Math.hypot(camera.x - p.x, camera.y - eyes, camera.z - p.z));
  const inTheWay = usedSeat !== null && Math.hypot(usedSeat[0] - p.x, usedSeat[1] - p.z) < AT_SEAT;
  // `reserved` keeps how far somebody has withdrawn: 0 = here, 1 = gone.
  p.reserved = clamp(p.reserved + (inTheWay ? delta : -delta) / HIDE_SECONDS, 0, 1);
  p.opacity = Math.min(near, 1 - p.reserved);
}

/** Moves everybody on by `delta` seconds, in steps short enough to stay stable after a slow frame. */
export function stepStaff(staff: Staff, around: Surroundings, delta: number): void {
  const total = Math.min(delta, MAX_DELTA);
  const steps = Math.ceil(total / MAX_STEP);
  for (let i = 0; i < steps; i += 1) step(staff, around.player, total / steps);
  for (const p of staff.people) show(p, around, total);
}
