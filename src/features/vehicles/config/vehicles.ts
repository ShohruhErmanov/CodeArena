import { EXTERNAL_ASSETS_BY_ID, type ExternalAsset } from "@/three/loaders/externalAssets";
import { mirrorLamps, type LampSides, type VehicleLamps } from "./lamps";
import {
  CAPTIVA_TUNING,
  COBALT_TUNING,
  DAMAS_TUNING,
  EQUINOX_TUNING,
  GENTRA_TUNING,
  MALIBU_TUNING,
  MONZA_TUNING,
  ONIX_TUNING,
  TAHOE_TUNING,
  TRACKER_TUNING,
  TRAVERSE_TUNING,
  type VehicleTuning,
} from "./tuning";

export type { VehicleTuning } from "./tuning";

/**
 * Drivable cars. Geometry anchors (wheel, door and steering pivots, wheel radius, seat and floor heights) come
 * from the asset's `rig` in external-assets.json, measured by scripts/blender/prepare_vehicle.py; this file adds
 * what the model cannot say: where a person sits in it, how it handles, and what it offers.
 *
 * Car frame (metres): three.js axes in the model's own space. Front +Z, the driver's side (the car's left) +X,
 * up +Y, origin at the bottom centre. A car with heading `yaw` faces (sin yaw, 0, cos yaw) in the world.
 */
export type Vec3 = readonly [number, number, number];

export type VehicleCode = "gentra" | "malibu" | "tahoe" | "traverse" | "equinox" | "onix" | "cobalt" | "damas" | "captiva" | "tracker" | "monza";

export interface VehicleSpec {
  /** Registry id of the model: external-assets.json, or `car:<code>` in assetRegistry.ts for a car of a dealership. */
  assetId: string;
  /** Short stable code and display name. */
<<<<<<< HEAD
  code: string;
=======
  code: VehicleCode;
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
  name: string;
  /** False when the model has no cabin to look out of (the Gentra is one closed shell). */
  cockpit: boolean;
  /** True when the doors are part of the body: the driver disappears into the car instead of opening one. */
  sealed?: boolean;
  /** Footprint for collisions: length and width (m), from the measured size. */
  length: number;
  width: number;
  /** Height of the body (m): what a camera and a collider reckon with. */
  height: number;
  wheelbase: number;
  wheelRadius: number;
  /** Where the driver's hips sit, and the pedals the feet rest on (car frame). */
  hip: Vec3;
  pedals: { left: Vec3; right: Vec3 };
  /** Where the driver stands outside to get in and out: behind the door's rear edge, clear of its swing (car frame). */
  doorside: Vec3;
  /**
   * Driver's door: hinge pivot, opening angle (radians about +Y, negative swings out), and the two places a hand
   * holds it, in the door's own frame relative to the hinge with the door closed. `brace` is the top of the door
   * panel, where the left hand steadies the body on the way into the seat and out of it.
   */
  door: { node: string; pivot: Vec3; openAngle: number; openTime: number; closeTime: number; outerHandle: Vec3; innerGrip: Vec3; pushPoint: Vec3; brace: Vec3 };
  steering: { node: string | null; pivot: Vec3; axis: Vec3; radius: number };
  wheels: Record<"fl" | "fr" | "rl" | "rr", { node: string; pivot: Vec3 }>;
  /** Where its lamps are (car frame), for the glow and the headlight beam. */
  lamps: VehicleLamps;
  tuning: VehicleTuning;
}

type Rig = NonNullable<ExternalAsset["rig"]>;

function part(rig: Rig, key: string) {
  const p = rig.parts[key];
  if (!p) throw new Error(`vehicle rig is missing ${key}`);
  return p;
}

const vec = (v: readonly number[] | undefined, fallback: Vec3): Vec3 => (v && v.length === 3 ? [v[0]!, v[1]!, v[2]!] : fallback);

/** Builds a spec from the registry entry; returns null when the asset is missing or has no rig (not drivable). */
function fromRig(
  assetId: string,
  code: VehicleSpec["code"],
  name: string,
  extra: {
    cockpit: boolean;
    hipForward: number;
    hipAboveSeat: number;
    seatHeight?: number;
    floorHeight?: number;
    steering?: { pivot: Vec3; axis: Vec3; radius: number };
    /** The door's outer handle (car frame), read off the model; a sedan's usual place when not given. */
    handle?: Vec3;
    /** Hips to pedals along the car, metres. */
    legRoom?: number;
    lamps: LampSides;
    tuning: VehicleTuning;
  },
): VehicleSpec | null {
  const asset = EXTERNAL_ASSETS_BY_ID.get(assetId);
  const rig = asset?.rig;
  if (!asset?.optimized || !rig) return null;
  const fl = part(rig, "wheel_fl");
  const fr = part(rig, "wheel_fr");
  const rl = part(rig, "wheel_rl");
  const rr = part(rig, "wheel_rr");
  const door = part(rig, "door");
  const steer = rig.parts.steering;
  const size = asset.optimized.size;
  const seat = extra.seatHeight ?? rig.probes.seat?.z ?? 0.5;
  const floor = extra.floorHeight ?? rig.probes.floor?.z ?? 0.3;
  // The driver sits on the steering wheel's centre line.
  const steering = steer
    ? { pivot: vec(steer.pivot, [0.38, 0.88, 0.6]), axis: vec(steer.axis, [0, 0.33, -0.94]), radius: (steer.diameter ?? 0.38) / 2 }
    : extra.steering!;
  const x = steering.pivot[0];
  const hip: Vec3 = [x, seat + extra.hipAboveSeat, steering.pivot[2] - extra.hipForward];
  const doorPivot = vec(door.pivot, [0.9, 0.7, 0.9]);
  const doorRear = door.min ? door.min[2]! : doorPivot[2] - 1.2;
  const doorOuter = door.max ? door.max[0]! : doorPivot[0] + 0.2;
  const doorInner = door.min ? door.min[0]! : doorPivot[0] - 0.25;
  const handle: Vec3 = extra.handle ?? [doorOuter - 0.02, 0.95, doorRear + 0.22];
  const pedalZ = hip[2] + (extra.legRoom ?? 0.74);
  return {
    assetId,
    code,
    name,
    cockpit: extra.cockpit,
    length: size.depth,
    width: size.width,
    height: size.height,
    wheelbase: (fl.pivot[2]! + fr.pivot[2]!) / 2 - (rl.pivot[2]! + rr.pivot[2]!) / 2,
    wheelRadius: fl.radius ?? 0.33,
    hip,
    pedals: { left: [x + 0.11, floor + 0.07, pedalZ], right: [x - 0.11, floor + 0.07, pedalZ] },
    doorside: [doorPivot[0] + 0.45, 0, doorRear - 0.25],
    door: {
      node: door.node,
      pivot: doorPivot,
      openAngle: -0.95,
      openTime: 0.8,
      closeTime: 0.5,
      // Outer handle near the rear edge at belt height; inner pull grip in the armrest, mid-door, a hand lower.
      outerHandle: [handle[0] - doorPivot[0], handle[1] - doorPivot[1], handle[2] - doorPivot[2]],
      innerGrip: [Math.max(doorInner - doorPivot[0] + 0.12, -0.2), handle[1] - 0.15 - doorPivot[1], (doorRear - doorPivot[2]) * 0.48],
      // Where a hand pushes the door shut from outside: the window frame's rear upper corner, at shoulder height.
      pushPoint: [doorOuter - doorPivot[0] - 0.04, handle[1] + 0.25 - doorPivot[1], doorRear - doorPivot[2] + 0.12],
      brace: [doorInner - doorPivot[0] + 0.1, handle[1] + 0.08 - doorPivot[1], (doorRear - doorPivot[2]) * 0.62],
    },
    steering: { node: steer?.node ?? null, ...steering },
    wheels: {
      fl: { node: fl.node, pivot: vec(fl.pivot, [0.77, 0.33, 1.4]) },
      fr: { node: fr.node, pivot: vec(fr.pivot, [-0.77, 0.33, 1.4]) },
      rl: { node: rl.node, pivot: vec(rl.pivot, [0.77, 0.33, -1.4]) },
      rr: { node: rr.node, pivot: vec(rr.pivot, [-0.77, 0.33, -1.4]) },
    },
    lamps: mirrorLamps(extra.lamps),
    tuning: extra.tuning,
  };
}

<<<<<<< HEAD
/** A compact 1.6 l sedan: lively at low speed, modest top speed. */
const GENTRA_TUNING: VehicleTuning = {
  maxSpeed: 30,
  maxReverse: 6,
  acceleration: 4.2,
  reverseAcceleration: 2.6,
  brake: 9,
  handbrake: 7,
  rolling: 0.35,
  drag: 0.0028,
  maxSteer: 0.6,
  grip: 7,
  steerRate: 2.4,
  steerReturn: 3.2,
  understeer: 0.0016,
  yawResponse: 6.5,
  steeringRatio: 14,
  pitchPerG: 0.008,
  rollPerG: 0.009,
};

/** A longer, heavier mid-size sedan: more pull, softer steering, slightly wider turning circle. */
export const MALIBU_TUNING: VehicleTuning = {
  maxSpeed: 34,
  maxReverse: 6,
  acceleration: 4.8,
  reverseAcceleration: 2.8,
  brake: 9.5,
  handbrake: 7,
  rolling: 0.3,
  drag: 0.0025,
  maxSteer: 0.55,
  grip: 6.8,
  steerRate: 2.2,
  steerReturn: 3,
  understeer: 0.0019,
  yawResponse: 5.5,
  steeringRatio: 15,
  pitchPerG: 0.007,
  rollPerG: 0.008,
};

=======
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
export const VEHICLES: readonly VehicleSpec[] = [
  fromRig("midnight-black-chevrolet-gentra-in-a-sho-c2ada6", "gentra", "Gentra", {
    // One closed AI-made shell: no seat or steering wheel to measure, so typical sedan values stand in.
    cockpit: false,
    hipForward: 0.42,
    hipAboveSeat: 0,
    seatHeight: 0.5,
    floorHeight: 0.3,
    steering: { pivot: [0.37, 0.88, 0.5], axis: [0, 0.33, -0.944], radius: 0.18 },
    lamps: { head: [[0.68, 0.68, 2.06]], tail: [[0.66, 0.88, -2.16]], reverse: [[0.6, 0.8, -2.2]], turn: [[0.78, 0.68, 1.95], [0.74, 0.88, -2.1]], cabin: [0, 1.36, 0.2] },
    tuning: GENTRA_TUNING,
  }),
  fromRig("2019-chevrolet-malibu-premier-507a77", "malibu", "Malibu", {
    cockpit: true,
    // Measured: cushion 0.533 m, inner roof 1.43 m above the seat; the avatar's head top is 0.873 m above its hips,
    // so the hips sit on the cushion and the back reclines (driverPose) to keep the head 6 cm under the roof.
    hipForward: 0.42,
    hipAboveSeat: 0,
    lamps: { head: [[0.7, 0.7, 2.24]], tail: [[0.72, 0.92, -2.3]], reverse: [[0.5, 0.88, -2.42]], turn: [[0.82, 0.68, 2.08], [0.8, 0.9, -2.2]], cabin: [0, 1.32, 0.15] },
    tuning: MALIBU_TUNING,
  }),
  // The cars below: seat and floor heights read off columns through each cabin at the driver's place (a single probe
  // often meets an armrest or the dashboard), handle and lamps from the parts' own bounds. docs/vehicles/BLENDER_PREPARATION.md.
  fromRig("chevrolet-tahoe-1dd788", "tahoe", "Tahoe", {
    cockpit: true,
    hipForward: 0.42,
    hipAboveSeat: 0.05,
    seatHeight: 0.85,
    floorHeight: 0.58,
    handle: [1.0, 1.06, 0.02],
    lamps: { head: [[0.77, 0.94, 2.42]], tail: [[0.91, 1.16, -2.42]], centreBrake: [0, 1.77, -2.25], reverse: [[0.89, 1.0, -2.42]], turn: [[0.92, 0.94, 2.3], [0.93, 1.25, -2.38]], cabin: [0, 1.72, 0.2] },
    tuning: TAHOE_TUNING,
  }),
  fromRig("2025-chevrolet-traverse-lt-da39e6", "traverse", "Traverse", {
    cockpit: true,
    hipForward: 0.42,
    hipAboveSeat: 0.03,
    seatHeight: 0.76,
    floorHeight: 0.47,
    handle: [0.99, 1.09, 0.17],
    lamps: { head: [[0.71, 0.95, 2.4]], tail: [[0.69, 1.19, -2.5]], centreBrake: [0, 1.68, -2.32], reverse: [[0.66, 0.72, -2.56]], turn: [[0.99, 0.74, 2.06], [0.88, 1.05, -2.4], [1.13, 1.3, 0.84]], cabin: [0, 1.62, 0.2] },
    tuning: TRAVERSE_TUNING,
  }),
  fromRig("chevrolet-equinox-rs-5ce094", "equinox", "Equinox RS", {
    cockpit: true,
    hipForward: 0.42,
    hipAboveSeat: 0,
    seatHeight: 0.75,
    floorHeight: 0.48,
    handle: [0.92, 1.04, -0.01],
    lamps: { head: [[0.68, 0.88, 2.04]], tail: [[0.68, 1.12, -2.2]], centreBrake: [0, 1.56, -1.99], reverse: [[0.6, 1.05, -2.24]], turn: [[0.9, 0.63, 1.77], [0.79, 1.1, -2.1]], cabin: [0, 1.52, 0.15] },
    tuning: EQUINOX_TUNING,
  }),
  fromRig("chevrolet-onix-bfd798", "onix", "Onix", {
    cockpit: true,
    hipForward: 0.42,
    hipAboveSeat: 0.02,
    seatHeight: 0.46,
    floorHeight: 0.27,
    handle: [0.86, 0.91, 0.04],
    lamps: { head: [[0.64, 0.7, 2.0]], tail: [[0.6, 0.95, -2.12]], centreBrake: [0, 1.15, -1.72], reverse: [[0.45, 0.93, -2.17]], turn: [[0.72, 0.65, 1.95], [0.72, 0.95, -2.02]], cabin: [0, 1.32, 0.1] },
    tuning: ONIX_TUNING,
  }),
  fromRig("chevrolet-cobalt-ltz-2014-f91cbe", "cobalt", "Cobalt", {
    cockpit: true,
    hipForward: 0.42,
    hipAboveSeat: 0.03,
    seatHeight: 0.4,
    floorHeight: 0.21,
    handle: [0.82, 0.84, 0.03],
    lamps: { head: [[0.67, 0.66, 2.0]], tail: [[0.68, 0.8, -2.15]], centreBrake: [0, 1.11, -1.67], reverse: [[0.67, 0.87, -2.13]], turn: [[0.76, 0.66, 1.9], [0.74, 0.95, -2.1]], cabin: [0, 1.3, 0.25] },
    tuning: COBALT_TUNING,
  }),
  fromRig("chevrolet-damas-70f855", "damas", "Damas", {
    cockpit: true,
    // The driver sits upright over the front axle: a flatter steering wheel and pedals close by.
    hipForward: 0.42,
    hipAboveSeat: 0.03,
    seatHeight: 0.8,
    floorHeight: 0.38,
    legRoom: 0.6,
    handle: [0.71, 1.05, 0.52],
    lamps: { head: [[0.49, 0.88, 1.64]], tail: [[0.65, 0.91, -1.72]], reverse: [[0.64, 0.8, -1.73]], turn: [[0.55, 0.56, 1.75], [0.65, 0.98, -1.72], [0.67, 1.42, 0.33]], cabin: [0, 1.72, 0.4] },
    tuning: DAMAS_TUNING,
  }),
  // The last four are CC BY-NC-SA, kept by the owner's recorded exception (external-assets.json): non-commercial use only.
  fromRig("2024-chevrolet-captiva-premier-xl-e951a6", "captiva", "Captiva", {
    cockpit: true,
    hipForward: 0.42,
    hipAboveSeat: 0.02,
    seatHeight: 0.7,
    floorHeight: 0.36,
    handle: [0.9, 1.11, 0.06],
    lamps: { head: [[0.65, 0.99, 2.1]], tail: [[0.58, 1.16, -2.24]], centreBrake: [0, 1.58, -1.93], reverse: [[0.7, 0.56, -2.26]], turn: [[0.78, 1.01, 1.86], [0.75, 1.17, -2.08], [1.05, 1.26, 0.83]], cabin: [0, 1.6, 0.15] },
    tuning: CAPTIVA_TUNING,
  }),
  fromRig("2022-chevrolet-tracker-rs-335t-43e737", "tracker", "Tracker RS", {
    cockpit: true,
    hipForward: 0.42,
    hipAboveSeat: 0,
    seatHeight: 0.59,
    floorHeight: 0.29,
    handle: [0.88, 1.02, 0],
    lamps: { head: [[0.67, 0.8, 1.98]], tail: [[0.6, 1.13, -2.04]], centreBrake: [0, 1.46, -1.9], reverse: [[0.62, 1.06, -2.06]], turn: [[0.8, 0.83, 1.8], [0.74, 1.12, -1.94], [1.04, 1.19, 0.64]], cabin: [0, 1.46, 0.1] },
    tuning: TRACKER_TUNING,
  }),
  fromRig("2023-chevrolet-monza-dfda86", "monza", "Monza", {
    cockpit: true,
    hipForward: 0.42,
    // The cushion is at 0.495 m under a 1.38 m roof lining: the hips press into it a little.
    hipAboveSeat: -0.015,
    seatHeight: 0.495,
    floorHeight: 0.27,
    handle: [0.89, 0.87, -0.03],
    lamps: { head: [[0.62, 0.74, 2.15]], tail: [[0.6, 0.92, -2.24]], centreBrake: [0, 1.37, -1.3], reverse: [[0.5, 0.88, -2.26]], turn: [[0.77, 0.75, 1.94], [0.72, 0.9, -2.14], [0.95, 1.05, 0.74]], cabin: [0, 1.33, 0.1] },
    tuning: MONZA_TUNING,
  }),
].filter((v): v is VehicleSpec => v !== null);

export const VEHICLES_BY_ASSET: ReadonlyMap<string, VehicleSpec> = new Map(VEHICLES.map((v) => [v.assetId, v]));

/** Assets drawn and collided by the vehicle system instead of the static external placements. */
export function isDrivableAsset(assetId: string): boolean {
  return VEHICLES_BY_ASSET.has(assetId);
}
