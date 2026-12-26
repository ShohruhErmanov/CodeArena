/**
 * What the real cars are, as far as it could be found out, in SI units. Sources and the reliability of every number:
 * docs/vehicles/VEHICLE_SPECIFICATION_PROFILES.md. `estimated` names the values nobody published: they follow from the
 * size and kind of the car, or were fitted so that the model reaches a published figure.
 */
export type DriveLayout = "fwd" | "rwd" | "awd";
export type GearboxKind = "automatic" | "dct" | "manual" | "cvt";

export interface EngineProfile {
  cylinders: number;
  litres: number;
  idle: number;
  redline: number;
  /** Peak power (W) and its engine speed; peak torque (Nm) and the speeds between which it is there, rpm. */
  power: number;
  powerRpm: number;
  torque: number;
  torqueRpm: readonly [number, number];
}

export interface VehicleProfile {
  /** The version of the car the numbers belong to. */
  version: string;
  /** With a driver, kg. */
  mass: number;
  /** Height of the centre of mass, metres, and the share of the weight on the front axle. */
  cgHeight: number;
  frontShare: number;
  engine: EngineProfile;
  gearbox: { kind: GearboxKind; ratios: readonly number[]; reverse: number; final: number; /** Seconds a change takes. */ shift: number };
  drive: DriveLayout;
  /** Limited-slip differential at the driven axle. */
  lsd?: boolean;
  /** Drag coefficient times frontal area, m². */
  dragArea: number;
  /** Electronic limit, m/s. */
  limiter?: number;
  /** Peak grip compared with the reference tyre on dry asphalt, sideways as a share of it, inflation (psi) and width (m). */
  tyre: { grip: number; side?: number; pressure: number; width: number };
  /** Deceleration asked for by a fully pressed pedal, m/s², and the share of the front axle without electronic distribution. */
  brakes: { demand: number; front: number };
  /** Road-wheel angle at full lock (rad), steering-wheel angle per road-wheel angle, and how fast hands turn it (rad/s at the road wheel). */
  steering: { lock: number; ratio: number; rate: number };
  /** Natural frequency of the body on its springs (Hz), damping ratio, roll at 1 g (degrees), wheel travel (m). */
  suspension: { frequency: number; damping: number; roll: number; travel: number };
  /**
   * Driving aids the car has. Every car of the game has all three, also the Damas, the M3 E36 and the 300 SL whose originals lack some:
   * without them rear-wheel drive spins round as soon as somebody on a keyboard, who has only full throttle, turns. The player can switch them off.
   */
  aids: { abs: boolean; tcs: boolean; esc: boolean };
  /** Published performance, for the validation report. Seconds, km/h, metres, g. */
  published: { to100?: number; to60mph?: number; top?: number; brake70mph?: number; brake60mph?: number; skidpad?: number };
  estimated: readonly string[];
}

const KW = 1000;
const HP = 745.7;
const PS = 735.5;
const KMH = 1 / 3.6;
const DRIVER = 75;

const ALL_AIDS = { abs: true, tcs: true, esc: true };
const GM_6T30 = [4.449, 2.908, 1.893, 1.446, 1, 0.742];
const ZF_8HP = [5.25, 3.36, 2.172, 1.72, 1.316, 1, 0.822, 0.64];
const GM_9T50 = [4.689, 3.306, 3.012, 2.446, 1.923, 1.446, 1, 0.747, 0.617];
/** Everything of the chassis that no source gave for any of the cars. */
const CHASSIS = ["cgHeight", "frontShare", "suspension", "steering", "brakes", "tyre.pressure"];

export const GENTRA: VehicleProfile = {
  version: "Chevrolet Gentra 1.5, 6-speed automatic",
  mass: 1300 + DRIVER, cgHeight: 0.53, frontShare: 0.61,
  engine: { cylinders: 4, litres: 1.5, idle: 750, redline: 6300, power: 107 * PS, powerRpm: 5800, torque: 141, torqueRpm: [3600, 4000] },
  gearbox: { kind: "automatic", ratios: GM_6T30, reverse: 2.871, final: 3.87, shift: 0.4 },
  drive: "fwd", dragArea: 0.76, tyre: { grip: 0.94, pressure: 32, width: 0.195 },
  brakes: { demand: 11, front: 0.7 }, steering: { lock: 0.62, ratio: 16, rate: 1.3 },
  suspension: { frequency: 1.35, damping: 0.32, roll: 5, travel: 0.08 }, aids: ALL_AIDS,
  published: { to100: 13.1, top: 179 }, estimated: [...CHASSIS, "gearbox", "dragArea", "tyre.grip", "engine.redline", "aids"],
};

export const MALIBU: VehicleProfile = {
  version: "Chevrolet Malibu 2.0T Premier 2019, 9-speed automatic",
  mass: 1462 + DRIVER, cgHeight: 0.54, frontShare: 0.6,
  engine: { cylinders: 4, litres: 2, idle: 700, redline: 6500, power: 250 * HP, powerRpm: 5300, torque: 353, torqueRpm: [2000, 5000] },
  gearbox: { kind: "automatic", ratios: GM_9T50, reverse: 2.96, final: 3.17, shift: 0.3 },
  drive: "fwd", dragArea: 0.64, limiter: 209 * KMH, tyre: { grip: 1, pressure: 35, width: 0.245 },
  brakes: { demand: 11.5, front: 0.68 }, steering: { lock: 0.58, ratio: 15.5, rate: 1.3 },
  suspension: { frequency: 1.35, damping: 0.34, roll: 4.4, travel: 0.08 }, aids: ALL_AIDS,
  published: { to60mph: 5.7, brake70mph: 52.1, skidpad: 0.86 }, estimated: [...CHASSIS, "gearbox.final", "dragArea", "limiter", "tyre.grip", "engine.powerRpm"],
};

export const COBALT: VehicleProfile = {
  ...GENTRA,
  version: "Chevrolet Cobalt 1.5 LTZ, 6-speed automatic",
  mass: 1168 + DRIVER, frontShare: 0.6,
  engine: { cylinders: 4, litres: 1.5, idle: 750, redline: 6300, power: 106 * PS, powerRpm: 5800, torque: 134, torqueRpm: [3800, 4200] },
  dragArea: 0.8, suspension: { frequency: 1.35, damping: 0.31, roll: 5.4, travel: 0.085 },
  published: { to100: 12.6, top: 170 }, estimated: [...CHASSIS, "gearbox", "dragArea", "tyre.grip", "engine.torque", "engine.redline", "aids"],
};

export const ONIX: VehicleProfile = {
  ...GENTRA,
  version: "Chevrolet Onix 1.2 Turbo, 6-speed automatic",
  mass: 1150 + DRIVER, frontShare: 0.62,
  engine: { cylinders: 3, litres: 1.2, idle: 800, redline: 6200, power: 132 * PS, powerRpm: 5500, torque: 190, torqueRpm: [2000, 4500] },
  dragArea: 0.69, tyre: { grip: 0.96, pressure: 33, width: 0.195 }, suspension: { frequency: 1.4, damping: 0.33, roll: 4.8, travel: 0.08 },
  published: {}, estimated: [...CHASSIS, "mass", "gearbox", "dragArea", "tyre.grip", "engine.powerRpm", "engine.torqueRpm", "engine.redline", "aids"],
};

export const DAMAS: VehicleProfile = {
  version: "Chevrolet Damas 0.8, 5-speed manual",
  mass: 935 + DRIVER, cgHeight: 0.66, frontShare: 0.53,
  engine: { cylinders: 3, litres: 0.8, idle: 900, redline: 5800, power: 38 * PS, powerRpm: 5000, torque: 64, torqueRpm: [2800, 3200] },
  gearbox: { kind: "manual", ratios: [3.58, 2.17, 1.41, 1, 0.86], reverse: 3.36, final: 5.12, shift: 0.4 },
  drive: "rwd", dragArea: 1, tyre: { grip: 0.84, pressure: 32, width: 0.155 },
  brakes: { demand: 9.5, front: 0.62 }, steering: { lock: 0.66, ratio: 17, rate: 1.3 },
  suspension: { frequency: 1.5, damping: 0.28, roll: 7, travel: 0.08 }, aids: ALL_AIDS,
  published: { to100: 24.5, top: 112 }, estimated: [...CHASSIS, "gearbox", "dragArea", "tyre.grip", "engine.redline", "aids"],
};

export const EQUINOX: VehicleProfile = {
  version: "Chevrolet Equinox RS 1.5T AWD 2025, 8-speed automatic",
  mass: 1646 + DRIVER, cgHeight: 0.65, frontShare: 0.58,
  engine: { cylinders: 4, litres: 1.5, idle: 700, redline: 6200, power: 175 * HP, powerRpm: 5600, torque: 275, torqueRpm: [2000, 4000] },
  gearbox: { kind: "automatic", ratios: [4.71, 3.11, 2.07, 1.57, 1.27, 1, 0.85, 0.65], reverse: 3.2, final: 3.47, shift: 0.35 },
  drive: "awd", dragArea: 0.86, limiter: 200 * KMH, tyre: { grip: 0.95, pressure: 35, width: 0.235 },
  brakes: { demand: 11, front: 0.66 }, steering: { lock: 0.6, ratio: 16, rate: 1.2 },
  suspension: { frequency: 1.4, damping: 0.33, roll: 5.4, travel: 0.1 }, aids: ALL_AIDS,
  published: { to60mph: 9.1 }, estimated: [...CHASSIS, "gearbox", "dragArea", "limiter", "tyre.grip", "engine.powerRpm", "engine.redline"],
};

const CVT = { kind: "cvt" as const, ratios: [2.65, 0.38], reverse: 2.6, final: 5.4, shift: 0 };

export const CAPTIVA: VehicleProfile = {
  ...EQUINOX,
  version: "Chevrolet Captiva 1.5T Premier 2024, CVT",
  mass: 1520 + DRIVER, frontShare: 0.59,
  engine: { cylinders: 4, litres: 1.5, idle: 750, redline: 6000, power: 149 * PS, powerRpm: 5200, torque: 250, torqueRpm: [2000, 4000] },
  gearbox: CVT, drive: "fwd", dragArea: 0.9, limiter: 180 * KMH, tyre: { grip: 0.92, pressure: 33, width: 0.215 },
  suspension: { frequency: 1.35, damping: 0.31, roll: 5.8, travel: 0.1 },
  published: { to100: 9.5, top: 180 }, estimated: [...CHASSIS, "gearbox", "dragArea", "tyre.grip", "engine.powerRpm", "engine.redline"],
};

export const TRACKER: VehicleProfile = {
  ...EQUINOX,
  version: "Chevrolet Tracker 335T 1.3 (China), CVT",
  mass: 1295 + DRIVER, cgHeight: 0.6, frontShare: 0.6,
  engine: { cylinders: 3, litres: 1.3, idle: 800, redline: 6200, power: 164 * PS, powerRpm: 5500, torque: 240, torqueRpm: [1800, 4400] },
  gearbox: CVT, drive: "fwd", dragArea: 0.78, limiter: 198 * KMH, tyre: { grip: 0.95, pressure: 33, width: 0.215 },
  suspension: { frequency: 1.45, damping: 0.33, roll: 5, travel: 0.09 },
  published: { to100: 8.9, top: 198 }, estimated: [...CHASSIS, "gearbox", "dragArea", "tyre.grip", "engine.powerRpm", "engine.redline"],
};

export const MONZA: VehicleProfile = {
  ...GENTRA,
  version: "Chevrolet Monza 1.5 2023 (China), 6-speed dual clutch",
  mass: 1260 + DRIVER, frontShare: 0.6,
  engine: { cylinders: 4, litres: 1.5, idle: 750, redline: 6300, power: 113 * PS, powerRpm: 6000, torque: 141, torqueRpm: [4000, 4400] },
  gearbox: { kind: "dct", ratios: [3.87, 2.33, 1.52, 1.12, 0.86, 0.69], reverse: 3.6, final: 4.6, shift: 0.18 },
  dragArea: 0.72, tyre: { grip: 0.96, pressure: 33, width: 0.205 }, suspension: { frequency: 1.4, damping: 0.33, roll: 4.6, travel: 0.08 },
  published: { to100: 12.9, top: 175 }, estimated: [...CHASSIS, "gearbox", "dragArea", "tyre.grip", "engine.torque", "engine.powerRpm", "engine.redline"],
};

export const TRAVERSE: VehicleProfile = {
  ...EQUINOX,
  version: "Chevrolet Traverse LT 2.5T 2025, 8-speed automatic",
  mass: 2110 + DRIVER, cgHeight: 0.7, frontShare: 0.56,
  engine: { cylinders: 4, litres: 2.5, idle: 650, redline: 6100, power: 328 * HP, powerRpm: 5500, torque: 442, torqueRpm: [2200, 4500] },
  drive: "awd", dragArea: 0.98, limiter: 210 * KMH, tyre: { grip: 0.94, pressure: 35, width: 0.255 },
  suspension: { frequency: 1.3, damping: 0.32, roll: 5.6, travel: 0.11 },
  published: { to60mph: 7.3 }, estimated: [...CHASSIS, "gearbox", "dragArea", "limiter", "tyre.grip", "engine.powerRpm", "engine.torqueRpm", "engine.redline"],
};

export const TAHOE: VehicleProfile = {
  version: "Chevrolet Tahoe 5.3 V8 4WD 2017, 6-speed automatic",
  mass: 2609 + DRIVER, cgHeight: 0.76, frontShare: 0.52,
  engine: { cylinders: 8, litres: 5.3, idle: 600, redline: 6000, power: 355 * HP, powerRpm: 5600, torque: 519, torqueRpm: [3800, 4400] },
  gearbox: { kind: "automatic", ratios: [4.03, 2.36, 1.53, 1.15, 0.85, 0.67], reverse: 3.06, final: 3.42, shift: 0.4 },
  drive: "awd", dragArea: 1.2, limiter: 180 * KMH, tyre: { grip: 0.9, pressure: 35, width: 0.275 },
  brakes: { demand: 10, front: 0.62 }, steering: { lock: 0.62, ratio: 17.5, rate: 1.1 },
  suspension: { frequency: 1.25, damping: 0.3, roll: 6.4, travel: 0.12 }, aids: ALL_AIDS,
  published: { to60mph: 7.2, brake70mph: 58.2, skidpad: 0.75 }, estimated: [...CHASSIS, "dragArea", "limiter", "tyre.grip"],
};

// The cars of the dealerships.
export const BMW_X5: VehicleProfile = {
  version: "BMW X5 xDrive40i (G05), 8-speed automatic",
  mass: 2060 + DRIVER, cgHeight: 0.68, frontShare: 0.5,
  engine: { cylinders: 6, litres: 3, idle: 650, redline: 6500, power: 340 * PS, powerRpm: 5500, torque: 450, torqueRpm: [1750, 4700] },
  gearbox: { kind: "automatic", ratios: ZF_8HP, reverse: 3.71, final: 3.15, shift: 0.12 },
  drive: "awd", dragArea: 0.93, limiter: 243 * KMH, tyre: { grip: 1.04, pressure: 35, width: 0.265 },
  brakes: { demand: 12, front: 0.62 }, steering: { lock: 0.6, ratio: 15, rate: 1.4 },
  suspension: { frequency: 1.4, damping: 0.36, roll: 4, travel: 0.11 }, aids: ALL_AIDS,
  published: { to100: 5.5, top: 243 }, estimated: [...CHASSIS, "gearbox.final", "dragArea", "tyre.grip"],
};

export const BMW_M2: VehicleProfile = {
  version: "BMW M2 (G87) 460 hp, 8-speed automatic",
  mass: 1725 + DRIVER, cgHeight: 0.5, frontShare: 0.53,
  engine: { cylinders: 6, litres: 3, idle: 750, redline: 7200, power: 460 * PS, powerRpm: 6250, torque: 550, torqueRpm: [2650, 5870] },
  gearbox: { kind: "automatic", ratios: ZF_8HP, reverse: 3.71, final: 3.15, shift: 0.12 },
  drive: "rwd", lsd: true, dragArea: 0.77, limiter: 250 * KMH, tyre: { grip: 1.13, side: 1.02, pressure: 35, width: 0.285 },
  brakes: { demand: 13.5, front: 0.6 }, steering: { lock: 0.58, ratio: 15, rate: 1.6 },
  suspension: { frequency: 1.75, damping: 0.4, roll: 2.6, travel: 0.07 }, aids: ALL_AIDS,
  published: { to60mph: 3.9, top: 250, brake60mph: 34.4, skidpad: 1.07 }, estimated: [...CHASSIS, "engine.power", "engine.torque", "gearbox.final", "dragArea", "tyre.grip"],
};

export const BMW_M3_E36: VehicleProfile = {
  version: "BMW M3 3.2 (E36), 6-speed manual",
  mass: 1460 + DRIVER, cgHeight: 0.49, frontShare: 0.51,
  engine: { cylinders: 6, litres: 3.2, idle: 800, redline: 7600, power: 321 * PS, powerRpm: 7400, torque: 350, torqueRpm: [3200, 3800] },
  gearbox: { kind: "manual", ratios: [4.227, 2.528, 1.669, 1.226, 1, 0.828], reverse: 3.75, final: 3.23, shift: 0.38 },
  drive: "rwd", lsd: true, dragArea: 0.66, limiter: 250 * KMH, tyre: { grip: 1.05, pressure: 34, width: 0.235 },
  brakes: { demand: 12, front: 0.64 }, steering: { lock: 0.6, ratio: 16, rate: 1.5 },
  suspension: { frequency: 1.6, damping: 0.36, roll: 3.4, travel: 0.075 }, aids: ALL_AIDS,
  published: { to100: 5.5, top: 250 }, estimated: [...CHASSIS, "dragArea", "tyre.grip", "aids"],
};

export const AMG_GT: VehicleProfile = {
  version: "Mercedes-AMG GT (C190) 462 hp, 7-speed dual clutch",
  mass: 1615 + DRIVER, cgHeight: 0.46, frontShare: 0.47,
  engine: { cylinders: 8, litres: 4, idle: 700, redline: 7000, power: 462 * PS, powerRpm: 6000, torque: 600, torqueRpm: [1600, 5000] },
  gearbox: { kind: "dct", ratios: [3.4, 2.19, 1.63, 1.29, 1.03, 0.84, 0.63], reverse: 2.79, final: 3.67, shift: 0.1 },
  drive: "rwd", lsd: true, dragArea: 0.76, limiter: 304 * KMH, tyre: { grip: 1.16, side: 1, pressure: 33, width: 0.295 },
  brakes: { demand: 14, front: 0.57 }, steering: { lock: 0.56, ratio: 14, rate: 1.6 },
  suspension: { frequency: 1.85, damping: 0.42, roll: 2.2, travel: 0.07 }, aids: ALL_AIDS,
  published: { to100: 4, top: 304 }, estimated: [...CHASSIS, "dragArea", "tyre.grip"],
};

export const MERCEDES_300_SL: VehicleProfile = {
  version: "Mercedes-Benz 300 SL (W198) 1954, 4-speed manual",
  mass: 1295 + DRIVER, cgHeight: 0.5, frontShare: 0.48,
  engine: { cylinders: 6, litres: 3, idle: 800, redline: 6400, power: 215 * PS, powerRpm: 5800, torque: 274, torqueRpm: [4400, 4800] },
  gearbox: { kind: "manual", ratios: [3.34, 1.97, 1.39, 1], reverse: 2.73, final: 3.64, shift: 0.5 },
  drive: "rwd", dragArea: 0.7, tyre: { grip: 0.8, pressure: 30, width: 0.165 },
  brakes: { demand: 9.5, front: 0.6 }, steering: { lock: 0.56, ratio: 17, rate: 1.2 },
  suspension: { frequency: 1.4, damping: 0.28, roll: 5, travel: 0.08 }, aids: ALL_AIDS,
  published: { to100: 9.3, top: 235 }, estimated: [...CHASSIS, "dragArea", "tyre.grip", "aids"],
};

export const G_CLASS: VehicleProfile = {
  version: "Mercedes-Benz G 500 (W463, 2018), 9-speed automatic",
  mass: 2429 + DRIVER, cgHeight: 0.8, frontShare: 0.53,
  engine: { cylinders: 8, litres: 4, idle: 600, redline: 6300, power: 422 * PS, powerRpm: 5250, torque: 610, torqueRpm: [2000, 4750] },
  gearbox: { kind: "automatic", ratios: [5.35, 3.24, 2.25, 1.64, 1.21, 1, 0.86, 0.72, 0.6], reverse: 4.8, final: 3.45, shift: 0.25 },
  drive: "awd", dragArea: 1.55, limiter: 210 * KMH, tyre: { grip: 0.93, pressure: 34, width: 0.275 },
  brakes: { demand: 11, front: 0.6 }, steering: { lock: 0.58, ratio: 17, rate: 1.2 },
  suspension: { frequency: 1.35, damping: 0.33, roll: 6, travel: 0.12 }, aids: ALL_AIDS,
  published: { to100: 5.9, top: 210 }, estimated: [...CHASSIS, "gearbox", "dragArea", "tyre.grip"],
};

/** Kilowatts for the documents and the debug panel. */
export const kilowatts = (profile: VehicleProfile): number => profile.engine.power / KW;
