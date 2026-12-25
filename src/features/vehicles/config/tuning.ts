/** How each car handles. Numbers are chosen for play from the real cars' size and character, not measured. */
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
  /** Springs and dampers under the body: stiffness (1/s²), damping (1/s) and how far the body may move, metres. */
  suspension: { stiffness: number; damping: number; travel: number };
  /** Automatic gearbox: number of forward gears, and engine speed at idle and at the change up, rpm. */
  gearbox: { gears: number; idle: number; shift: number };
  /** Cylinders of the engine: the pitch of its sound. */
  cylinders: number;
}

/** A compact 1.6 l sedan: lively at low speed, modest top speed. */
export const GENTRA_TUNING: VehicleTuning = {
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
  pitchPerG: 0.0042,
  rollPerG: 0.007,
  suspension: { stiffness: 90, damping: 11, travel: 0.07 },
  gearbox: { gears: 5, idle: 800, shift: 5200 },
  cylinders: 4,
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
  pitchPerG: 0.0038,
  rollPerG: 0.0062,
  suspension: { stiffness: 80, damping: 11, travel: 0.07 },
  gearbox: { gears: 6, idle: 700, shift: 5400 },
  cylinders: 4,
};

/** Cobalt: the Gentra's plainer sister, a little slower and calmer. */
export const COBALT_TUNING: VehicleTuning = { ...GENTRA_TUNING, maxSpeed: 29, acceleration: 3.9, understeer: 0.0018, gearbox: { gears: 6, idle: 800, shift: 5000 } };

/** Onix: light body and a small turbo engine: the liveliest of the sedans. */
export const ONIX_TUNING: VehicleTuning = { ...GENTRA_TUNING, maxSpeed: 32, acceleration: 4.9, grip: 7.2, yawResponse: 7, suspension: { stiffness: 100, damping: 12, travel: 0.06 }, gearbox: { gears: 6, idle: 850, shift: 5000 }, cylinders: 3 };

/** Damas: an 0.8 l van on small wheels: slow, very agile, tall and soft. */
export const DAMAS_TUNING: VehicleTuning = {
  ...GENTRA_TUNING,
  maxSpeed: 23,
  maxReverse: 5,
  acceleration: 2.9,
  reverseAcceleration: 2.1,
  brake: 7.5,
  drag: 0.0045,
  maxSteer: 0.66,
  grip: 5.6,
  understeer: 0.0024,
  yawResponse: 6,
  steeringRatio: 13,
  pitchPerG: 0.0055,
  rollPerG: 0.0098,
  suspension: { stiffness: 75, damping: 9, travel: 0.08 },
  gearbox: { gears: 5, idle: 950, shift: 5200 },
  cylinders: 3,
};

/** Equinox: a compact crossover between the sedans and the big cars. */
export const EQUINOX_TUNING: VehicleTuning = {
  ...MALIBU_TUNING,
  maxSpeed: 32,
  acceleration: 4.5,
  brake: 9,
  drag: 0.0032,
  grip: 6.6,
  understeer: 0.002,
  yawResponse: 5.4,
  pitchPerG: 0.0046,
  rollPerG: 0.0078,
  suspension: { stiffness: 78, damping: 10, travel: 0.09 },
};

/** Captiva: a family crossover with a 1.5 l turbo: calmer than the Equinox, softer springs. */
export const CAPTIVA_TUNING: VehicleTuning = { ...EQUINOX_TUNING, maxSpeed: 31, acceleration: 4.2, understeer: 0.0021, yawResponse: 5.1, rollPerG: 0.0082, suspension: { stiffness: 74, damping: 10, travel: 0.09 } };

/** Tracker RS: a short, light crossover: the nimblest of the tall cars. */
export const TRACKER_TUNING: VehicleTuning = { ...EQUINOX_TUNING, maxSpeed: 32, acceleration: 4.7, maxSteer: 0.59, grip: 6.9, understeer: 0.0018, yawResponse: 6.1, steeringRatio: 14, rollPerG: 0.0072, suspension: { stiffness: 88, damping: 11, travel: 0.08 } };

/** Monza: a low, stable sedan with a small turbo engine. */
export const MONZA_TUNING: VehicleTuning = { ...GENTRA_TUNING, maxSpeed: 32, acceleration: 4.5, grip: 7.1, yawResponse: 6.3, suspension: { stiffness: 95, damping: 11.5, travel: 0.065 }, gearbox: { gears: 6, idle: 800, shift: 5100 } };

/** Traverse: three rows, long wheelbase: strong but unhurried. */
export const TRAVERSE_TUNING: VehicleTuning = {
  ...EQUINOX_TUNING,
  maxSpeed: 33,
  acceleration: 4.7,
  brake: 8.8,
  maxSteer: 0.58,
  understeer: 0.0023,
  yawResponse: 4.6,
  rollPerG: 0.0085,
  suspension: { stiffness: 68, damping: 9.5, travel: 0.1 },
  gearbox: { gears: 8, idle: 650, shift: 5200 },
};

/** Tahoe: a body-on-frame V8: the most pull, the longest stops, the most body movement. */
export const TAHOE_TUNING: VehicleTuning = {
  ...EQUINOX_TUNING,
  maxSpeed: 34,
  acceleration: 5.1,
  brake: 8,
  maxSteer: 0.6,
  drag: 0.0036,
  grip: 5.9,
  understeer: 0.0027,
  yawResponse: 4.1,
  steeringRatio: 16,
  pitchPerG: 0.0058,
  rollPerG: 0.0098,
  suspension: { stiffness: 58, damping: 8, travel: 0.11 },
  gearbox: { gears: 6, idle: 600, shift: 4600 },
  cylinders: 8,
};
