import { createRandom, randomBetween } from "@/three/utils/random";
import { avoid, type Obstacle } from "./avoidance";
import { CarField, type CarBody } from "./cars";
import { CONTACT, resolveContacts, type Recoil } from "./contact";
import { goAroundCars, mindCars } from "./danger";
import { groundOf, type Ground } from "./ground";
import { NearGrid } from "./nearGrid";
import { calmDown, createAlert, isDown, stepAlert } from "./reactions";
import type { Season } from "../climate/season";
import { createLook, GESTURE_SECONDS, RUN_STRIDE, runShare, STRIDE } from "./look";
import type { Gesture, Person } from "./person";
import type { Place } from "./place";
import type { RoadRules } from "./roadRules";
import { getPlaces, routeTo } from "./places";
import { BODY_RADIUS, getWalkMap, type WalkMap } from "./walkMap";

/** Who the city is peopled for: position, velocity and the direction of view (unit vector on the ground). */
export interface Viewer {
  x: number;
  z: number;
  vx: number;
  vz: number;
  lookX: number;
  lookZ: number;
  /** Sits in a car: people meet the car, not the body in it. */
  riding?: boolean;
}

/** Metres, seconds, m/s. */
export const CROWD = {
  /** Nobody is ever nearer to somebody else than this, middle to middle. */
  apart: CONTACT.apart,
  playerRadius: CONTACT.playerRadius,
  acceleration: 3.5,
  /** Whoever runs for it, or is on the way out of a car's path, starts faster. */
  hurry: 11,
  turnRate: 4.5,
  /** People appear this near and are sent home beyond `forget`: the streets around the player are never empty. */
  appear: { from: 16, to: 74, unseenBeyond: 52 },
  forget: 108,
  /** A player who moves farther than this in one go has travelled: the new place is peopled at once. */
  travel: 15,
  groupShare: 0.34,
  talk: { distance: 2.6, chance: 0.4, room: 1, apart: 1.05, from: 7, to: 16, pause: 45 },
  stop: { from: 5, to: 15 },
  inside: { from: 4, to: 18 },
  fade: 0.8,
} as const;

const STEP = 0.05;
const MAX_DELTA = 0.15;

export interface Crowd {
  people: Person[];
  random: () => number;
  map: WalkMap;
  /** Spots somebody is at or on the way to. */
  taken: Set<Place>;
  /** Where the player was a step ago. */
  seenFrom: { x: number; z: number };
  /** Everybody who is out, by place; and the cars. Filled anew every step. */
  near: NearGrid<Person>;
  cars: CarField;
  ground: Ground;
  /** What bumping into people did to the player since it was last taken. */
  recoil: Recoil;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const distanceBetween = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const isOutside = (p: Person) => p.activity !== "away";
const usesDoor = (p: Person) => p.activity === "enter" || p.activity === "leave";
const isStanding = (p: Person) => p.activity === "stop" || p.activity === "talk";
const isAlone = (p: Person) => p.leader === null && p.followers.length === 0;

export function createPerson(id: number, random: () => number, season: Season = "spring"): Person {
  const look = createLook(random, season);
  return {
    id, look, x: 0, z: 0, vx: 0, vz: 0, heading: 0,
    cruise: look.rig === "Man" ? randomBetween(random, 1.15, 1.6) : randomBetween(random, 1.05, 1.45),
    pace: 0, gait: random(), moving: 0, idle: random() * 10,
    gesture: null, gestureTime: 0, gestureWeight: 0, opacity: 0,
    activity: "away", left: 0, goal: null, exit: null, leader: null, followers: [], side: 0, partner: null,
    standX: 0, standZ: 0, faceX: 0, faceZ: 0, reserved: random() * CROWD.talk.pause,
    aimX: 0, aimZ: 0, aimArrives: false, aimAge: Infinity, lane: randomBetween(random, 0.1, 1.1),
    markX: 0, markZ: 0, markAge: 0, stuck: 0, alert: createAlert(id),
  };
}

/** Puts people in twos and threes: friends walk at one speed. */
function formGroups(people: Person[], random: () => number): void {
  let index = 0;
  while (index < people.length) {
    const leader = people[index]!;
    const size = random() < CROWD.groupShare ? (random() < 0.75 ? 2 : 3) : 1;
    for (let k = 1; k < size && index + k < people.length; k += 1) {
      const follower = people[index + k]!;
      follower.leader = leader;
      follower.side = k === 1 ? 1 : -1;
      follower.cruise = leader.cruise;
      follower.left = Infinity;
      leader.followers.push(follower);
    }
    index += size;
  }
}

export function createCrowd(count: number, seed: number, viewer: Viewer, season: Season = "spring"): Crowd {
  const random = createRandom(seed);
  const people = Array.from({ length: count }, (_, id) => createPerson(id, random, season));
  formGroups(people, random);
  const map = getWalkMap();
  const crowd: Crowd = {
    people, random, map, taken: new Set(), seenFrom: { x: viewer.x, z: viewer.z },
    near: new NearGrid(), cars: new CarField(), ground: groundOf(map), recoil: { vx: 0, vz: 0, x: 0, z: 0 },
  };
  // The streets are already busy when the player arrives: nobody has to appear first.
  for (const person of people) if (!person.leader) settle(crowd, person, viewer);
  return crowd;
}

/** Puts a group into the streets as if it had been there all along. */
function settle(crowd: Crowd, leader: Person, viewer: Viewer): void {
  const isPlaced = placeInStreet(crowd, leader, viewer, false);
  for (const member of [leader, ...leader.followers]) member.opacity = isPlaced ? 1 : 0;
}

/** After fast travel the view is new anyway, so whoever was left behind is simply here. */
function welcome(crowd: Crowd, viewer: Viewer): void {
  for (const leader of crowd.people) {
    if (leader.leader || (leader.activity !== "away" && distanceBetween(leader, viewer) < CROWD.appear.to)) continue;
    if (leader.partner) endTalk(leader);
    for (const member of [leader, ...leader.followers]) goAway(crowd, member);
    leader.left = 0;
    settle(crowd, leader, viewer);
  }
}

// ------------------------------------------------------------------ goals

function releaseGoal(crowd: Crowd, p: Person): void {
  if (p.goal) crowd.taken.delete(p.goal);
  p.goal = null;
}

/** Somewhere sensible to go next: not where the person already is, seldom right across the city. */
function chooseGoal(crowd: Crowd, p: Person, viewer: Viewer): void {
  const previous = p.goal;
  releaseGoal(crowd, p);
  const weigh = (place: Place): number => {
    if (place === previous || (place.kind === "spot" && crowd.taken.has(place))) return 0;
    const distance = distanceBetween(place, p);
    if (distance < 14) return 0;
    const kind = place.kind === "door" ? 2.2 : place.kind === "gate" ? 0.5 : 1;
    const near = distance < 60 ? 1 : distance < 110 ? 0.6 : 0.2;
    return kind * near * (distanceBetween(place, viewer) < 80 ? 1.6 : 0.7);
  };
  const places = getPlaces();
  const weights = places.map(weigh);
  let at = crowd.random() * weights.reduce((a, b) => a + b, 0);
  const goal = places.find((_, i) => (at -= weights[i]!) < 0) ?? places[0]!;
  p.goal = goal;
  if (goal.kind === "spot") crowd.taken.add(goal);
  p.aimAge = Infinity;
  p.stuck = 0;
}

function setOff(crowd: Crowd, p: Person, viewer: Viewer): void {
  chooseGoal(crowd, p, viewer);
  for (const member of [p, ...p.followers]) {
    member.activity = "walk";
    member.markAge = 0;
    member.markX = member.x;
    member.markZ = member.z;
    member.aimAge = Infinity;
  }
}

function stand(p: Person, faceX: number, faceZ: number): void {
  p.standX = p.x;
  p.standZ = p.z;
  p.faceX = faceX;
  p.faceZ = faceZ;
}

function arrive(crowd: Crowd, p: Person, goal: Place): void {
  if (goal.kind === "door") {
    p.activity = "enter";
  } else if (goal.kind === "gate") {
    p.activity = "fade";
  } else {
    p.activity = "stop";
    p.left = randomBetween(crowd.random, CROWD.stop.from, CROWD.stop.to);
    stand(p, goal.faceX, goal.faceZ);
    for (const friend of p.followers) {
      if (friend.activity !== "walk") continue;
      friend.activity = "stop";
      friend.left = Infinity;
      stand(friend, goal.faceX, goal.faceZ);
    }
  }
}

// ------------------------------------------------------------------ coming and going

function goAway(crowd: Crowd, p: Person): void {
  const inside = p.activity === "enter" ? p.goal : null;
  p.activity = "away";
  p.opacity = 0;
  p.vx = 0;
  p.vz = 0;
  p.pace = 0;
  p.moving = 0;
  p.gesture = null;
  p.gestureWeight = 0;
  calmDown(p.alert);
  if (p.leader) {
    p.left = Infinity;
    return;
  }
  p.exit = inside;
  p.left = inside ? randomBetween(crowd.random, CROWD.inside.from, CROWD.inside.to) : randomBetween(crowd.random, 0, 2);
  releaseGoal(crowd, p);
}

/** Empties the streets at once, when the player leaves the old city or comes back to it. */
export function clearStreets(crowd: Crowd): void {
  for (const p of crowd.people) if (p.partner) endTalk(p);
  for (const p of crowd.people) goAway(crowd, p);
}

/** Sends a whole group out of sight; it soon turns up somewhere else. */
function dismiss(p: Person): void {
  const leader = p.leader ?? p;
  for (const member of [leader, ...leader.followers]) {
    if (member.activity === "away") continue;
    if (member.partner) endTalk(member);
    member.activity = "fade";
  }
}

const isFreeAt = (crowd: Crowd, x: number, z: number, room: number) =>
  crowd.people.every((o) => !isOutside(o) || Math.hypot(o.x - x, o.z - z) > room);

function isUnseen(viewer: Viewer, x: number, z: number): boolean {
  const dx = x - viewer.x;
  const dz = z - viewer.z;
  const distance = Math.hypot(dx, dz);
  return distance > CROWD.appear.unseenBeyond || dx * viewer.lookX + dz * viewer.lookZ < distance * 0.2;
}

/** Puts a group on a pavement near the player, on the way to somewhere. */
function placeInStreet(crowd: Crowd, leader: Person, viewer: Viewer, unseen: boolean): boolean {
  const { map, random } = crowd;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const { x, z } = map.positionOf(map.cells[Math.floor(random() * map.cells.length)]!);
    const distance = Math.hypot(x - viewer.x, z - viewer.z);
    if (distance < (unseen ? CROWD.appear.from : 5) || distance > CROWD.appear.to) continue;
    if (map.roomAt(x, z) < 1 || (unseen && !isUnseen(viewer, x, z)) || !isFreeAt(crowd, x, z, 2.5)) continue;
    const members = [leader, ...leader.followers];
    const points = members.map((member) => ({ x: x + member.side * 0.8, z }));
    if (!points.every((point) => map.isWalkable(point.x, point.z))) continue;
    members.forEach((member, i) => {
      Object.assign(member, points[i]);
      member.exit = null;
    });
    setOff(crowd, leader, viewer);
    if (!map.isReachable(routeTo(leader.goal!), x, z)) {
      releaseGoal(crowd, leader);
      for (const member of members) member.activity = "away";
      continue;
    }
    const way = map.ahead(routeTo(leader.goal!), x, z, 4);
    for (const member of members) if (way) member.heading = Math.atan2(way.x - x, way.z - z);
    return true;
  }
  return false;
}

/** Back to the streets: out of a door near the player, or along a pavement that is not in view. */
function comeBack(crowd: Crowd, p: Person, viewer: Viewer): void {
  if (p.followers.some((f) => f.activity !== "away")) {
    p.left = 1;
    return;
  }
  const isNear = (place: Place) => distanceBetween(place, viewer) < CROWD.appear.to;
  let door = p.exit && isNear(p.exit) ? p.exit : null;
  if (!door && crowd.random() < 0.4) {
    const doors = getPlaces().filter((place) => place.kind === "door" && isNear(place));
    door = doors[Math.floor(crowd.random() * doors.length)] ?? null;
  }
  if (door && isFreeAt(crowd, door.x, door.z, 1.6) && isFreeAt(crowd, door.faceX, door.faceZ, 1.6)) {
    [p, ...p.followers].forEach((member, i) => {
      member.exit = door;
      if (i > 0) member.left = i * 1.4;
    });
    stepOut(p, door);
  } else if (!placeInStreet(crowd, p, viewer, true)) {
    p.left = 2;
  }
}

function stepOut(p: Person, door: Place): void {
  p.activity = "leave";
  p.x = door.faceX;
  p.z = door.faceZ;
  p.heading = Math.atan2(door.x - door.faceX, door.z - door.faceZ);
}

// ------------------------------------------------------------------ talking

function startGesture(p: Person, gesture: Gesture): boolean {
  if (p.gesture || p.moving > 0.05) return false;
  p.gesture = gesture;
  p.gestureTime = 0;
  return true;
}

function tryTalk(crowd: Crowd, p: Person, viewer: Viewer): void {
  const { talk } = CROWD;
  if (p.activity !== "walk" || p.reserved > 0 || !isAlone(p) || p.aimArrives) return;
  for (const other of crowd.people) {
    if (other.id <= p.id || other.activity !== "walk" || other.reserved > 0 || !isAlone(other) || other.aimArrives) continue;
    if (distanceBetween(p, other) > talk.distance) continue;
    // Two people who come towards each other; nobody runs after a stranger.
    if (Math.cos(p.heading - other.heading) > 0.2) continue;
    const x = (p.x + other.x) / 2;
    const z = (p.z + other.z) / 2;
    const isFree = !crowd.map.isCrossing(x, z) && crowd.map.roomAt(x, z) >= talk.room && Math.hypot(x - viewer.x, z - viewer.z) > 2;
    const alone = crowd.people.every((o) => o === p || o === other || !isOutside(o) || Math.hypot(o.x - x, o.z - z) > 2.2);
    if (!isFree || !alone || crowd.random() > talk.chance) {
      p.reserved = other.reserved = 6;
      continue;
    }
    const distance = distanceBetween(p, other) || 1;
    const left = randomBetween(crowd.random, talk.from, talk.to);
    for (const [one, two] of [[p, other], [other, p]] as const) {
      one.activity = "talk";
      one.partner = two;
      one.left = left;
      one.standX = x + ((one.x - x) / distance) * talk.apart;
      one.standZ = z + ((one.z - z) / distance) * talk.apart;
    }
    return;
  }
}

function endTalk(p: Person): void {
  for (const one of [p, p.partner]) {
    if (!one) continue;
    one.partner = null;
    one.reserved = CROWD.talk.pause;
    one.activity = "walk";
    one.aimAge = Infinity;
    one.markAge = 0;
    one.markX = one.x;
    one.markZ = one.z;
  }
}

/** Waves hello, then the two take turns. */
function converse(crowd: Crowd, p: Person, dt: number): void {
  const partner = p.partner!;
  p.faceX = partner.x;
  p.faceZ = partner.z;
  if (p.id > partner.id || p.gesture || partner.gesture || p.pace > 0.15 || partner.pace > 0.15) return;
  if (p.reserved <= 0) {
    // The first gesture of this talk; `reserved` is set again when it ends.
    if (startGesture(crowd.random() < 0.5 ? p : partner, "Wave")) p.reserved = 0.01;
  } else if (crowd.random() < dt * 0.9) {
    startGesture(crowd.random() < 0.5 ? p : partner, "Talk");
  }
}

// ------------------------------------------------------------------ walking

const wanted = { vx: 0, vz: 0 };

function head(p: Person, x: number, z: number, speed: number): void {
  const dx = x - p.x;
  const dz = z - p.z;
  const distance = Math.hypot(dx, dz) || 1;
  wanted.vx = (dx / distance) * speed;
  wanted.vz = (dz / distance) * speed;
}

/** Follows the way to the goal; true on arrival. */
function followRoute(crowd: Crowd, p: Person, goal: Place, speed: number, dt: number): boolean {
  const { map } = crowd;
  p.aimAge += dt;
  if (p.aimAge > 0.35 || Math.hypot(p.aimX - p.x, p.aimZ - p.z) < 0.9) {
    const aim = map.ahead(routeTo(goal), p.x, p.z, 6);
    p.aimAge = 0;
    if (!aim) {
      // Ran far off the pavement: back to it first.
      const back = map.nearestWalkable(p.x, p.z, 12);
      if (back) {
        p.aimX = back.x;
        p.aimZ = back.z;
        p.aimArrives = false;
        head(p, back.x, back.z, speed);
        return false;
      }
      p.stuck = 3;
      return false;
    }
    p.aimArrives = aim.arrived;
    p.aimX = aim.arrived ? goal.x : aim.x;
    p.aimZ = aim.arrived ? goal.z : aim.z;
    const dx = aim.x - p.x;
    const dz = aim.z - p.z;
    const distance = Math.hypot(dx, dz);
    if (!aim.arrived && distance > 1.5) {
      // Keeps right, as far as the pavement allows: the two directions form lanes of their own.
      for (const share of [1, 0.5]) {
        const x = aim.x - (dz / distance) * p.lane * share;
        const z = aim.z + (dx / distance) * p.lane * share;
        if (!map.isLineWalkable(p.x, p.z, x, z)) continue;
        p.aimX = x;
        p.aimZ = z;
        break;
      }
    }
  }
  const rest = Math.hypot(goal.x - p.x, goal.z - p.z);
  head(p, p.aimX, p.aimZ, p.aimArrives ? Math.min(speed, 0.45 + rest * 0.8) : speed);
  return p.aimArrives && rest < (p.stuck > 0 ? 1.6 : 0.5);
}

/** Beside the leader where there is room, behind where there is not. */
function followLeader(crowd: Crowd, p: Person, leader: Person, dt: number): void {
  const fx = Math.sin(leader.heading);
  const fz = Math.cos(leader.heading);
  let x = leader.x - fz * p.side * 0.85;
  let z = leader.z + fx * p.side * 0.85;
  if (!crowd.map.isWalkable(x, z)) {
    const row = leader.followers.indexOf(p) + 1;
    x = leader.x - fx * 0.95 * row;
    z = leader.z - fz * 0.95 * row;
  }
  const distance = Math.hypot(x - p.x, z - p.z);
  if (distance > 2.5 && leader.goal && !crowd.map.isLineWalkable(p.x, p.z, x, z)) {
    followRoute(crowd, p, leader.goal, p.cruise * 1.35, dt);
    return;
  }
  const speed = Math.hypot(leader.vx, leader.vz);
  wanted.vx = leader.vx + (x - p.x) * 1.3;
  wanted.vz = leader.vz + (z - p.z) * 1.3;
  const total = Math.hypot(wanted.vx, wanted.vz);
  const limit = Math.min(p.cruise * 1.4, speed + 0.25 + distance * 0.6);
  if (total > limit) {
    wanted.vx *= limit / total;
    wanted.vz *= limit / total;
  }
}

function decideWalk(crowd: Crowd, p: Person, dt: number): void {
  const leader = p.leader;
  if (leader && (leader.activity === "walk" || leader.activity === "leave")) {
    followLeader(crowd, p, leader, dt);
    return;
  }
  if (leader && leader.activity === "stop") {
    // Came a little later: stand with the others.
    if (distanceBetween(p, leader) > 1.5) followLeader(crowd, p, leader, dt);
    else {
      p.activity = "stop";
      stand(p, leader.faceX, leader.faceZ);
    }
    return;
  }
  if (leader?.activity === "fade") {
    p.activity = "fade";
    return;
  }
  // A leader who has gone through a door is followed through it.
  const goal = leader ? (leader.activity === "enter" ? leader.goal : leader.exit) : p.goal;
  if (!goal) {
    p.activity = "fade";
    return;
  }
  const farthest = p.followers.reduce((max, f) => (f.activity === "walk" ? Math.max(max, distanceBetween(p, f)) : max), 0);
  const speed = p.cruise * (farthest > 6 ? 0.2 : farthest > 2.8 ? 0.65 : 1);
  if (followRoute(crowd, p, goal, speed, dt)) {
    if (leader) p.goal = goal;
    arrive(crowd, p, goal);
  }
}

/** What each person wants to do now; the answer is left in `wanted`. */
function decide(crowd: Crowd, p: Person, viewer: Viewer, dt: number): void {
  wanted.vx = 0;
  wanted.vz = 0;
  switch (p.activity) {
    case "walk":
      decideWalk(crowd, p, dt);
      break;
    case "talk":
      if (!p.partner || p.left <= 0) {
        if (!p.gesture && !p.partner?.gesture) endTalk(p);
        break;
      }
      converse(crowd, p, dt);
      break;
    case "stop":
      if (p.leader) {
        if (p.leader.activity === "walk") p.activity = "walk";
        else if (p.leader.activity === "away") p.activity = "fade";
      } else if (p.left <= 0 && !p.gesture && p.followers.every((f) => !f.gesture)) {
        setOff(crowd, p, viewer);
      }
      // Friends point something out to each other.
      if (!isAlone(p) && crowd.random() < dt * 0.12) startGesture(p, "Talk");
      break;
    case "enter":
      head(p, p.goal!.faceX, p.goal!.faceZ, 0.9);
      if (p.opacity <= 0) goAway(crowd, p);
      break;
    case "leave":
      head(p, p.exit!.x, p.exit!.z, 0.9);
      if (Math.hypot(p.exit!.x - p.x, p.exit!.z - p.z) < 0.25) {
        if (p.leader) p.activity = "walk";
        else setOffFromDoor(crowd, p, viewer);
      }
      break;
    case "fade":
      wanted.vx = Math.sin(p.heading) * 0.8;
      wanted.vz = Math.cos(p.heading) * 0.8;
      if (p.opacity <= 0) goAway(crowd, p);
      break;
    case "away":
      p.left -= dt;
      if (p.left > 0) break;
      if (p.leader) {
        if (p.exit && isFreeAt(crowd, p.exit.faceX, p.exit.faceZ, 0.9)) stepOut(p, p.exit);
      } else comeBack(crowd, p, viewer);
      break;
  }
  if (isStanding(p) && Math.hypot(p.standX - p.x, p.standZ - p.z) > 0.12) {
    head(p, p.standX, p.standZ, Math.min(0.8, Math.hypot(p.standX - p.x, p.standZ - p.z) * 2));
  }
}

/** The leader goes on while the others are still coming out of the door. */
function setOffFromDoor(crowd: Crowd, p: Person, viewer: Viewer): void {
  const coming = p.followers.map((f) => f.activity);
  setOff(crowd, p, viewer);
  p.followers.forEach((f, i) => (f.activity = coming[i]!));
}

/** Notices people who get nowhere: first they choose another way, in the end they are taken out of the street. */
function checkProgress(crowd: Crowd, p: Person, viewer: Viewer, dt: number): void {
  if (p.activity !== "walk") return;
  if (p.alert.flight || p.alert.calm > 0 || isDown(p.alert)) p.markAge = 0;
  p.markAge += dt;
  if (p.markAge < 4) return;
  const moved = Math.hypot(p.x - p.markX, p.z - p.markZ);
  p.markAge = 0;
  p.markX = p.x;
  p.markZ = p.z;
  if (moved > 0.8) {
    p.stuck = 0;
    return;
  }
  p.stuck += 1;
  if (p.stuck >= 4) dismiss(p);
  else if (p.stuck === 2 && !p.leader) {
    chooseGoal(crowd, p, viewer);
    p.stuck = 2;
  }
}

// ------------------------------------------------------------------ moving

/** Takes the body on by one step: towards what is wanted, plus whatever pushed it, and never through a wall. */
export function move(p: Person, wish: { vx: number; vz: number }, ground: Ground, dt: number, mayCross = false): void {
  const a = p.alert;
  const limit = (a.flight || isDown(a) ? CROWD.hurry : CROWD.acceleration) * dt;
  const dvx = wish.vx - p.vx;
  const dvz = wish.vz - p.vz;
  const change = Math.hypot(dvx, dvz);
  const share = change > limit ? limit / change : 1;
  p.vx += dvx * share;
  p.vz += dvz * share;
  // The feet wait until the hands have finished.
  if (p.gestureWeight > 0.05 && isStanding(p) && !a.flight) p.vx = p.vz = 0;
  const x = p.x + (p.vx + a.pushX) * dt;
  const z = p.z + (p.vz + a.pushZ) * dt;
  if (usesDoor(p)) {
    p.x = x;
    p.z = z;
    return;
  }
  // A kerb is not crossed by accident, only at a crossing or to get away: along it goes on, over it does not.
  const kept = mayCross || a.flight !== null || a.offKerb > 0 || isDown(a) || ground.isRoad(p.x, p.z);
  if (kept || !ground.isRoad(x, p.z)) p.x = x;
  if (kept || !ground.isRoad(p.x, z)) p.z = z;
  const free = ground.keepOut(p.x, p.z);
  p.x = free.x;
  p.z = free.z;
}

function turnTo(p: Person, heading: number, dt: number, rate: number = CROWD.turnRate): void {
  let difference = (heading - p.heading) % (Math.PI * 2);
  if (difference > Math.PI) difference -= Math.PI * 2;
  if (difference < -Math.PI) difference += Math.PI * 2;
  p.heading += clamp(difference * Math.min(1, dt * (rate > CROWD.turnRate ? 14 : 7)), -rate * dt, rate * dt);
}

/** Pose and visibility follow from what the body really did. */
export function animate(p: Person, fromX: number, fromZ: number, dt: number): void {
  const covered = Math.hypot(p.x - fromX, p.z - fromZ);
  p.pace += (covered / dt - p.pace) * Math.min(1, dt * 10);
  const a = p.alert;
  stepAlert(a, p.look.rig, dt);
  const down = isDown(a);
  p.moving += clamp((down ? 0 : clamp((p.pace - 0.08) / 0.4, 0, 1)) - p.moving, -dt * 5, dt * 5);
  if (p.moving > 0.01 && !down) {
    const running = runShare(p.pace);
    p.gait = (p.gait + covered / ((STRIDE[p.look.rig] * (1 - running) + RUN_STRIDE[p.look.rig] * running) * p.look.scale)) % 1;
  }
  p.idle += dt;
  if (down) {
    if (a.reaction!.heading !== null) turnTo(p, a.reaction!.heading, dt, 11);
  } else if (a.flight && p.pace > 0.3) turnTo(p, Math.atan2(p.vx, p.vz), dt, a.flight.run ? 9 : CROWD.turnRate);
  else if (a.calm > 0 && p.pace < 0.6) turnTo(p, Math.atan2(a.watchX - p.x, a.watchZ - p.z), dt);
  // Whoever is pushed does not turn into the push.
  else if (Math.hypot(p.vx, p.vz) > 0.3) turnTo(p, Math.atan2(p.vx, p.vz), dt);
  else if (isStanding(p)) turnTo(p, Math.atan2(p.faceX - p.x, p.faceZ - p.z), dt);

  if (p.gesture) {
    p.gestureTime += dt;
    const left = GESTURE_SECONDS[p.look.rig][p.gesture] - p.gestureTime;
    p.gestureWeight = clamp(Math.min(p.gestureTime, left) / 0.3, 0, 1);
    if (left <= 0) p.gesture = null;
  } else p.gestureWeight = 0;

  const visible = p.activity !== "enter" && p.activity !== "fade" && p.activity !== "away";
  p.opacity = clamp(p.opacity + (visible ? dt : -dt) / CROWD.fade, 0, 1);
}

const obstacles: Obstacle[] = [];
/** Metres in which people take notice of each other. */
const NOTICE = 5;

/** At the kerb: stands until the light or a gap in the traffic lets this person cross. */
function mindTraffic(p: Person, rules: RoadRules): void {
  if (usesDoor(p)) return;
  if (rules.mayGoOn(p.x, p.z, wanted.vx, wanted.vz, p.cruise)) return;
  wanted.vx = wanted.vz = 0;
  // One firm step, so that nobody slides over the kerb.
  p.vx *= 0.5;
  p.vz *= 0.5;
  // Waiting is not being stuck.
  p.markX = p.x;
  p.markZ = p.z;
  p.markAge = 0;
}

/** Bends the way around everybody near by, from the point of view of one person. */
export function giveWay(crowd: Crowd, p: Person, wish: { vx: number; vz: number }, viewer: Viewer, ground: Ground): void {
  obstacles.length = 0;
  if (!viewer.riding) obstacles.push({ x: viewer.x, z: viewer.z, vx: viewer.vx, vz: viewer.vz, radius: CROWD.playerRadius });
  for (const other of crowd.near.near(p.x, p.z, NOTICE)) {
    if (other === p) continue;
    // Friends walk side by side on purpose.
    if (other.activity !== "away" && (p.leader === other || other.leader === p || (p.leader !== null && p.leader === other.leader))) continue;
    obstacles.push({ x: other.x, z: other.z, vx: other.vx, vz: other.vz, radius: BODY_RADIUS });
  }
  avoid(p, wish, obstacles, ground);
}

/** Somebody who has to run cannot go on talking or using their hands. */
function dropEverything(p: Person): void {
  p.gesture = null;
  if (p.partner) endTalk(p);
}

function step(crowd: Crowd, viewer: Viewer, dt: number, rules: RoadRules | null): void {
  rules?.begin();
  const { ground, cars, near } = crowd;
  const from = crowd.people.map((p) => ({ x: p.x, z: p.z }));
  near.fill(crowd.people.filter(isOutside));
  for (const p of crowd.people) {
    if (p.activity !== "talk") p.reserved = Math.max(0, p.reserved - dt);
    if (isStanding(p)) p.left -= dt;
    tryTalk(crowd, p, viewer);
    decide(crowd, p, viewer, dt);
    if (p.activity === "away") continue;
    checkProgress(crowd, p, viewer, dt);
    const afraid = !usesDoor(p) && mindCars(p, wanted, cars, near, ground, distanceBetween(p, viewer), dt);
    if (afraid) dropEverything(p);
    else {
      if (p.activity === "walk") giveWay(crowd, p, wanted, viewer, ground);
      goAroundCars(p, wanted, cars, ground);
    }
    if (rules && !p.alert.flight) mindTraffic(p, rules);
    move(p, wanted, ground, dt);
    if (!p.leader && distanceBetween(p, viewer) > CROWD.forget && p.activity !== "fade" && !usesDoor(p)) dismiss(p);
  }
  const out = crowd.people.filter(isOutside);
  near.fill(out);
  resolveContacts(out, near, cars, ground, viewer.riding ? null : viewer, crowd.recoil, dt);
  crowd.people.forEach((p, i) => {
    if (p.activity === "away") return;
    const start = from[i]!;
    // Somebody who has just stepped out of a door did not walk there.
    const jumped = Math.hypot(p.x - start.x, p.z - start.z) > 1.5;
    animate(p, jumped ? p.x : start.x, jumped ? p.z : start.z, dt);
  });
}

/**
 * Moves everybody on by `delta` seconds, in steps short enough to stay stable after a slow frame. `cars` go where the walk
 * map cannot know: people walk around those that stand, and get out of the way of those that come.
 */
export function stepCrowd(crowd: Crowd, viewer: Viewer, delta: number, cars: readonly CarBody[] = [], rules: RoadRules | null = null): void {
  if (distanceBetween(crowd.seenFrom, viewer) > CROWD.travel) welcome(crowd, viewer);
  crowd.seenFrom.x = viewer.x;
  crowd.seenFrom.z = viewer.z;
  crowd.cars.fill(cars);
  const total = Math.min(delta, MAX_DELTA);
  const steps = Math.ceil(total / STEP);
  for (let i = 0; i < steps; i += 1) step(crowd, viewer, total / steps, rules);
}
