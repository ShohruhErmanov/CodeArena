import { describe, expect, it } from "vitest";
import { drivingState, type DriverFacts } from "./state";

const facts = (over: Partial<DriverFacts>): DriverFacts => ({ age: 10, leaving: false, speed: 8, accel: 0, emergency: 4.5, hold: null, turning: null, junction: null, leader: null, ...over });

describe("driving state", () => {
  it.each([
    ["SPAWNING", { age: 0.2 }],
    ["DRIVING", {}],
    ["APPROACHING_INTERSECTION", { junction: { signals: false, turn: "straight", distance: 20 } }],
    ["APPROACHING_TRAFFIC_LIGHT", { junction: { signals: true, turn: "straight", distance: 20 } }],
    ["PREPARING_TO_TURN", { junction: { signals: true, turn: "left", distance: 20 } }],
    ["WAITING_AT_RED", { speed: 0, hold: "signal" }],
    ["WAITING_IN_QUEUE", { speed: 0, hold: "vehicle" }],
    ["FOLLOWING_VEHICLE", { hold: "vehicle" }],
    ["TURNING_LEFT", { turning: "left" }],
    ["TURNING_RIGHT", { turning: "right" }],
    ["DRIVING_STRAIGHT", { turning: "straight" }],
    ["YIELDING_TO_PEDESTRIAN", { hold: "people", turning: "right" }],
    ["EMERGENCY_BRAKING", { accel: -7, hold: "obstacle" }],
    ["DESPAWNING", { leaving: true, accel: -7 }],
  ] as const)("is %s", (state, over) => expect(drivingState(facts(over as Partial<DriverFacts>))).toBe(state));
});
