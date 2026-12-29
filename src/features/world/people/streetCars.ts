import { getTraffic } from "@/features/traffic/runtime";
import { reachOf, type TrafficVehicle } from "@/features/traffic/simulation/vehicle";
import { getVehicleRuntimes, type VehicleRuntime } from "@/features/vehicles/runtime";
import { WHEELBASE } from "@/features/scooter/config/scooter";
import { onScooter, scooter } from "@/features/scooter/runtime";
import type { CarBody } from "./cars";
import type { Viewer } from "./crowd";

/** Cars farther than this from the player meet nobody: people live nearer than that. */
const REACH = 120;
/** Share of its speed a car keeps when it touches somebody, and the least it keeps in a hard hit: people are light. */
const KEEPS = { soft: 0.93, hard: 0.82 };

const bodies = new WeakMap<object, CarBody>();
const list: CarBody[] = [];

function bodyOf(source: object, make: () => CarBody): CarBody {
  let body = bodies.get(source);
  if (!body) bodies.set(source, (body = make()));
  return body;
}

function drivableBody(car: VehicleRuntime): CarBody {
  const { state, spec } = car;
  return {
    id: car.id, x: 0, z: 0, yaw: 0, speed: 0, turn: 0, braking: 0, careful: false,
    half: spec.width / 2, front: spec.length / 2, rear: spec.length / 2,
    onHit: (closing) => {
      state.speed *= closing > 6 ? KEEPS.hard : KEEPS.soft;
      // A thud and a slight shake, nothing like driving into a wall.
      state.impact = Math.min(0.3, closing / 30);
      state.sinceImpact = 0;
    },
    onBlocked: () => (state.speed = 0),
  };
}

/** The player on the scooter: light and narrow, so a hit costs it most of its speed. */
const scooterBody = (): CarBody => ({
  id: "scooter", x: 0, z: 0, yaw: 0, speed: 0, turn: 0, braking: 0, careful: false, half: 0.28, front: 0.6, rear: 0.58,
  onHit: () => (scooter.ride.speed *= 0.35),
  onBlocked: () => (scooter.ride.speed = 0),
});

/** Of a car of the traffic, for those who fill in where it is. */
export function trafficBody(v: TrafficVehicle): CarBody {
  const { front, rear } = reachOf(v.shape);
  return {
    id: `traffic-${v.id}`, x: 0, z: 0, yaw: 0, speed: 0, turn: 0, braking: 0, careful: true, half: v.shape.width / 2, front, rear,
    onHit: () => (v.speed *= KEEPS.hard),
    onBlocked: () => (v.speed = 0),
  };
}

export const placeTraffic = (body: CarBody, v: TrafficVehicle): CarBody =>
  Object.assign(body, { x: v.pose.x, z: v.pose.z, yaw: v.pose.yaw, speed: v.speed, turn: Math.tan(v.steer) / v.shape.wheelbase, braking: Math.max(0, -v.accel) });

/** Every car near the player as the pedestrians see it: those one can drive, and the traffic. The list is reused. */
export function streetCars(viewer: Viewer): readonly CarBody[] {
  list.length = 0;
  const isNear = (x: number, z: number) => Math.abs(x - viewer.x) < REACH && Math.abs(z - viewer.z) < REACH;
  for (const car of getVehicleRuntimes()) {
    const { x, z, yaw, speed, yawRate, longAccel } = car.state;
    if (!isNear(x, z)) continue;
    const body = bodyOf(car, () => drivableBody(car));
    // The player may brake now and let go of the pedal the next moment: only half of it is believed.
    Object.assign(body, { x, z, yaw, speed, turn: Math.abs(speed) > 1 ? yawRate / speed : 0, braking: Math.max(0, -longAccel * Math.sign(speed)) * 0.5, horn: car.horn });
    list.push(body);
  }
  if (onScooter() && isNear(scooter.ride.x, scooter.ride.z)) {
    const { x, z, yaw, speed, steer, accel } = scooter.ride;
    list.push(Object.assign(bodyOf(scooter, scooterBody), { x, z, yaw, speed, turn: Math.tan(steer) / WHEELBASE, braking: Math.max(0, -accel) * 0.5 }));
  }
  for (const v of getTraffic()?.simulation.vehicles ?? []) {
    if (!isNear(v.pose.x, v.pose.z)) continue;
    list.push(placeTraffic(bodyOf(v, () => trafficBody(v)), v));
  }
  return list;
}
