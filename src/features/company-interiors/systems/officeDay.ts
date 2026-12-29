import { GESTURE_SECONDS } from "@/features/world/people/look";
import { animate } from "@/features/world/people/crowd";
import { RoomMap, type Point } from "@/features/interiors/people/roomMap";
import { follow, keepPlace, move, separate, setOff, stand, type Visitor, type Walker } from "@/features/interiors/people/walking";
import { randomBetween } from "@/three/utils/random";
import type { FloorSpec, ObjectSpec, StaffSpec } from "../types";
import { floorRect, inRect, openingsOf, stairHole } from "./interiorPlan";
import type { InteriorSession } from "./interiorState";
import { officeOf } from "./wanderers";

/**
 * The day of an office floor, on a clock of its own: it runs only while somebody can see the floor, has no hours and waits for
 * nobody. People work at their place, go for a coffee or to a colleague, and now and then meet around whoever leads.
 */
export const OFFICE_DAY = {
  /** Seconds at the own place between two errands, at an errand, and before a colleague tries again. */
  work: { from: 22, to: 60 },
  errand: { from: 8, to: 16 },
  again: 12,
  /** Seconds from one meeting to the next, and how long one lasts. The first one comes sooner. */
  meeting: { first: 35, every: 210, lasts: 45 },
  /** Metres around the one who leads. */
  circle: 1.35,
  /** Seconds to get up or to sit down. */
  rise: 0.9,
} as const;

/** One theme for each working day; the weekend repeats Friday's. */
export const MEETINGS = ["plan", "talk", "review", "users", "demo"] as const;
export type MeetingTheme = (typeof MEETINGS)[number];
export const themeOf = (day: Date): MeetingTheme => MEETINGS[Math.min(4, (day.getDay() + 6) % 7)]!;

type Phase = "place" | "rise" | "go" | "there" | "back" | "sit";
export interface Employee extends Walker {
  y: number;
  spec: StaffSpec;
  /** Only of those who walk about. */
  life: { phase: Phase; at: number; seat: Point; beside: Point; goal: (Point & { look: Point; object: ObjectSpec | null }) | null } | null;
}

export interface OfficeFloor {
  spec: FloorSpec;
  map: RoomMap;
  host: Employee | null;
  free: Employee[];
  errands: ObjectSpec[];
  clock: number;
  meeting: boolean;
}

const FORWARD = (heading: number) => ({ x: Math.sin(heading), z: Math.cos(heading) });
const ease = (t: number) => t * t * (3 - 2 * t);

/** Null for a floor on which nobody walks about. */
export function* openOffice(session: InteriorSession, spec: FloorSpec, people: readonly Employee[]): Generator<undefined, OfficeFloor | null, void> {
  const { layout, origin, world } = session.plan;
  const { host, free, errands } = officeOf(layout, spec.id);
  if (free.length === 0) return null;
  const holes = [...openingsOf(layout, layout.floors.indexOf(spec)), ...[stairHole(layout)].filter((r) => r !== null)];
  const plan = floorRect(spec);
  const closed = (x: number, z: number) => !inRect(plan, x - origin[0], z - origin[1]) || holes.some((r) => inRect(r, x - origin[0], z - origin[1], 0.25));
  const map = yield* RoomMap.steps(world, [], { y: spec.y, step: 0.05 }, closed);
  const find = (s: StaffSpec) => people.find((p) => p.spec === s)!;
  const wanderers = free.map(find);
  for (const p of wanderers) {
    const forward = FORWARD(p.heading);
    // Out of the chair sideways or backwards, never through the desk.
    const beside = p.seated || !map.isPassable(p.x, p.z) ? map.placeNear(p, (at) => !p.seated || (at.x - p.x) * forward.x + (at.z - p.z) * forward.z < 0.15) : { x: p.x, z: p.z };
    const goals = [...errands.map(({ at }) => ({ x: at[0] + origin[0], z: at[1] + origin[1] })), ...(host ? [find(host)] : [])];
    // Who has nowhere to go stays where the building was planned with them.
    if (!beside || !goals.some((goal) => map.joins(beside, goal))) continue;
    // Not in the chair they would sit on.
    if (!p.seated) Object.assign(p, { x: beside.x, z: beside.z, standX: beside.x, standZ: beside.z });
    p.life = { phase: "place", at: 0, seat: { x: p.x, z: p.z }, beside, goal: null };
  }
  return { spec, map, host: host && find(host), free: wanderers.filter((p) => p.life), errands: [...errands], clock: OFFICE_DAY.meeting.every - OFFICE_DAY.meeting.first, meeting: false };
}

/** A free place of the circle around whoever leads, in front first. */
function placeInCircle(floor: OfficeFloor, host: Employee, taken: readonly Point[]): Point | null {
  for (let i = 0; i < 10; i += 1) {
    const angle = host.heading + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.6;
    const { x, z } = FORWARD(angle);
    const place = { x: host.x + x * OFFICE_DAY.circle, z: host.z + z * OFFICE_DAY.circle };
    if (floor.map.isPassable(place.x, place.z) && taken.every((t) => Math.hypot(t.x - place.x, t.z - place.z) > 0.7)) return place;
  }
  return null;
}

/** Sends somebody off, up from the chair first. False when no way leads there. */
function send(floor: OfficeFloor, p: Employee, goal: NonNullable<NonNullable<Employee["life"]>["goal"]>): boolean {
  const life = p.life!;
  if (!floor.map.joins(life.phase === "place" ? life.beside : p, goal)) return false;
  life.goal = goal;
  if (life.phase === "place" && p.seated) Object.assign(life, { phase: "rise", at: 0 });
  else start(floor, p, "go");
  return true;
}

function start(floor: OfficeFloor, p: Employee, phase: "go" | "back"): void {
  const life = p.life!;
  life.phase = phase;
  const found = setOff(floor.map, p, phase === "go" ? life.goal! : life.beside);
  p.activity = found ? "walk" : "stop";
  // Somebody stands in the way of every way: wait here and try again.
  p.markAge = found ? 0 : -OFFICE_DAY.again;
}

function errand(session: InteriorSession, floor: OfficeFloor, p: Employee, random: () => number): void {
  const [ox, oz] = session.plan.origin;
  const open = floor.errands.filter((o) => floor.free.every((f) => f.life!.goal?.object !== o));
  const object = open[Math.floor(random() * open.length)];
  if (!object) return;
  const sent = send(floor, p, { x: object.at[0] + ox, z: object.at[1] + oz, look: { x: object.look[0] + ox, z: object.look[1] + oz }, object });
  // Behind a door or a rope: nobody asks for it again.
  if (!sent) floor.errands.splice(floor.errands.indexOf(object), 1);
}

function arrive(p: Employee, look: Point, seconds: number): void {
  Object.assign(p, { activity: "stop", way: [], standX: p.x, standZ: p.z, faceX: look.x, faceZ: look.z, left: seconds });
}

function chair(p: Employee, share: number): void {
  const { seat, beside } = p.life!;
  const t = ease(share);
  p.x = seat.x + (beside.x - seat.x) * t;
  p.z = seat.z + (beside.z - seat.z) * t;
  p.vx = p.vz = p.moving = p.pace = p.gestureWeight = 0;
  p.gesture = null;
  p.seated = share >= 1 ? undefined : share <= 0 ? true : { clip: "Idle", share: t };
}

/** One step of somebody's day. True when this person is on their feet and takes part in the crowd. */
function live(session: InteriorSession, floor: OfficeFloor, p: Employee, random: () => number, dt: number): boolean {
  const life = p.life!;
  const post = (p.spec.rot * Math.PI) / 180;
  const sits = p.spec.pose === "sit";
  stand();
  switch (life.phase) {
    case "place":
      if ((p.left -= dt) <= 0 && !floor.meeting) {
        p.left = OFFICE_DAY.again;
        errand(session, floor, p, random);
      }
      if (life.phase === "place" && !sits) keepPlace(p);
      break;
    case "rise":
      life.at = Math.min(1, life.at + dt / OFFICE_DAY.rise);
      chair(p, life.at);
      if (life.at === 1) start(floor, p, "go");
      break;
    case "sit": {
      life.at = Math.max(0, life.at - dt / OFFICE_DAY.rise);
      chair(p, life.at);
      const turn = Math.atan2(Math.sin(post - p.heading), Math.cos(post - p.heading));
      p.heading = life.at === 0 ? post : p.heading + turn * (1 - Math.exp(-dt * 6));
      if (life.at === 0) Object.assign(life, { phase: "place", goal: null });
      break;
    }
    case "there":
      if ((p.left -= dt) <= 0) start(floor, p, "back");
      else keepPlace(p);
      break;
    case "go":
    case "back": {
      const goal = life.phase === "go" ? life.goal! : life.beside;
      if (p.activity !== "walk") {
        if ((p.markAge += dt) >= 0) start(floor, p, life.phase);
        break;
      }
      const now = follow(floor.map, p, goal, dt);
      if (now === "stuck") start(floor, p, life.phase);
      if (now !== "arrived") break;
      if (life.phase === "go") {
        arrive(p, life.goal!.look, life.goal!.object ? randomBetween(random, OFFICE_DAY.errand.from, OFFICE_DAY.errand.to) : Infinity);
        life.phase = "there";
        if (life.goal!.object?.kind === "staff") Object.assign(p, { gesture: "Talk", gestureTime: 0 });
        break;
      }
      const ahead = FORWARD(post);
      arrive(p, { x: p.x + ahead.x, z: p.z + ahead.z }, randomBetween(random, OFFICE_DAY.work.from, OFFICE_DAY.work.to));
      if (sits) {
        // From where they stopped, not from the middle of the cell: nobody jumps.
        life.beside = { x: p.x, z: p.z };
        Object.assign(life, { phase: "sit", at: 1 });
      } else Object.assign(life, { phase: "place", goal: null });
    }
  }
  return !p.seated;
}

/** Calls the floor together and lets it go again. */
function meet(floor: OfficeFloor, dt: number): void {
  const { host, free } = floor;
  floor.clock += dt;
  if (!host || free.length === 0) return;
  if (!floor.meeting && floor.clock >= OFFICE_DAY.meeting.every) {
    floor.clock = 0;
    const taken: Point[] = [];
    for (const p of free) {
      // Nobody is called while getting up or sitting down.
      const place = p.life!.phase === "rise" || p.life!.phase === "sit" ? null : placeInCircle(floor, host, taken);
      if (place && send(floor, p, { ...place, look: { x: host.x, z: host.z }, object: null })) taken.push(place);
    }
    floor.meeting = taken.length > 0;
  } else if (floor.meeting && floor.clock >= OFFICE_DAY.meeting.lasts) {
    floor.meeting = false;
    for (const p of free) {
      const life = p.life!;
      if (!life.goal || life.goal.object) continue;
      if (life.phase === "there") p.left = 0;
      else if (life.phase === "go") start(floor, p, "back");
    }
  }
}

const MAX_STEP = 1 / 30;

/** Moves the people of one floor on. Those who do not walk about are left to stepStaff. */
export function stepOffice(session: InteriorSession, floor: OfficeFloor, visitor: Visitor | null, random: () => number, delta: number): void {
  if (delta <= 0) return;
  const steps = Math.ceil(delta / MAX_STEP);
  const dt = delta / steps;
  for (let i = 0; i < steps; i += 1) {
    meet(floor, dt);
    const onFoot: Employee[] = [];
    const from: Point[] = [];
    for (const p of floor.free) {
      const before = { x: p.x, z: p.z };
      if (!live(session, floor, p, random, dt)) {
        p.idle += dt;
        continue;
      }
      if (p.life!.phase !== "sit") move(floor.map, p, floor.free, visitor, dt);
      onFoot.push(p);
      from.push(before);
    }
    separate(floor.map, onFoot, visitor);
    onFoot.forEach((p, k) => {
      animate(p, from[k]!.x, from[k]!.z, dt);
      p.opacity = 1;
    });
    // One of the circle nods along now and then.
    if (floor.meeting) for (const p of floor.free) if (p.life!.phase === "there" && !p.gesture && random() < dt * 0.05) Object.assign(p, { gesture: "Talk", gestureTime: 0 });
  }
}

/** Whether whoever leads is speaking to somebody right now. */
export const isSpeaking = (floor: OfficeFloor | null, p: Employee): boolean => floor !== null && floor.meeting && floor.host === p && floor.free.some((f) => f.life!.phase === "there" && !f.life!.goal!.object);
export const talkSeconds = (p: Employee): number => GESTURE_SECONDS[p.look.rig].Talk;
