import type { Vector3 } from "three";
import { TRAFFIC_CARS, type TrafficCar } from "../config/trafficVehicles";
import { angleBetween } from "../network/path";
import type { TrafficSimulation } from "../simulation/trafficSimulation";
import type { TrafficVehicle } from "../simulation/vehicle";
import type { CarView } from "./carBatch";

/** Turn signals go on this far before a turn, metres. */
const SIGNAL_FROM = 38;
const HOLD = 3;

/** The side a driver signals: the next turn, or around a parked car. */
export function indicatorOf(v: TrafficVehicle): "left" | "right" | null {
  if (v.lane.kind === "turn" && v.lane.turn !== "straight" && v.lane.turn !== null) return v.lane.turn === "left" ? "left" : "right";
  let distance = v.lane.path.length - v.s;
  for (const lane of v.route) {
    if (distance > SIGNAL_FROM) break;
    if (lane.kind === "turn" && (lane.turn === "left" || lane.turn === "right")) return lane.turn;
    if (lane.kind !== "road") break;
    distance += lane.path.length;
  }
  if (Math.abs(v.sideWanted - v.side) > 0.6) return v.sideWanted > v.side ? "right" : "left";
  return null;
}

/** What is drawn of the simulation in one frame: every car between its last two steps, on its place in the batch. */
export class CarViews {
  readonly views: CarView[] = [];
  /** The vehicle behind each view. */
  readonly vehicles: TrafficVehicle[] = [];
  /** Vehicles drawn in detail: whoever is near the limit keeps what it has. */
  private readonly near = new Set<number>();

  constructor(
    private readonly capacity: number,
    private readonly detailReach: number,
    private readonly groundAt: (x: number, z: number) => number,
  ) {}

  collect(simulation: TrafficSimulation, alpha: number, camera: Vector3, night: number): readonly CarView[] {
    this.views.length = 0;
    this.vehicles.length = 0;
    const blink = simulation.time % 0.72 < 0.4 ? 1 : 0;
    for (const v of simulation.vehicles) {
      if (this.views.length >= this.capacity) break;
      const car = TRAFFIC_CARS[v.model]!;
      const x = v.before.x + (v.pose.x - v.before.x) * alpha;
      const z = v.before.z + (v.pose.z - v.before.z) * alpha;
      const yaw = v.before.yaw + angleBetween(v.before.yaw, v.pose.yaw) * alpha;
      const distance = Math.hypot(x - camera.x, z - camera.z);
      const near = distance < this.detailReach + (this.near.has(v.id) ? HOLD : 0);
      if (near) this.near.add(v.id);
      else this.near.delete(v.id);
      const signal = indicatorOf(v);
      const { y, pitch } = this.stand(car, x, z, yaw);
      this.vehicles.push(v);
      this.views.push({
        model: v.model, paint: v.paint, x, y, z, yaw,
        // The nose dips under the brakes.
        pitch: pitch - Math.max(-4, Math.min(2.5, v.accel)) * 0.0055,
        roll: (v.travelled / car.wheelRadius) % (Math.PI * 2), steer: v.steer,
        brake: v.accel < -0.55 || (v.speed < 0.15 && v.hold !== null) ? 1 : 0,
        head: night > 0.35 ? 1 : 0,
        left: signal === "left" ? blink : 0, right: signal === "right" ? blink : 0, near,
      });
    }
    return this.views;
  }

  /** Both axles on the road. */
  private stand(car: TrafficCar, x: number, z: number, yaw: number): { y: number; pitch: number } {
    const [dx, dz] = [(Math.sin(yaw) * car.wheelbase) / 2, (Math.cos(yaw) * car.wheelbase) / 2];
    const [front, rear] = [this.groundAt(x + dx, z + dz), this.groundAt(x - dx, z - dz)];
    return { y: (front + rear) / 2, pitch: Math.atan2(rear - front, car.wheelbase) };
  }
}
