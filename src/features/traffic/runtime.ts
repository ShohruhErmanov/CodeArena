import { onScooter, scooter } from "@/features/scooter/runtime";
import { driver, getVehicleRuntimes, type VehicleRuntime } from "@/features/vehicles/runtime";
import { pavingHeightAt } from "@/features/world/config/streets";
import { presentPeople } from "@/features/world/people/present";
import { useCalendar } from "@/features/world/climate/calendarStore";
import { climate } from "@/features/world/climate/climateState";
import { sightIn, streetGrip } from "@/features/world/climate/roadSurface";
import { inOldCity, openGroundAt } from "@/features/world/openworld/terrain";
import { placeCars, placePosts, SOLID_CARS, SOLID_POSTS, type SolidCar } from "./colliders";
import { PAINTS, TRAFFIC_CARS } from "./config/trafficVehicles";
import type { RoadNetwork } from "./network/network";
import { PedestrianRules } from "./pedestrians/roadRules";
import { LightWatch, setLightWatch } from "./player/redLight";
import { signalPosts, type SignalPost } from "./signals/placement";
import { reachOf } from "./simulation/vehicle";
import { STEP, TrafficSimulation, type MovingObstacle, type View } from "./simulation/trafficSimulation";
import { showLightAhead } from "./store";

/** Who the traffic is there for. */
export interface Player {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

/** Cars live within this distance of the player, metres: far enough for a driver to choose another street. */
const REACH = 215;
/** Steps made up for after a slow frame; beyond that the traffic runs slower instead. */
const MOST_STEPS = 6;
/** A player who moves farther than this at once has travelled: the new place gets its own traffic. */
const TRAVEL = 60;
/** Around an arriving player nobody appears, metres. */
const CLEARING = 32;
/** Seconds after which a car that stands still is a parked car to everybody else, empty or with the player in it. */
const PARKED_AFTER = { empty: 0.6, driven: 9 };
const PLAYER_RADIUS = 0.4;
const PERSON_RADIUS = 0.35;

/**
 * The traffic of the running world: the simulation, and everything that ties it to the player. One object for the life
 * of the page, stepped by TrafficSystem and read by whatever draws, sounds or explains it.
 */
export class Traffic {
  readonly simulation: TrafficSimulation;
  readonly rules: PedestrianRules;
  readonly lights: LightWatch;
  readonly posts: readonly SignalPost[];
  /** Share of a step that has passed since the last one, for drawing in between. */
  alpha = 0;
  /** Milliseconds the last frame's steps took, smoothed; for the debug view and measurements. */
  cost = 0;
  private accumulator = 0;
  private readonly standing = new Map<string, number>();
  private parked = "";
  private readonly obstacles: MovingObstacle[] = [];
  private readonly near: { car: SolidCar; distance: number }[] = [];
  private sinceDisplay = 0;
  private started = false;

  constructor(readonly network: RoadNetwork) {
    this.simulation = new TrafficSimulation(network, {
      seed: 20261225, count: 0, reach: REACH, hidden: 185, interval: 1.2,
      shapes: TRAFFIC_CARS, weights: TRAFFIC_CARS.map((c) => c.weight), paints: PAINTS.length,
    });
    this.rules = new PedestrianRules(this.simulation);
    this.lights = new LightWatch(network, this.simulation.signals);
    this.posts = signalPosts(network);
    setLightWatch(this.lights);
  }

  /** Height of the road, for the debug view. */
  groundAt(x: number, z: number): number {
    return inOldCity(x, z) ? pavingHeightAt(x, z) : openGroundAt(x, z);
  }

  /** `count` cars around the player; with 0 the streets empty and only the lights go on. */
  setAmount(count: number, interval: number): void {
    const { options } = this.simulation;
    if (options.count === count && options.interval === interval) return;
    this.simulation.options = { ...options, count, interval };
    if (count === 0) this.simulation.clear();
    this.started = false;
  }

  advance(delta: number, player: Player, view: Pick<View, "dirX" | "dirZ">): void {
    const { simulation } = this;
    const travelled = Math.hypot(player.x - simulation.view.x, player.z - simulation.view.z) > TRAVEL;
    simulation.view = { x: player.x, z: player.z, ...view };
    this.watchCars(delta);
    // The same rain, snow and ice that the player drives on.
    simulation.setRoad({ grip: streetGrip(climate, useCalendar.getState().season), sight: sightIn(climate) });
    if (!this.started || travelled) {
      if (travelled) simulation.clear();
      simulation.populate(CLEARING);
      this.started = true;
    }
    this.accumulator = Math.min(this.accumulator + delta, STEP * MOST_STEPS);
    const before = performance.now();
    while (this.accumulator >= STEP) {
      this.accumulator -= STEP;
      this.collectObstacles(player);
      simulation.step();
    }
    this.alpha = this.accumulator / STEP;
    this.cost += (performance.now() - before - this.cost) * 0.05;
    this.placeSolids(player);
    this.display(delta);
  }

  /** Cars of the player that stand still are driven around; the others are obstacles that move. */
  private watchCars(delta: number): void {
    const signature: string[] = [];
    for (const car of getVehicleRuntimes()) {
      const still = Math.abs(car.state.speed) < 0.05 ? (this.standing.get(car.id) ?? 1e3) + delta : 0;
      this.standing.set(car.id, still);
      if (this.isParked(car)) signature.push(`${car.id} ${car.state.x.toFixed(1)} ${car.state.z.toFixed(1)} ${car.state.yaw.toFixed(1)}`);
    }
    const next = signature.join("|");
    if (next === this.parked) return;
    this.parked = next;
    this.simulation.setParked(getVehicleRuntimes().filter((c) => this.isParked(c)).map((c) => ({ id: c.id, circles: c.colliders.map(({ x, z, radius }) => ({ x, z, r: radius })) })));
  }

  private isParked(car: VehicleRuntime): boolean {
    const driven = driver.machine.vehicleId === car.id;
    return (this.standing.get(car.id) ?? 0) > (driven ? PARKED_AFTER.driven : PARKED_AFTER.empty);
  }

  private collectObstacles(player: Player): void {
    const { obstacles } = this;
    obstacles.length = 0;
    if (driver.machine.phase === "onFoot") {
      const { speed, yaw } = scooter.ride;
      const [vx, vz] = onScooter() ? [Math.sin(yaw) * speed, Math.cos(yaw) * speed] : [player.vx, player.vz];
      obstacles.push({ x: player.x, z: player.z, r: PLAYER_RADIUS, vx, vz });
    }
    for (const car of getVehicleRuntimes()) {
      if (this.isParked(car)) continue;
      const [vx, vz] = [Math.sin(car.state.yaw) * car.state.speed, Math.cos(car.state.yaw) * car.state.speed];
      for (const c of car.colliders) obstacles.push({ x: c.x, z: c.z, r: c.radius, vx, vz });
    }
    // Somebody who runs, lies or walks where no crossing is: drivers brake for them too.
    for (const { x, z, vx, vz, opacity, alert } of presentPeople.list) {
      if (opacity < 0.5 || (!alert.flight && !alert.reaction && alert.offKerb <= 0)) continue;
      obstacles.push({ x, z, r: PERSON_RADIUS, vx, vz });
    }
    this.simulation.obstacles = obstacles;
  }

  private placeSolids(player: Player): void {
    const { near } = this;
    near.length = 0;
    for (const v of this.simulation.vehicles) {
      const distance = Math.hypot(v.pose.x - player.x, v.pose.z - player.z);
      if (distance > 45) continue;
      const { front, rear } = reachOf(v.shape);
      near.push({ distance, car: { x: v.pose.x, z: v.pose.z, yaw: v.pose.yaw, half: v.shape.width / 2, front, rear } });
    }
    near.sort((a, b) => a.distance - b.distance);
    placeCars(near.slice(0, SOLID_CARS).map((n) => n.car));
    const posts = this.posts.filter((p) => Math.abs(p.x - player.x) < 14 && Math.abs(p.z - player.z) < 14);
    posts.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
    placePosts(posts.slice(0, SOLID_POSTS));
  }

  private display(delta: number): void {
    this.sinceDisplay += delta;
    if (this.sinceDisplay < 0.15) return;
    this.sinceDisplay = 0;
    const { ahead } = this.lights;
    const shown = driver.machine.phase === "seated" && ahead !== null && ahead.distance < 60;
    showLightAhead(shown ? { light: ahead.light, seconds: ahead.seconds === null ? null : Math.ceil(ahead.seconds) } : { light: null, seconds: null });
  }
}

let traffic: Traffic | null = null;
/** The running traffic, or null before the road network is ready. */
export const getTraffic = (): Traffic | null => traffic;
export const startTraffic = (network: RoadNetwork): Traffic => (traffic ??= new Traffic(network));
