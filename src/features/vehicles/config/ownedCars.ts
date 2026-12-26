import { CITY_CAR_ASSETS, isCityCar, type DealerCarCode, type OwnedCarCode } from "@/three/loaders/assetRegistry";
import RIGS from "./ownedCarRigs.json";
import { mirrorLamps } from "./lamps";
<<<<<<< HEAD
import { MALIBU_TUNING } from "./tuning";
import { VEHICLES_BY_ASSET, type Vec3, type VehicleSpec, type VehicleTuning } from "./vehicles";
=======
import { AMG_GT, BMW_M2, BMW_M3_E36, BMW_X5, G_CLASS, MERCEDES_300_SL, type VehicleProfile } from "./profiles";
import type { Vec3, VehicleSpec } from "./vehicles";
>>>>>>> 7c98d430a72d788d1d898d4fa1f23f8cfccc2884

/**
 * The cars sold by the dealerships. Chevrolets are the drivable cars of the city; the other models are bodies with four wheels that turn (scripts/assets/build-owned-cars.mjs);
 * doors and cabin are part of the body, so the driver's place is worked out from the size of the car.
 */
interface Character {
  /** Middle of the driver's hips, as a share of the wheelbase behind its middle. */
  seatBack: number;
  profile: VehicleProfile;
}
<<<<<<< HEAD
const CHARACTER: Record<DealerCarCode, Character> = {
  "bmw-x5": { seatBack: 0.02, tuning: { maxSpeed: 38, acceleration: 5.6, brake: 10, rollPerG: 0.01 } },
  "bmw-m2": { seatBack: 0.1, tuning: { maxSpeed: 43, acceleration: 7.2, brake: 11.5, grip: 8.6, steerRate: 2.6, yawResponse: 7.5, rollPerG: 0.005 } },
  "bmw-m3-e36": { seatBack: 0.08, tuning: { maxSpeed: 39, acceleration: 6, brake: 10.5, grip: 7.8, steerRate: 2.5, yawResponse: 7, rollPerG: 0.007 } },
  "mercedes-amg-gt": { seatBack: 0.24, tuning: { maxSpeed: 46, acceleration: 8, brake: 12, grip: 9, steerRate: 2.6, yawResponse: 7.5, rollPerG: 0.004 } },
  "mercedes-300-sl": { seatBack: 0.2, tuning: { maxSpeed: 36, acceleration: 4.9, brake: 8, grip: 6.4, understeer: 0.0022 } },
  "mercedes-g-class": { seatBack: 0, tuning: { maxSpeed: 34, acceleration: 5.4, brake: 9.5, grip: 6.4, yawResponse: 5, pitchPerG: 0.009, rollPerG: 0.012 } },
=======
const CHARACTER: Record<OwnedCarCode, Character> = {
  "bmw-x5": { seatBack: 0.02, profile: BMW_X5 },
  "bmw-m2": { seatBack: 0.1, profile: BMW_M2 },
  "bmw-m3-e36": { seatBack: 0.08, profile: BMW_M3_E36 },
  "mercedes-amg-gt": { seatBack: 0.24, profile: AMG_GT },
  "mercedes-300-sl": { seatBack: 0.2, profile: MERCEDES_300_SL },
  "mercedes-g-class": { seatBack: 0, profile: G_CLASS },
>>>>>>> 7c98d430a72d788d1d898d4fa1f23f8cfccc2884
};

const HEAD_ROOM = 0.95;
const vec = (v: readonly number[]): Vec3 => [v[0]!, v[1]!, v[2]!];

export function ownedCarSpec(code: OwnedCarCode, name: string): VehicleSpec {
  if (!isCityCar(code)) return sealedCarSpec(code, name);
  // The same car as the one in the streets, with its doors, cabin and lamps.
  const spec = VEHICLES_BY_ASSET.get(CITY_CAR_ASSETS[code]);
  if (!spec) throw new Error(`${code} has no drivable model`);
  return { ...spec, name };
}

function sealedCarSpec(code: DealerCarCode, name: string): VehicleSpec {
  const rig = RIGS[code];
  const [width, height, length] = vec(rig.size);
  const wheels = { fl: vec(rig.wheels.fl), fr: vec(rig.wheels.fr), rl: vec(rig.wheels.rl), rr: vec(rig.wheels.rr) };
  const wheelbase = wheels.fl[2] - wheels.rl[2];
  const { seatBack, profile } = CHARACTER[code];
  const x = width * 0.2;
  // Head under the roof, and never higher than a person would sit.
  const seat = Math.min(height - HEAD_ROOM, height * 0.47);
  const hip: Vec3 = [x, seat, (wheels.fl[2] + wheels.rl[2]) / 2 - wheelbase * seatBack];
  const hinge: Vec3 = [width / 2 - 0.06, seat + 0.2, hip[2] + 0.85];
  const doorRear = hip[2] - 0.35;
  const part = (key: keyof typeof wheels) => ({ node: `wheel_${key}`, pivot: wheels[key] });
  return {
    assetId: `car:${code}`,
    code,
    name,
    cockpit: false,
    sealed: true,
    length,
    width,
    height,
    wheelbase,
    wheelRadius: rig.wheelRadius,
    hip,
    pedals: { left: [x + 0.11, seat - 0.18, hip[2] + 0.74], right: [x - 0.11, seat - 0.18, hip[2] + 0.74] },
    doorside: [width / 2 + 0.45, 0, doorRear - 0.25],
    door: {
      node: "door", pivot: hinge, openAngle: -0.95, openTime: 0.8, closeTime: 0.5,
      outerHandle: [0.04, seat + 0.4 - hinge[1], doorRear - hinge[2] + 0.22], innerGrip: [-0.15, 0.1, -0.58], pushPoint: [0.02, 0.35, -1.08], brace: [-0.1, 0.3, -0.75],
    },
    steering: { node: null, pivot: [x, seat + 0.36, hip[2] + 0.42], axis: [0, 0.33, -0.944], radius: 0.18 },
    wheels: { fl: part("fl"), fr: part("fr"), rl: part("rl"), rr: part("rr") },
    // The rig has no lamps: usual places for the size of the car.
    lamps: mirrorLamps({
      head: [[width * 0.36, height * 0.46, length / 2]],
      tail: [[width * 0.37, height * 0.54, -length / 2]],
      reverse: [[width * 0.3, height * 0.5, -length / 2]],
      turn: [[width * 0.42, height * 0.44, length / 2 - 0.08], [width * 0.42, height * 0.52, -length / 2 + 0.04]],
      cabin: [0, height * 0.85, hip[2]],
    }),
    profile,
  };
}
