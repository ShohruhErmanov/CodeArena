import { COBALT, DAMAS, EQUINOX, ONIX, TRAVERSE, type VehicleProfile } from "@/features/vehicles/config/profiles";
import type { VehicleShape } from "../simulation/vehicle";
import cars from "./trafficCars.json";

/**
 * The cars of the traffic: light copies of five of the city's drivable cars (scripts/assets/build-traffic-cars.mjs).
 * All are CC BY 4.0. To add one, add it to that script and here; the measures come from the model itself.
 */
export type TrafficModel = keyof typeof cars;

export interface TrafficCar extends VehicleShape {
  id: TrafficModel;
  profile: VehicleProfile;
  /** How often it is met. */
  weight: number;
  wheelRadius: number;
  /** Height of the roof. */
  height: number;
  /** From the middle between the axles to the origin of the model, along the car. */
  middle: number;
  /** Wheel hubs in the model: front left, front right, rear left, rear right. */
  pivots: readonly (readonly number[])[];
  /** The steering wheel and the driver's seat in the model: x to the left, height, forward. */
  steering: readonly [number, number, number];
  seat: number;
}

const WEIGHTS: Record<TrafficModel, number> = { Cobalt: 5, Damas: 3, Onix: 4, Equinox: 2, Traverse: 1.4 };
const PROFILES: Record<TrafficModel, VehicleProfile> = { Cobalt: COBALT, Damas: DAMAS, Onix: ONIX, Equinox: EQUINOX, Traverse: TRAVERSE };
/** Middle of the steering wheel, and the height of the cushion (as in vehicles/config/vehicles.ts). */
const PLACES: Record<TrafficModel, { steering: readonly [number, number, number]; seat: number }> = {
  Cobalt: { steering: [0.29, 0.81, 0.68], seat: 0.43 },
  Damas: { steering: [0.33, 1.11, 1.05], seat: 0.83 },
  Onix: { steering: [0.37, 0.9, 0.56], seat: 0.45 },
  Equinox: { steering: [0.33, 1.11, 0.56], seat: 0.75 },
  Traverse: { steering: [0.41, 1.16, 0.6], seat: 0.79 },
};

export const TRAFFIC_CARS: readonly TrafficCar[] = (Object.keys(cars) as TrafficModel[]).map((id) => ({ ...cars[id], ...PLACES[id], id, weight: WEIGHTS[id], profile: PROFILES[id] }));

/** Body colours seen on the streets of Tashkent: mostly white, then greys and black. sRGB. */
export const PAINTS: readonly string[] = ["#eef0f1", "#f2f2ee", "#e6e8ea", "#a9adb1", "#6d7276", "#2a2d31", "#191b1e", "#7a1f1f", "#1f3a5f", "#8f9a8c", "#c9bfae", "#3a4a3f"];
