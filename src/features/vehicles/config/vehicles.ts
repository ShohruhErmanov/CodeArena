import { EXTERNAL_ASSETS_BY_ID, type ExternalAsset } from "@/three/loaders/externalAssets";

/**
 * Drivable cars. Geometry anchors (wheel, door and steering pivots, wheel radius, seat and floor heights) come
 * from the asset's `rig` in external-assets.json, measured by scripts/blender/prepare_vehicle.py; this file adds
 * what the model cannot say: where a person sits in it, how it handles, and what it offers.
 *
 * Car frame (metres): three.js axes in the model's own space. Front +Z, the driver's side (the car's left) +X,
 * up +Y, origin at the bottom centre. A car with heading `yaw` faces (sin yaw, 0, cos yaw) in the world.
 */
export type Vec3 = readonly [number, number, number];

export interface VehicleTuning {
  /** Top speed forward and in reverse, m/s. */
  maxSpeed: number;
  maxReverse: number;
  /** Engine pull at standstill (m/s²); it fades toward top speed. */
  acceleration: number;
  reverseAcceleration: number;
  /** Service brake and handbrake deceleration, m/s². */
  brake: number;
  handbrake: number;
  /** Rolling resistance (m/s²) and air drag (1/m) when coasting. */
  rolling: number;
  drag: number;
  /** Front wheel angle at full lock, radians; less at speed (see grip). */
  maxSteer: number;
  /** Most lateral acceleration the tyres hold, m/s² (about 0.7 g on dry asphalt for an ordinary sedan). */
  grip: number;
  /** Steering speed toward the input and back to centre, rad/s. */
  steerRate: number;
  steerReturn: number;
  /** Steering-wheel turns per radian of front-wheel angle. */
  steeringRatio: number;
  /** Body response: pitch per m/s² of acceleration, roll per m/s² of lateral acceleration (radians; 3–4° at the grip limit). */
  pitchPerG: number;
  rollPerG: number;
}

export interface VehicleSpec {
  /** Registry id of the model (src/three/loaders/external-assets.json). */
  assetId: string;
  /** Short stable code and display name. */
  code: "gentra" | "malibu";
  name: string;
  /** False when the model has no cabin to look out of (the Gentra is one closed shell). */
  cockpit: boolean;
  /** Footprint for collisions: length and width (m), from the measured size. */
  length: number;
  width: number;
  wheelbase: number;
  wheelRadius: number;
  /** Where the driver's hips sit, and the pedals the feet rest on (car frame). */
  hip: Vec3;
  pedals: { left: Vec3; right: Vec3 };
  /** Where the driver stands outside to get in and out, beside the opened door (car frame, ground level). */
  doorside: Vec3;
  /** The outer door handle the driver reaches for. */
  handle: Vec3;
  door: { node: string; pivot: Vec3; openAngle: number; openTime: number; closeTime: number };
  steering: { node: string | null; pivot: Vec3; axis: Vec3; radius: number };
  wheels: Record<"fl" | "fr" | "rl" | "rr", { node: string; pivot: Vec3 }>;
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
  return {
    assetId,
    code,
    name,
    cockpit: extra.cockpit,
    length: size.depth,
    width: size.width,
    wheelbase: (fl.pivot[2]! + fr.pivot[2]!) / 2 - (rl.pivot[2]! + rr.pivot[2]!) / 2,
    wheelRadius: fl.radius ?? 0.33,
    hip,
    pedals: { left: [x + 0.11, floor + 0.07, hip[2] + 0.74], right: [x - 0.11, floor + 0.07, hip[2] + 0.74] },
    doorside: [doorPivot[0] + 0.42, 0, (hip[2] + doorRear) / 2],
    handle: [doorPivot[0] + 0.16, 0.95, doorRear + 0.2],
    door: { node: door.node, pivot: doorPivot, openAngle: -1.08, openTime: 0.8, closeTime: 0.7 },
    steering: { node: steer?.node ?? null, ...steering },
    wheels: {
      fl: { node: fl.node, pivot: vec(fl.pivot, [0.77, 0.33, 1.4]) },
      fr: { node: fr.node, pivot: vec(fr.pivot, [-0.77, 0.33, 1.4]) },
      rl: { node: rl.node, pivot: vec(rl.pivot, [0.77, 0.33, -1.4]) },
      rr: { node: rr.node, pivot: vec(rr.pivot, [-0.77, 0.33, -1.4]) },
    },
    tuning: extra.tuning,
  };
}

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
  steeringRatio: 14,
  pitchPerG: 0.008,
  rollPerG: 0.009,
};

/** A longer, heavier mid-size sedan: more pull, softer steering, slightly wider turning circle. */
const MALIBU_TUNING: VehicleTuning = {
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
  steeringRatio: 15,
  pitchPerG: 0.007,
  rollPerG: 0.008,
};

export const VEHICLES: readonly VehicleSpec[] = [
  fromRig("midnight-black-chevrolet-gentra-in-a-sho-c2ada6", "gentra", "Gentra", {
    // One closed AI-made shell: no seat or steering wheel to measure, so typical sedan values stand in.
    cockpit: false,
    hipForward: 0.55,
    hipAboveSeat: 0.08,
    seatHeight: 0.52,
    floorHeight: 0.3,
    steering: { pivot: [0.37, 0.88, 0.5], axis: [0, 0.33, -0.944], radius: 0.18 },
    tuning: GENTRA_TUNING,
  }),
  fromRig("2019-chevrolet-malibu-premier-507a77", "malibu", "Malibu", {
    cockpit: true,
    hipForward: 0.55,
    hipAboveSeat: 0.08,
    tuning: MALIBU_TUNING,
  }),
].filter((v): v is VehicleSpec => v !== null);

export const VEHICLES_BY_ASSET: ReadonlyMap<string, VehicleSpec> = new Map(VEHICLES.map((v) => [v.assetId, v]));

/** Assets drawn and collided by the vehicle system instead of the static external placements. */
export function isDrivableAsset(assetId: string): boolean {
  return VEHICLES_BY_ASSET.has(assetId);
}
