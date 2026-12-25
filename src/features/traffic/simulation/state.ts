import type { Turn } from "../types";

export type DrivingState =
  | "SPAWNING"
  | "DRIVING"
  | "APPROACHING_INTERSECTION"
  | "APPROACHING_TRAFFIC_LIGHT"
  | "WAITING_AT_RED"
  | "WAITING_IN_QUEUE"
  | "PREPARING_TO_TURN"
  | "TURNING_LEFT"
  | "TURNING_RIGHT"
  | "DRIVING_STRAIGHT"
  | "YIELDING_TO_PEDESTRIAN"
  | "FOLLOWING_VEHICLE"
  | "EMERGENCY_BRAKING"
  | "DESPAWNING";

/** Why a driver may not go on, if so. */
export type Hold = "signal" | "people" | "exit" | "right-of-way" | "junction" | "parked-car" | "obstacle" | "vehicle" | null;

/** What a driver sees; everything the state depends on. */
export interface DriverFacts {
  /** Seconds since the vehicle appeared. */
  age: number;
  leaving: boolean;
  speed: number;
  /** Current acceleration, m/s², and what counts as an emergency stop. */
  accel: number;
  emergency: number;
  hold: Hold;
  /** Turn being driven through a junction, or null on the road. */
  turning: Turn | null;
  /** Next junction, if near enough to matter. */
  junction: { signals: boolean; turn: Turn; distance: number } | null;
  /** Metres to the vehicle in front, if it matters. */
  leader: number | null;
}

const STILL = 0.4;
const PREPARE = 28;

/** The state follows from the facts alone, so the same situation always gives the same state. */
export function drivingState(f: DriverFacts): DrivingState {
  if (f.leaving) return "DESPAWNING";
  if (f.age < 0.5) return "SPAWNING";
  if (f.accel <= -f.emergency && f.speed > 1) return "EMERGENCY_BRAKING";
  if (f.hold === "people") return "YIELDING_TO_PEDESTRIAN";
  if (f.turning) return f.turning === "left" ? "TURNING_LEFT" : f.turning === "right" ? "TURNING_RIGHT" : "DRIVING_STRAIGHT";
  if (f.speed < STILL) {
    if (f.hold === "signal") return "WAITING_AT_RED";
    if (f.hold) return "WAITING_IN_QUEUE";
  }
  if (f.hold === "vehicle") return "FOLLOWING_VEHICLE";
  if (f.junction) {
    if (f.junction.turn !== "straight" && f.junction.distance < PREPARE) return "PREPARING_TO_TURN";
    return f.junction.signals ? "APPROACHING_TRAFFIC_LIGHT" : "APPROACHING_INTERSECTION";
  }
  return "DRIVING";
}
