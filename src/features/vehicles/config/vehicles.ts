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
  /** Understeer gradient (s²/m²): the turn asked by the wheels shrinks by 1 / (1 + K·v²) at speed. */
  understeer: number;
  /** How fast the heading follows the steering (1/s): the car's yaw inertia. */
  yawResponse: number;
  /** Steering-wheel turns per radian of front-wheel angle. */
  steeringRatio: number;
  /** Body response: pitch per m/s² of acceleration, roll per m/s² of lateral acceleration (radians; 3–4° at the grip limit). */
  pitchPerG: number;
  rollPerG: number;
}

export interface VehicleSpec {
  /** Registry id of the model: external-assets.json, or `car:<code>` in assetRegistry.ts for a car of a dealership. */
  assetId: string;
  /** Short stable code and display name. */
  code: string;
  name: string;
  /** False when the model has no cabin to look out of (the Gentra is one closed shell). */
  cockpit: boolean;
  /** True when the doors are part of the body: the driver disappears into the car instead of opening one. */
  sealed?: boolean;
  /** Footprint for collisions: length and width (m), from the measured size. */
  length: number;
  width: number;
  wheelbase: number;
  wheelRadius: number;
  /** Where the driver's hips sit, and the pedals the feet rest on (car frame). */
  hip: Vec3;
  pedals: { left: Vec3; right: Vec3 };
  /** Where the driver stands outside to get in and out: behind the door's rear edge, clear of its swing (car frame). */
  doorside: Vec3;
  /**
   * Driver's door: hinge pivot, opening angle (radians about +Y, negative swings out), and the two places a hand
   * holds it, in the door's own frame relative to the hinge with the door closed.
   */
  door: { node: string; pivot: Vec3; openAngle: number; openTime: number; closeTime: number; outerHandle: Vec3; innerGrip: Vec3; pushPoint: Vec3 };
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
  const doorOuter = door.max ? door.max[0]! : doorPivot[0] + 0.2;
  const doorInner = door.min ? door.min[0]! : doorPivot[0] - 0.25;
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
    doorside: [doorPivot[0] + 0.45, 0, doorRear - 0.25],
    door: {
      node: door.node,
      pivot: doorPivot,
      openAngle: -0.95,
      openTime: 0.8,
      closeTime: 0.5,
      // Outer handle near the rear edge at belt height; inner pull grip in the armrest, mid-door.
      outerHandle: [doorOuter - doorPivot[0] - 0.02, 0.95 - doorPivot[1], doorRear - doorPivot[2] + 0.22],
      innerGrip: [Math.max(doorInner - doorPivot[0] + 0.12, -0.2), 0.8 - doorPivot[1], (doorRear - doorPivot[2]) * 0.48],
      // Where a hand pushes the door shut from outside: the window frame's rear upper corner, at shoulder height.
      pushPoint: [doorOuter - doorPivot[0] - 0.04, 1.2 - doorPivot[1], doorRear - doorPivot[2] + 0.12],
    },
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

export const VEHICLES: readonly VehicleSpec[] = [
  fromRig("midnight-black-chevrolet-gentra-in-a-sho-c2ada6", "gentra", "Gentra", {
    // One closed AI-made shell: no seat or steering wheel to measure, so typical sedan values stand in.
    cockpit: false,
    hipForward: 0.42,
    hipAboveSeat: 0,
    seatHeight: 0.5,
    floorHeight: 0.3,
    steering: { pivot: [0.37, 0.88, 0.5], axis: [0, 0.33, -0.944], radius: 0.18 },
    tuning: GENTRA_TUNING,
  }),
  fromRig("2019-chevrolet-malibu-premier-507a77", "malibu", "Malibu", {
    cockpit: true,
    // Measured: cushion 0.533 m, inner roof 1.43 m above the seat; the avatar's head top is 0.873 m above its hips,
    // so the hips sit on the cushion and the back reclines (driverPose) to keep the head 6 cm under the roof.
    hipForward: 0.42,
    hipAboveSeat: 0,
    tuning: MALIBU_TUNING,
  }),
].filter((v): v is VehicleSpec => v !== null);

export const VEHICLES_BY_ASSET: ReadonlyMap<string, VehicleSpec> = new Map(VEHICLES.map((v) => [v.assetId, v]));

/** Assets drawn and collided by the vehicle system instead of the static external placements. */
export function isDrivableAsset(assetId: string): boolean {
  return VEHICLES_BY_ASSET.has(assetId);
}
