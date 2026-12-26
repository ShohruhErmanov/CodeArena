import { speedAt, type Crossing, type Junction, type Lane, type RoadNetwork } from "../network/network";
import { angleBetween } from "../network/path";
import { findRoute } from "../network/route";
import { mayPass } from "../signals/controller";
import { SignalSystem } from "../signals/signals";
import type { Conflict, LaneId, Pose } from "../types";
import { brakingFor, EMERGENCY, freeAcceleration, gapBraking, stopBraking, timeToCover, type DriverStyle } from "./driver";
import { blocksOf, narrowsOf, swerveOf, type LaneBlock, type Narrow, type ParkedObstacle } from "./parked";
import { seeded, type Random } from "./random";
import { DRY_ROAD, hardestOn, paceOn, sightSpeed, strongestOn, styleOn, type RoadState } from "./roadState";
import { drivingState, type Hold } from "./state";
import { pathPose, placeVehicle, type Permit, type TrafficVehicle, type VehicleShape } from "./vehicle";

/** Fixed step of the simulation, seconds. Drawing interpolates between two steps. */
export const STEP = 1 / 30;

/** Something that moves by itself: the player, or the player's car. Circles as in the collision world. */
export interface MovingObstacle {
  x: number;
  z: number;
  r: number;
  vx: number;
  vz: number;
}

/** Somebody on a crossing, or waiting at it. `along` is measured in its walking direction from the middle. */
export interface Walker {
  along: number;
  /** 1 or -1 along the crossing's direction. */
  way: 1 | -1;
  waiting: boolean;
}

/** Where the city is looked at from. Vehicles exist only around it. */
export interface View {
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
}

export interface TrafficOptions {
  seed: number;
  /** Vehicles wanted around the view. */
  count: number;
  /** Vehicles live within this distance of the view; new ones appear beyond `hidden`, or behind the viewer. */
  reach: number;
  hidden: number;
  /** Seconds between two new vehicles. */
  interval: number;
  shapes: readonly VehicleShape[];
  /** How often each shape is chosen, and the number of paints. */
  weights: readonly number[];
  paints: number;
}

interface Entry {
  v: TrafficVehicle;
  front: number;
  rear: number;
}
interface Coming {
  v: TrafficVehicle;
  /** Metres from the front bumper to the beginning of the lane; negative when it is on it. */
  distance: number;
}

const LOOK_AHEAD = 70;
/** At yellow, drivers stop if they can do it with this braking, m/s². */
const CAN_STOP = 2.8;
/** ... and with this much if they would reach the line only at red: slowing down for a turn takes its time. */
const MUST_STOP = 4.2;
/** Space kept behind a junction for a vehicle that drives through it. */
const EXIT_GAP = 2;
/** Even on ice a bend is not taken slower than this, m/s. */
const CRAWL = 1.7;
/** Seconds between two vehicles on crossing paths. */
const SAFETY = 0.9;
/** After this long at the line, everybody with the same right of way waits for whoever came first. */
const PATIENCE = 6;
/** ... and after this long even traffic with the right of way lets a driver go. */
const GIVE_WAY = 30;
/** A vehicle that has not moved for so long is taken away as soon as nobody sees it. */
const STUCK = 45;

/**
 * The traffic of the city. One fixed step does everything in the same order: lights, who is where, what every driver
 * does, moving, and vehicles that come and go. No clock, no global state and no drawing: the same seed and the same
 * input give the same traffic.
 */
export class TrafficSimulation {
  readonly vehicles: TrafficVehicle[] = [];
  readonly signals: SignalSystem;
  /** Vehicles allowed through each junction. */
  readonly permits = new Map<string, Permit[]>();
  /** Set by whoever owns them, before each step. */
  obstacles: readonly MovingObstacle[] = [];
  readonly walkers = new Map<string, Walker[]>();
  view: View = { x: 0, z: 0, dirX: 0, dirZ: 1 };
  options: TrafficOptions;
  time = 0;
  /** The roads as the weather has made them; set with `setRoad`. */
  road: Readonly<RoadState> = DRY_ROAD;
  /** Share of the accelerations and of the speeds of a dry road that drivers allow themselves now. */
  private ease = 1;
  private pace = 1;

  private readonly random: Random;
  private readonly entries = new Map<LaneId, Entry[]>();
  private readonly coming = new Map<LaneId, Coming[]>();
  private blocks = new Map<LaneId, LaneBlock[]>();
  private readonly crossings: ReadonlyMap<string, Crossing>;
  private readonly roads: { lane: Lane; upTo: number }[] = [];
  /** Stretches with room for one direction at a time, by lane. */
  private narrows = new Map<LaneId, Narrow[]>();
  private nextId = 1;
  private nextOrder = 1;
  private sinceSpawn = 0;

  constructor(
    readonly network: RoadNetwork,
    options: TrafficOptions,
  ) {
    this.options = options;
    this.random = seeded(options.seed);
    this.signals = new SignalSystem(network);
    this.crossings = new Map(network.crossings.map((c) => [c.id, c]));
    let sum = 0;
    for (const lane of network.lanes.values()) if (lane.kind === "road" && lane.path.length > 20) this.roads.push({ lane, upTo: (sum += lane.path.length) });
  }

  /** Cars that stand still, the player's included. Lanes are measured against them again. */
  setParked(parked: readonly ParkedObstacle[]): void {
    this.blocks = blocksOf(this.network, parked);
    this.narrows = new Map();
    for (const narrow of narrowsOf(this.network, this.blocks)) for (const lane of narrow.spans.keys()) push(this.narrows, lane, narrow);
  }

  /** Tells every driver what the roads are like. The same calls in the same steps give the same traffic. */
  setRoad(road: RoadState): void {
    if (Math.abs(road.grip - this.road.grip) < 0.004 && (road.sight === this.road.sight || Math.abs(road.sight - this.road.sight) < 5)) return;
    this.road = { ...road };
    this.ease = Math.min(1, road.grip);
    this.pace = paceOn(road.grip);
    for (const v of this.vehicles) v.driver = styleOn(v.nature, road.grip);
  }

  blocksOn(lane: LaneId): readonly LaneBlock[] {
    return this.blocks.get(lane) ?? [];
  }

  /** Fills the streets at once, before anybody has seen them. */
  populate(minimum = 30): void {
    this.indexVehicles();
    for (let i = 0; i < this.options.count * 6 && this.vehicles.length < this.options.count; i += 1) this.spawn(minimum, false);
  }

  clear(): void {
    this.vehicles.length = 0;
    this.permits.clear();
    for (const narrow of [...this.narrows.values()].flat()) narrow.inside.clear();
  }

  step(): void {
    const dt = STEP;
    this.time += dt;
    this.signals.step(dt, (junction) => (this.permits.get(junction.id) ?? []).some((p) => p.entered));
    this.indexVehicles();
    for (const v of this.vehicles) this.drive(v);
    for (const v of this.vehicles) this.move(v, dt);
    this.comeAndGo(dt);
  }

  // ------------------------------------------------------------------ who is where
  private indexVehicles(): void {
    this.entries.clear();
    this.coming.clear();
    for (const v of this.vehicles) this.index(v);
  }

  private index(v: TrafficVehicle): void {
    let front = v.s;
    push(this.entries, v.lane.id, { v, front, rear: front - v.shape.length });
    for (const lane of v.trail) {
      if (front - v.shape.length >= 0) break;
      front += lane.path.length;
      push(this.entries, lane.id, { v, front, rear: front - v.shape.length });
    }
    let distance = -v.s;
    let lane: Lane | undefined = v.lane;
    for (let i = 0; lane && distance < LOOK_AHEAD; i += 1) {
      push(this.coming, lane.id, { v, distance });
      distance += lane.path.length;
      lane = v.route[i];
    }
  }

  // ------------------------------------------------------------------ what a driver does
  private drive(v: TrafficVehicle): void {
    const { driver } = v;
    const look = Math.min(LOOK_AHEAD, 14 + v.speed * 2.2 + (v.speed * v.speed) / 3);
    const free = Math.min(freeAcceleration(v.speed, this.wantedSpeed(v), driver), strongestOn(v.shape, this.road.grip, v.speed));
    let accel = free;
    let hold: Hold = null;
    // The nearest reason to brake is the one that counts; each is taken off the free acceleration.
    const limit = (braking: number, why: Hold) => {
      if (free + braking >= accel - 0.02) return;
      accel = free + braking;
      hold = why;
    };

    v.leader = this.leaderOf(v, look);
    if (v.leader) {
      const other = v.leader;
      const speed = this.vehicles.find((o) => o.id === other.id)?.speed ?? 0;
      limit(gapBraking(v.speed, other.gap, speed, driver.gap, driver.headway, driver), "vehicle");
    }
    this.holdForPeople(v, look, limit);
    this.holdForParked(v, look, limit);
    this.holdAtJunctions(v, look, free, limit);
    this.holdForObstacles(v, look, limit);

    v.accel = Math.max(-hardestOn(v.shape, this.road.grip), accel);
    // Only what really keeps the vehicle back counts: a queue is a queue, not a vehicle far ahead.
    v.hold = accel < -0.05 || v.speed < 0.3 ? hold : null;
    const ahead = this.nextJunction(v);
    v.state = drivingState({
      age: v.age,
      leaving: v.leaving,
      speed: v.speed,
      accel: v.accel,
      emergency: EMERGENCY * this.ease,
      hold: v.hold,
      turning: v.lane.kind === "road" ? null : v.lane.turn,
      junction: ahead && ahead.distance < 45 ? { signals: ahead.junction.signals, turn: ahead.lane.turn, distance: ahead.distance } : null,
      leader: v.leader?.gap ?? null,
    });
  }

  private wantedSpeed(v: TrafficVehicle): number {
    const pace = v.lane.limit > 7 ? v.driver.pace : 1;
    let wanted = Math.min(this.speedOn(v.lane, v.s) * pace, sightSpeed(this.road.sight, v.driver.brake));
    const next = v.route[0];
    if (next) {
      // Slow down before the bend, not in it.
      const distance = v.lane.path.length - v.s;
      wanted = Math.min(wanted, Math.sqrt(this.speedOn(next, 0) ** 2 + 2 * 1.6 * this.ease * Math.max(0, distance - 1)));
    }
    // The body follows the bend until its rear axle is through.
    if (v.trail[0] && v.s < v.shape.wheelbase + v.shape.overhang) wanted = Math.min(wanted, this.speedOn(v.trail[0], v.trail[0].path.length) + v.s * 0.5 * this.ease);
    if (Math.abs(v.sideWanted) > 0.4 || Math.abs(v.side) > 0.4) wanted = Math.min(wanted, 5.5 * this.pace);
    return wanted;
  }

  /** The speed for a place on a lane, limit and bend considered, on the road as it is. */
  private speedOn(lane: Lane, s: number): number {
    const dry = speedAt(lane, s);
    return Math.max(dry * this.pace, Math.min(dry, CRAWL));
  }

  /** Nearest vehicle in front along the own route, those on paths that start or end together included. */
  private leaderOf(v: TrafficVehicle, look: number): { id: number; gap: number } | null {
    let found: { id: number; gap: number } | null = null;
    const take = (other: TrafficVehicle, gap: number) => {
      if (!found || gap < found.gap) found = { id: other.id, gap };
    };
    let start = -v.s;
    let lane: Lane | undefined = v.lane;
    for (let i = 0; lane && start < look; i += 1) {
      for (const e of this.entries.get(lane.id) ?? []) {
        if (e.v === v || (start + e.front <= 0 && !(start + e.front === 0 && e.v.id < v.id))) continue;
        take(e.v, start + e.rear);
      }
      for (const c of lane.conflicts) {
        if (c.kind === "cross") continue;
        const other = this.network.lanes.get(c.lane)!;
        for (const e of this.entries.get(c.lane) ?? []) {
          if (e.v === v) continue;
          // Paths that part are the same at the beginning, paths that join are the same at the end.
          const shift = c.kind === "origin" ? 0 : lane.path.length - other.path.length;
          const shared = c.kind === "origin" ? e.rear < c.theirs[1] : e.front > c.theirs[0];
          const front = start + e.front + shift;
          if (!shared || front < 0 || (front === 0 && e.v.id > v.id)) continue;
          take(e.v, start + e.rear + shift);
        }
      }
      if (found) break;
      start += lane.path.length;
      lane = v.route[i];
    }
    return found && (found as { gap: number }).gap < look ? found : null;
  }

  /** The next lane through a junction on the route that still needs a permit. */
  private nextJunction(v: TrafficVehicle): { lane: Lane; distance: number; junction: Junction } | null {
    let distance = v.lane.path.length - v.s;
    for (const [i, lane] of v.route.entries()) {
      const junction = this.network.junctions.get(lane.junction)!;
      if (lane.kind === "turn" && needsPermit(lane, junction) && (i > 0 || v.lane.kind === "road") && lane.prev.some((p) => this.network.lanes.get(p)!.kind === "road")) {
        return { lane, distance, junction };
      }
      distance += lane.path.length;
      if (distance > LOOK_AHEAD) return null;
    }
    return null;
  }

  // ------------------------------------------------------------------ junctions
  private holdAtJunctions(v: TrafficVehicle, look: number, free: number, limit: (value: number, why: Hold) => void): void {
    const ahead = this.nextJunction(v);
    if (ahead && ahead.distance < look) {
      const { lane, distance, junction } = ahead;
      const mine = v.permits.find((p) => p.junction === junction.id && !p.entered) ?? null;
      const reason = mine ? this.revoked(v, lane, distance) : this.mayEnter(v, lane, distance, junction);
      if (reason) {
        if (mine) this.release(mine);
        // Somebody who drives up behind a queue is held by the queue; the line counts for the first one.
        limit(stopBraking(v.speed, distance, v.driver), reason);
        if (v.speed < 0.5 && distance < 3) v.waited += STEP;
      } else if (!mine) this.grant(v, junction, lane);
    } else if (!ahead || ahead.distance > look) v.waited = 0;
    for (const permit of v.permits) this.holdInside(v, permit, free, limit);
  }

  private grant(v: TrafficVehicle, junction: Junction, lane: Lane): void {
    const lanes = [lane];
    for (const next of v.route.slice(v.route.indexOf(lane) + 1)) {
      if (next.junction !== junction.id || next.kind === "road") break;
      lanes.push(next);
    }
    const permit: Permit = { vehicle: v, junction: junction.id, order: this.nextOrder, lanes, entered: false };
    v.permits.push(permit);
    this.nextOrder += 1;
    v.waited = 0;
    push(this.permits, junction.id, permit);
  }

  private release(permit: Permit): void {
    const all = this.permits.get(permit.junction)!;
    all.splice(all.indexOf(permit), 1);
    permit.vehicle.permits.splice(permit.vehicle.permits.indexOf(permit), 1);
  }

  /** The rear has left the last lane of the junction. */
  private isThrough(v: TrafficVehicle, permit: Permit): boolean {
    if (!permit.entered || permit.lanes.includes(v.lane)) return false;
    let since = v.s;
    for (const lane of v.trail) {
      if (lane === permit.lanes.at(-1)) return since > v.shape.length;
      since += lane.path.length;
    }
    return true;
  }

  /** Whether a permit that has not been used yet is lost again: the light changed, or somebody stepped onto the crossing. */
  private revoked(v: TrafficVehicle, lane: Lane, distance: number): Hold {
    if (!this.canStop(v, lane, distance)) return null;
    if (this.redFor(lane, true)) {
      v.refused = lane.id;
      return "signal";
    }
    if (this.peopleInWay(v, lane, distance, true)) return "people";
    return v.speed < 0.3 && distance > 4 ? "vehicle" : null;
  }

  private canStop(v: TrafficVehicle, lane: Lane, distance: number): boolean {
    const needed = brakingFor(v.speed, distance - 0.4);
    // What the tyres can do at most is asked for only when the other choice is a red light.
    const most = Math.max(MUST_STOP * this.ease, Math.min(MUST_STOP, 0.8 * hardestOn(v.shape, this.road.grip)));
    if (needed < CAN_STOP * this.ease || needed > most) return needed < CAN_STOP * this.ease;
    const arm = this.armOf(lane);
    const lights = arm ? this.signals.controllerAt(arm)?.controller : undefined;
    if (!arm || this.signals.lightAt(arm) !== "YELLOW") return false;
    return distance / Math.max(1, (v.speed + Math.min(v.speed, this.speedOn(lane, 0))) / 2) > lights!.yellowLeft();
  }

  private redFor(lane: Lane, canStop: boolean): boolean {
    const arm = this.armOf(lane);
    const light = arm ? this.signals.lightAt(arm) : null;
    return light !== null && !mayPass(light, canStop);
  }

  private readonly armIds = new Map<LaneId, string | null>();
  private armOf(lane: Lane): string | null {
    let arm = this.armIds.get(lane.id);
    if (arm === undefined) {
      arm = this.network.junctions.get(lane.junction)!.arms.find((a) => a.arrives !== null && lane.prev.includes(a.arrives))?.id ?? null;
      this.armIds.set(lane.id, arm);
    }
    return arm;
  }

  /** Why a vehicle may not drive into a junction now, or null when it may. */
  private mayEnter(v: TrafficVehicle, lane: Lane, distance: number, junction: Junction): Hold {
    // Whoever has begun to brake for a yellow light stops, even if the braking turns out late.
    if (this.redFor(lane, v.refused === lane.id || this.canStop(v, lane, distance))) {
      v.refused = lane.id;
      return "signal";
    }
    v.refused = null;
    // Decide where there is still time to stop, not earlier: until then things change.
    if (brakingFor(v.speed, distance - 1.5) < 1.1 * this.ease && distance > 9) return "junction";
    const first = v.leader;
    if (first && first.gap < distance) {
      const other = this.vehicles.find((o) => o.id === first.id)!;
      if (!permitOf(other, junction.id)) return "vehicle";
    }
    const holders = this.permits.get(junction.id) ?? [];
    if (holders.length >= junction.capacity) return "junction";
    if (junction.keepClear && !this.roomBehind(v, lane, junction)) return "exit";
    if (this.peopleInWay(v, lane, distance, false)) return "people";
    for (const c of lane.conflicts) {
      if (c.kind === "origin") continue;
      const why = this.blockedBy(v, lane, distance, c, junction);
      if (why) return why;
    }
    return null;
  }

  /** Whether the vehicle fits behind the junction, those that are on their way there counted. */
  private roomBehind(v: TrafficVehicle, lane: Lane, junction: Junction): boolean {
    const way = v.route.slice(v.route.indexOf(lane));
    const exit = way.findIndex((l) => l.kind === "road");
    if (exit < 0) return true;
    let room = 0;
    let lastSpeed = Infinity;
    for (const next of way.slice(exit)) {
      if (room > 30) break;
      const wall = this.closedNarrow(v, next);
      const inside = (this.entries.get(next.id) ?? []).filter((e) => e.front > 0 && e.v !== v);
      if (inside.length > 0) {
        const last = inside.reduce((a, b) => (a.rear < b.rear ? a : b));
        if (wall === null || last.rear < wall) {
          room += Math.max(0, last.rear);
          lastSpeed = last.v.speed;
          break;
        }
      }
      if (wall !== null) {
        room += wall;
        lastSpeed = 0;
        break;
      }
      room += next.path.length;
      // Further on there may be a stop line of its own; a short piece of road is only as long as it is.
      if (next.kind === "road" && next.path.length > 8) break;
    }
    for (const p of this.permits.get(junction.id) ?? []) {
      if (p.vehicle !== v && p.vehicle.lane.kind !== "road" && p.lanes.at(-1)!.next[0] === way[exit]!.id) room -= p.vehicle.shape.length + EXIT_GAP;
      else if (p.vehicle !== v && !p.entered && p.lanes.at(-1)!.next[0] === way[exit]!.id) room -= p.vehicle.shape.length + EXIT_GAP;
    }
    return room > v.shape.length + EXIT_GAP || (lastSpeed > 4 && lastSpeed !== Infinity && room > 2);
  }

  /** Seconds until the vehicle's rear has left the last of a stretch that begins `distance` ahead. */
  private clearTime(v: TrafficVehicle, distance: number, top: number): number {
    return timeToCover(distance + v.shape.length, v.speed, v.driver.accel, top);
  }

  private blockedBy(v: TrafficVehicle, lane: Lane, distance: number, c: Conflict, junction: Junction): Hold {
    const top = Math.max(CRAWL, Math.max(3, Math.min(lane.limit, 7)) * this.pace);
    const arrive = timeToCover(distance + c.mine[0], v.speed, v.driver.accel, Math.max(top, v.speed));
    const clear = this.clearTime(v, distance + c.mine[1], top);
    const priority = lane.yieldsTo.has(c.lane);
    for (const { v: other, distance: away } of this.coming.get(c.lane) ?? []) {
      if (other === v) continue;
      const allowed = permitOf(other, junction.id) !== undefined;
      if (allowed) {
        if (this.gone(other, away, c)) continue;
        // Either it is through before, or it comes long after.
        const leaves = timeToCover(away + c.theirs[1] + other.shape.length, other.speed, this.ease, Math.max(other.speed, 3 * this.pace));
        if (other.speed > 2 && leaves + SAFETY < arrive) continue;
        const comes = (away + c.theirs[0]) / Math.max(other.speed + 1, 5);
        if (comes > clear + SAFETY * 1.5) continue;
        return priority ? "right-of-way" : "junction";
      }
      if (!priority || v.waited > GIVE_WAY) continue;
      const line = away; // its own stop line is where the lane begins
      if (line > 60 || this.redFor(this.network.lanes.get(c.lane)!, brakingFor(other.speed, line) < 3 * this.ease)) continue;
      if (other.speed < 0.5 && (other.hold === "signal" || other.hold === "exit" || other.hold === "people" || other.hold === "parked-car" || other.hold === "obstacle")) continue;
      // Everybody waits for everybody: whoever has waited longest goes.
      if (v.waited > PATIENCE && other.speed < 0.5 && other.waited < v.waited) continue;
      const comes = (away + c.theirs[0]) / Math.max(other.speed, 5);
      if (comes < clear + SAFETY) return "right-of-way";
    }
    return null;
  }

  /** Whether another vehicle is out of the way: past the place, or, where the paths join, already in front. */
  private gone(other: TrafficVehicle, away: number, c: Conflict): boolean {
    const front = -away;
    if (front - other.shape.length > c.theirs[1]) return true;
    return c.kind === "target" && front > c.theirs[0] + 1.5;
  }

  /** Inside the junction: let earlier vehicles through first, and never drive into a place that is taken. */
  private holdInside(v: TrafficVehicle, permit: Permit, free: number, limit: (value: number, why: Hold) => void): void {
    const others = this.permits.get(permit.junction)!;
    if (others.length < 2) return;
    let distance = v.lane.path.length - v.s;
    const starts = new Map<Lane, number>([[v.lane, -v.s]]);
    for (const lane of v.route) {
      starts.set(lane, distance);
      distance += lane.path.length;
      if (!permit.lanes.includes(lane) && lane.kind === "road" && starts.size > 1) break;
    }
    for (const lane of permit.lanes) {
      const start = starts.get(lane);
      if (start === undefined) continue;
      for (const c of lane.conflicts) {
        if (c.kind === "origin") continue;
        const until = start + c.mine[0];
        if (until < 0.2) continue; // already there
        for (const { v: other, distance: away } of this.coming.get(c.lane) ?? []) {
          const theirs = other === v ? undefined : permitOf(other, permit.junction);
          if (!theirs || this.gone(other, away, c)) continue;
          const inside = -away > c.theirs[0] - 0.5;
          if (!inside) {
            if (theirs.order > permit.order) continue;
            const comes = (away + c.theirs[0]) / Math.max(other.speed + 1, 4);
            if (comes > this.clearTime(v, start + c.mine[1], 6 * this.pace) + 0.6) continue;
            // Too late to stop: then this one is there first, and the other one sees it.
            if (brakingFor(v.speed, until - 0.6) > EMERGENCY * this.ease) continue;
          }
          const leaves = timeToCover(away + c.theirs[1] + other.shape.length, other.speed, this.ease, Math.max(other.speed, 2 * this.pace));
          // Mostly it is enough to come a little after the other one has gone; only otherwise stop for it.
          const [room, time] = [until - 0.6, leaves + 0.5];
          let most = free + stopBraking(v.speed, room, v.driver);
          if (other.speed > 1 && v.speed * time < 2 * room) most = Math.max(most, (2 * (room - v.speed * time)) / (time * time));
          if (other.speed > 1 && v.speed * (leaves + 0.2) < room) most = Math.max(most, -2 * this.ease);
          limit(most - free, "junction");
        }
      }
    }
  }

  // ------------------------------------------------------------------ people
  /** Whether somebody walks where a lane crosses, or is about to. */
  private isWalkedOn(lane: Lane, crossing: Crossing, at: number): boolean {
    const people = this.walkers.get(crossing.id);
    if (!people || people.length === 0) return false;
    const p = lane.path.pose(at, scratch);
    const mine = (p.x - crossing.x) * crossing.ux + (p.z - crossing.z) * crossing.uz;
    return people.some((w) => {
      if (w.waiting) return false;
      const ahead = (mine - w.along) * w.way;
      // From a lane's width before the car until they are past it. In the narrow side streets the rear of a turning car
      // comes right to the kerb, so there nobody is past it before the pavement.
      return ahead > (crossing.half < 3 ? -2.6 : -1.7) && ahead < 5.2;
    });
  }

  private peopleInWay(v: TrafficVehicle, lane: Lane, distance: number, near: boolean): boolean {
    let start = distance;
    for (const next of v.route.slice(v.route.indexOf(lane))) {
      if (next.kind === "road" || next.junction !== lane.junction) return false;
      for (const c of next.crossings) if ((!near || c.from < 6) && start + c.from < 32 && this.isWalkedOn(next, this.crossings.get(c.crossing)!, (c.from + c.to) / 2)) return true;
      start += next.path.length;
    }
    return false;
  }

  private holdForPeople(v: TrafficVehicle, look: number, limit: (value: number, why: Hold) => void): void {
    if (this.walkers.size === 0) return;
    let start = -v.s;
    let lane: Lane | undefined = v.lane;
    for (let i = 0; lane && start < look; i += 1) {
      for (const c of lane.crossings) {
        const until = start + c.from;
        if (until < -0.5 || until > look) continue;
        const crossing = this.crossings.get(c.crossing)!;
        const walked = this.isWalkedOn(lane, crossing, (c.from + c.to) / 2);
        // Without lights a waiting person is let across, if stopping is easy and nobody has to brake hard for it.
        const polite = !walked && brakingFor(v.speed, until - 1) < 1.8 * this.ease && until > 3 && v.lane.kind !== "arc" && this.signals.walkAt(crossing) === null && (this.walkers.get(crossing.id) ?? []).some((w) => w.waiting);
        if (walked || polite) limit(stopBraking(v.speed, until - 0.8, v.driver), "people");
      }
      start += lane.path.length;
      lane = v.route[i];
    }
  }

  /** Whether somebody can walk across without a vehicle having to brake for them. Lights are not looked at here. */
  isSafeToCross(crossing: Crossing, pace: number): boolean {
    const across = (crossing.half * 2) / pace + 1;
    for (const id of crossing.lanes) {
      const lane = this.network.lanes.get(id)!;
      const place = lane.crossings.find((c) => c.crossing === crossing.id)!;
      for (const { v, distance } of this.coming.get(id) ?? []) {
        const until = distance + place.from;
        if (distance + place.to + v.shape.length < 0) continue; // past it
        if (until <= 0.3) return false; // on it
        if (v.speed < 0.4 && (v.hold === "people" || v.hold === "signal" || until > 6)) continue;
        if (v.hold === "people" && brakingFor(v.speed, until - 0.5) < 3 * this.ease) continue;
        if (until / Math.max(v.speed, 3) < across) return false;
      }
    }
    return true;
  }

  // ------------------------------------------------------------------ parked cars and the player
  private holdForParked(v: TrafficVehicle, look: number, limit: (value: number, why: Hold) => void): void {
    v.sideWanted = 0;
    let start = -v.s;
    let lane: Lane | undefined = v.lane;
    for (let i = 0; lane && start < look; i += 1) {
      for (const block of this.blocks.get(lane.id) ?? []) {
        const [from, to] = [start + block.from, start + block.to + v.shape.length];
        if (to < 0) continue;
        const swerve = swerveOf(block.side);
        if (block.closed) {
          limit(stopBraking(v.speed, from - 2, v.driver), "parked-car");
          continue;
        }
        if (from < swerve) v.sideWanted = Math.abs(block.side) > Math.abs(v.sideWanted) ? block.side : v.sideWanted;
        // Not beside it yet: do not drive into it before the swerve is done.
        if (from > 0.4 && Math.abs(v.side - block.side) > 0.35) limit(stopBraking(v.speed, from - Math.abs(v.side - block.side) * 0.6, v.driver), "parked-car");
      }
      for (const narrow of this.narrows.get(lane.id) ?? []) {
        const until = start + narrow.spans.get(lane.id)!.from;
        if (narrow.inside.has(v.id) || start + narrow.spans.get(lane.id)!.to < 0) continue;
        if (until < 0.05 && v.speed > 0.3) this.enterNarrow(v, narrow, lane.id);
        else if (until < 25 && this.mayPassNarrow(v, narrow, lane, until)) this.enterNarrow(v, narrow, lane.id);
        else limit(stopBraking(v.speed, Math.max(0, until), v.driver), "parked-car");
      }
      start += lane.path.length;
      lane = v.route[i];
    }
  }

  private enterNarrow(v: TrafficVehicle, narrow: Narrow, lane: LaneId): void {
    narrow.way = lane;
    narrow.inside.add(v.id);
  }

  private mayPassNarrow(v: TrafficVehicle, narrow: Narrow, lane: Lane, until: number): boolean {
    if (narrow.inside.size > 0 && narrow.way !== lane.id) return false;
    const [own, other] = [narrow.spans.get(lane.id)!, [...narrow.spans.keys()].find((id) => id !== lane.id)!];
    const theirs = narrow.spans.get(other)!;
    if (!this.roomAfter(v, lane, own)) return false;
    if ((this.entries.get(other) ?? []).some((e) => e.front > theirs.from + 0.5 && e.rear < theirs.to)) return false;
    const oncoming = (this.coming.get(other) ?? []).map(({ v: o, distance }) => ({ o, away: distance + theirs.from })).filter(({ away }) => away > -1);
    // Turn about: whoever has let several go by is next.
    if (narrow.way === lane.id && oncoming.some(({ o, away }) => away < 4 && o.still > 5 && o.hold === "parked-car")) return false;
    if (!narrow.blocked.has(lane.id) || v.still > 5) return true;
    const time = timeToCover(Math.max(0, until) + own.to - own.from, v.speed, v.driver.accel, 5);
    return !oncoming.some(({ o, away }) => o.speed > 0.5 && away / o.speed < time && away < 60);
  }

  /**
   * Whether a vehicle that drives into a stretch will not have to stop in it: everybody ahead of it fits between its end
   * and the next stop line, or the light there stays green long enough.
   */
  private roomAfter(v: TrafficVehicle, lane: Lane, span: { from: number; to: number }): boolean {
    let ahead = 0;
    let space = -span.to;
    let next: Lane | undefined = lane;
    let i = v.route.indexOf(lane) + 1;
    for (; next && space < 45; next = v.route[i], i += 1) {
      if (next.kind === "turn" && needsPermit(next, this.network.junctions.get(next.junction)!)) {
        const arm = this.armOf(next);
        const found = arm ? this.signals.controllerAt(arm) : null;
        const light = arm ? this.signals.lightAt(arm) : null;
        if (found && (light === "GREEN" || light === "GREEN_FLASHING") && ahead < 2) {
          const left = found.controller.secondsLeft(found.group);
          if (left !== null && left > (space + span.to - span.from) / 5 + 2.5) return true;
        }
        break;
      }
      for (const e of this.entries.get(next.id) ?? []) if (e.v !== v && e.v.lane === next && (next !== lane || e.front > Math.max(span.from, v.lane === lane ? v.s : 0))) ahead += e.v.shape.length + 2.5;
      space += next.path.length;
    }
    return ahead + v.shape.length + 0.5 < space;
  }

  /** Metres to a narrow stretch on a lane that this vehicle could not drive into now, or null. */
  private closedNarrow(v: TrafficVehicle, lane: Lane): number | null {
    for (const narrow of this.narrows.get(lane.id) ?? []) {
      if (!narrow.inside.has(v.id) && !this.mayPassNarrow(v, narrow, lane, 0)) return narrow.spans.get(lane.id)!.from;
    }
    return null;
  }

  private leaveNarrows(v: TrafficVehicle): void {
    for (const lane of [v.lane, ...v.trail]) {
      for (const narrow of this.narrows.get(lane.id) ?? []) {
        if (!narrow.inside.has(v.id)) continue;
        const rear = (lane === v.lane ? v.s : v.s + this.behind(v, lane)) - v.shape.length;
        if (rear > narrow.spans.get(lane.id)!.to) narrow.inside.delete(v.id);
      }
    }
  }

  /** Length of the lanes from the beginning of a lane behind the vehicle to the beginning of its present one. */
  private behind(v: TrafficVehicle, lane: Lane): number {
    let length = 0;
    for (const l of v.trail) {
      length += l.path.length;
      if (l === lane) break;
    }
    return length;
  }

  /** The player and the player's car: whatever is on the way, or will be in a moment, is braked for. */
  private holdForObstacles(v: TrafficVehicle, look: number, limit: (value: number, why: Hold) => void): void {
    for (const o of this.obstacles) {
      const [dx, dz] = [o.x - v.pose.x, o.z - v.pose.z];
      const moving = Math.hypot(o.vx, o.vz);
      if (dx * dx + dz * dz > (look + moving * 1.5 + 8) ** 2) continue;
      const half = v.shape.width / 2 + 0.3 + o.r;
      for (let ahead = 0; ahead < look; ahead += 1.25) {
        const p = pathPose(v, -ahead, scratch);
        const side = Math.abs(ahead) < 6 ? v.side : v.sideWanted;
        const [px, pz] = [p.x - Math.cos(p.yaw) * side, p.z + Math.sin(p.yaw) * side];
        // Where it will be when the car gets there, a little ahead of time.
        const when = moving > 0.5 ? Math.min(1.4, ahead / Math.max(v.speed, 4)) : 0;
        const [ox, oz] = [o.x + o.vx * when - px, o.z + o.vz * when - pz];
        const [fx, fz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
        const along = ox * fx + oz * fz;
        if (along < -0.7 || along > 1.4 || Math.abs(-ox * fz + oz * fx) > half) continue;
        const speed = Math.max(0, o.vx * fx + o.vz * fz);
        limit(gapBraking(v.speed, ahead + along - o.r, speed, 1.6, v.driver.headway * 0.7, v.driver), "obstacle");
        break;
      }
    }
  }

  // ------------------------------------------------------------------ moving
  private move(v: TrafficVehicle, dt: number): void {
    v.before.x = v.pose.x;
    v.before.z = v.pose.z;
    v.before.yaw = v.pose.yaw;
    v.age += dt;
    const speed = Math.max(0, v.speed + v.accel * dt);
    const step = ((v.speed + speed) / 2) * dt;
    v.speed = speed < 0.02 && v.accel <= 0 ? 0 : speed;
    v.still = v.speed < 0.2 ? v.still + dt : 0;
    v.s += step;
    v.travelled += step;
    while (v.s > v.lane.path.length) {
      const next = v.route.shift();
      if (!next) {
        v.s = v.lane.path.length;
        v.speed = 0;
        v.leaving = true;
        break;
      }
      v.s -= v.lane.path.length;
      v.trail.unshift(v.lane);
      v.lane = next;
      for (const permit of v.permits) if (permit.lanes.includes(next)) permit.entered = true;
      let kept = 0;
      let need = v.shape.length + 2;
      while (kept < v.trail.length && need > 0) {
        need -= v.trail[kept]!.path.length;
        kept += 1;
      }
      v.trail.length = kept;
    }
    for (const permit of [...v.permits]) if (this.isThrough(v, permit)) this.release(permit);
    // Sideways as far as the wheels allow, without a jerk.
    const rate = Math.min(1.7, v.speed * 0.42) * dt;
    v.side += Math.max(-rate, Math.min(rate, v.sideWanted - v.side));
    v.sideRear += (v.side - v.sideRear) * Math.min(1, step / v.shape.wheelbase);
    if (this.narrows.size > 0) this.leaveNarrows(v);
    placeVehicle(v);
    if (v.route.length < 6) this.extendRoute(v);
  }

  // ------------------------------------------------------------------ routes, coming and going
  private isClosed = (lane: LaneId): boolean => (this.blocks.get(lane) ?? []).some((b) => b.closed);

  /** What a driver who knows the city expects to lose: at narrow places, and behind everybody who is there already. */
  private delayOf = (lane: LaneId): number => {
    const queue = (this.entries.get(lane)?.length ?? 0) * 5;
    const narrow = (this.narrows.get(lane)?.length ?? 0) * 25;
    return queue + narrow + (lane.startsWith("plaza-ring|") && lane.endsWith("-in") ? 20 : 0);
  };

  /** Somewhere to go, preferably past the viewer, by the way this driver likes. */
  private extendRoute(v: TrafficVehicle): void {
    const from = v.route.at(-1) ?? v.lane;
    for (let i = 0; i < 12; i += 1) {
      const goal = this.randomRoad();
      const near = Math.hypot(goal.path.points[0]![0] - this.view.x, goal.path.points[0]![1] - this.view.z) < this.options.reach * 0.9;
      if ((!near && i < 10) || goal === from || goal.opposite === from.id || this.isClosed(goal.id)) continue;
      const seed = this.random() * 1000;
      const way = findRoute(this.network, from.id, goal.id, { closed: this.isClosed, delay: this.delayOf, taste: (id) => 1 + (hash(id, seed) % 100) / 80 });
      if (!way) continue;
      v.route.push(...way);
      return;
    }
  }

  private randomRoad(): Lane {
    const at = this.random() * this.roads.at(-1)!.upTo;
    let low = 0;
    let high = this.roads.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.roads[middle]!.upTo < at) low = middle + 1;
      else high = middle;
    }
    return this.roads[low]!.lane;
  }

  /** Whether a place can be seen from the view. */
  private isSeen(x: number, z: number): boolean {
    const [dx, dz] = [x - this.view.x, z - this.view.z];
    const distance = Math.hypot(dx, dz);
    if (distance > this.options.hidden) return false;
    return distance < 45 || dx * this.view.dirX + dz * this.view.dirZ > distance * 0.25;
  }

  private comeAndGo(dt: number): void {
    const { count, reach, interval } = this.options;
    for (let i = this.vehicles.length - 1; i >= 0; i -= 1) {
      const v = this.vehicles[i]!;
      const distance = Math.hypot(v.pose.x - this.view.x, v.pose.z - this.view.z);
      const surplus = this.vehicles.length > count;
      const unseen = !this.isSeen(v.pose.x, v.pose.z);
      if (distance > reach + 30 || (unseen && (v.leaving || v.still > STUCK || surplus))) this.remove(i);
    }
    this.sinceSpawn += dt;
    if (this.sinceSpawn < interval || this.vehicles.length >= count) return;
    this.sinceSpawn = 0;
    this.spawn(0, true);
  }

  private remove(i: number): void {
    const v = this.vehicles[i]!;
    for (const permit of [...v.permits]) this.release(permit);
    for (const narrow of [...this.narrows.values()].flat()) narrow.inside.delete(v.id);
    this.vehicles.splice(i, 1);
  }

  /** Puts a new vehicle on the road where there is room for it and, later on, where nobody sees it appear. */
  private spawn(minimum: number, unseen: boolean): boolean {
    const { shapes, weights, reach } = this.options;
    const shape = shapes[pick(weights, this.random())]!;
    for (let i = 0; i < 40; i += 1) {
      const lane = this.randomRoad();
      const s = shape.length + 3 + this.random() * (lane.path.length - shape.length - 16);
      if (s < shape.length + 3 || s > lane.path.length - 8) continue;
      const p = lane.path.pose(s, { x: 0, z: 0, yaw: 0 });
      const distance = Math.hypot(p.x - this.view.x, p.z - this.view.z);
      // More of them near the viewer than at the edge, where hardly anybody sees them.
      if (distance > reach * (0.35 + 0.65 * this.random()) || distance < minimum || (unseen && this.isSeen(p.x, p.z))) continue;
      if (!this.isFree(lane, s, shape.length, p)) continue;
      const v = this.create(lane, s, shape);
      this.extendRoute(v);
      if (v.route.length === 0) continue;
      this.add(v);
      return true;
    }
    return false;
  }

  /** Puts one vehicle on a lane with a route of its own; for tests and for looking at one situation. */
  place(lane: LaneId, s: number, route: readonly LaneId[], speed = 0): TrafficVehicle {
    const v = this.create(this.network.lanes.get(lane)!, s, this.options.shapes[0]!);
    v.route.push(...route.map((id) => this.network.lanes.get(id)!));
    v.speed = speed;
    this.add(v);
    return v;
  }

  private create(lane: Lane, s: number, shape: VehicleShape): TrafficVehicle {
    this.nextId += 1;
    const paint = Math.floor(this.random() * this.options.paints);
    const nature = this.driverStyle();
    return {
      id: this.nextId, shape, model: this.options.shapes.indexOf(shape), paint, nature, driver: styleOn(nature, this.road.grip), lane, s, trail: [], route: [],
      speed: Math.min(this.speedOn(lane, s) * 0.7, Math.sqrt(2 * this.ease * (lane.path.length - s))), accel: 0, state: "SPAWNING", hold: null, side: 0, sideRear: 0, sideWanted: 0,
      pose: { x: 0, z: 0, yaw: 0 }, before: { x: 0, z: 0, yaw: 0 }, travelled: this.random() * 10, steer: 0, age: 0, still: 0, waited: 0, leaving: false, refused: null, leader: null, permits: [],
    };
  }

  private add(v: TrafficVehicle): void {
    placeVehicle(v);
    Object.assign(v.before, v.pose);
    this.vehicles.push(v);
    this.index(v);
  }

  private driverStyle(): DriverStyle {
    const calm = this.random();
    return { accel: 1.5 + calm * 0.7, brake: 2.2 + this.random() * 0.6, gap: 1.8 + this.random() * 0.8, headway: 1.1 + (1 - calm) * 0.5, pace: 0.86 + calm * 0.14 };
  }

  /** No vehicle, parked car, person or player near a place on a lane. */
  private isFree(lane: Lane, s: number, length: number, p: Pose): boolean {
    if (this.isClosed(lane.id)) return false;
    if ((this.entries.get(lane.id) ?? []).some((e) => e.front > s - length - 22 && e.rear < s + 24)) return false;
    if ((this.blocks.get(lane.id) ?? []).some((b) => s > b.from - 14 && s - length < b.to + 6)) return false;
    if ((this.narrows.get(lane.id) ?? []).some((n) => s > n.spans.get(lane.id)!.from - 14 && s - length < n.spans.get(lane.id)!.to + 4)) return false;
    if (lane.crossings.some((c) => s > c.from - 4 && s - length < c.to + 1)) return false;
    if (this.vehicles.some((v) => Math.hypot(v.pose.x - p.x, v.pose.z - p.z) < 7 && Math.abs(angleBetween(v.pose.yaw, p.yaw)) < 1.5)) return false;
    return this.obstacles.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 20);
  }
}

const permitOf = (v: TrafficVehicle, junction: string): Permit | undefined => v.permits.find((p) => p.junction === junction);

/** Whether a way through a junction meets anybody else's. A bend in a street, or one straight past a side street, does not. */
const needsPermit = (lane: Lane, junction: Junction): boolean => junction.signals || lane.conflicts.some((c) => c.kind !== "origin");

const scratch: Pose = { x: 0, z: 0, yaw: 0 };

function push<K, T>(map: Map<K, T[]>, key: K, value: T): void {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

function pick(weights: readonly number[], at: number): number {
  let left = at * weights.reduce((a, b) => a + b, 0);
  for (const [i, w] of weights.entries()) if ((left -= w) <= 0) return i;
  return weights.length - 1;
}

function hash(text: string, seed: number): number {
  let h = Math.floor(seed * 65_537) | 0;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16_777_619);
  return h >>> 0;
}
