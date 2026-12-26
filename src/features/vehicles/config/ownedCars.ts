import { CITY_CAR_ASSETS, isCityCar, type DealerCarCode, type OwnedCarCode } from "@/three/loaders/assetRegistry";
import { SEAT_RECLINE } from "../avatar/driverPose";
import RIGS from "./ownedCarRigs.json";
import { mirrorLamps } from "./lamps";
import { AMG_GT, BMW_M2, BMW_M3_E36, BMW_X5, G_CLASS, MERCEDES_300_SL, type VehicleProfile } from "./profiles";
import { VEHICLES_BY_ASSET, type Vec3, type VehicleSpec } from "./vehicles";

/**
 * The cars sold by the dealerships. Chevrolets are the drivable cars of the city; the other models are bodies with four wheels and a steering wheel
 * that turn (scripts/assets/build-owned-cars.mjs). Their doors are part of the body. Where the driver sits, what the hands hold and how high the
 * roof is were measured in each model by that script.
 */
const PROFILES: Record<DealerCarCode, VehicleProfile> = {
  "bmw-x5": BMW_X5,
  "bmw-m2": BMW_M2,
  "bmw-m3-e36": BMW_M3_E36,
  "mercedes-amg-gt": AMG_GT,
  "mercedes-300-sl": MERCEDES_300_SL,
  "mercedes-g-class": G_CLASS,
};

/** Hips to the top of the head of the seated player (measured on the avatar), and what every radian of recline takes off it, metres. */
const SITTING = 0.814;
const PER_RECLINE = 0.21;
const HEAD_ROOM = 0.035;
const MOST_RECLINE = 0.6;

/** How one sits under a roof: leaning back as in a sports car, and deeper in the seat where that is not enough. */
export function postureUnder(roof: number, seat: number): { hip: number; recline: number } {
  const missing = SITTING + HEAD_ROOM - (roof - seat);
  const recline = Math.min(MOST_RECLINE, SEAT_RECLINE + Math.max(0, missing) / PER_RECLINE);
  return { recline, hip: Math.min(seat, roof - HEAD_ROOM - SITTING + (recline - SEAT_RECLINE) * PER_RECLINE) };
}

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
  const { cabin } = rig;
  const { hip: seat, recline } = postureUnder(cabin.roof, cabin.seat);
  // On the centre line of the steering wheel; whoever leans back moves up a little, so that the arms still reach it.
  const x = cabin.steering.pivot[0]!;
  const hip: Vec3 = [x, seat, cabin.hipZ + (recline - SEAT_RECLINE) * 0.15];
  const pedal: Vec3 = [x, cabin.floor + 0.07, hip[2] + 0.74 + (recline - SEAT_RECLINE) * 0.3];
  const hinge: Vec3 = [width / 2 - 0.06, seat + 0.2, hip[2] + 0.85];
  const doorRear = hip[2] - 0.35;
  const part = (key: keyof typeof wheels) => ({ node: `wheel_${key}`, pivot: wheels[key] });
  return {
    assetId: `car:${code}`,
    code,
    name,
    cockpit: true,
    sealed: true,
    length,
    width,
    height,
    wheelbase,
    wheelRadius: rig.wheelRadius,
    hip,
    recline,
    pedals: { left: [x + 0.11, pedal[1], pedal[2]], right: [x - 0.11, pedal[1], pedal[2]] },
    doorside: [width / 2 + 0.45, 0, doorRear - 0.25],
    door: {
      node: "door", pivot: hinge, openAngle: -0.95, openTime: 0.8, closeTime: 0.5,
      outerHandle: [0.04, seat + 0.4 - hinge[1], doorRear - hinge[2] + 0.22], innerGrip: [-0.15, 0.1, -0.58], pushPoint: [0.02, 0.35, -1.08], brace: [-0.1, 0.3, -0.75],
    },
    steering: { node: "steering", pivot: vec(cabin.steering.pivot), axis: vec(cabin.steering.axis), radius: cabin.steering.radius },
    wheels: { fl: part("fl"), fr: part("fr"), rl: part("rl"), rr: part("rr") },
    // The rig has no lamps: usual places for the size of the car.
    lamps: mirrorLamps({
      head: [[width * 0.36, height * 0.46, length / 2]],
      tail: [[width * 0.37, height * 0.54, -length / 2]],
      reverse: [[width * 0.3, height * 0.5, -length / 2]],
      turn: [[width * 0.42, height * 0.44, length / 2 - 0.08], [width * 0.42, height * 0.52, -length / 2 + 0.04]],
      cabin: [0, height * 0.85, hip[2]],
    }),
    profile: PROFILES[code],
  };
}
