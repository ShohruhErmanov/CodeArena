import type { EngineProfile, VehicleProfile } from "../config/profiles";

/**
 * Engine, converter or clutch, gearbox and axle: what the wheels are driven with. The revolutions follow from the speed of
 * the driven wheels through the gear, so sound, dashboard and pull always belong together. Pure arithmetic.
 */
export interface Powertrain {
  rpm: number;
  /** 1 … n forward, 0 neutral, -1 reverse. */
  gear: number;
  /** Ratio between engine and wheels, the axle included (negative in reverse). A CVT changes it all the time. */
  ratio: number;
  /** Throttle as the engine has taken it up, 0 to 1. */
  load: number;
  /** Seconds left of a gear change, and since the last one. */
  shifting: number;
  sinceShift: number;
  /** How hard the driver has been pressing: rises at once, falls slowly, so lifting for a moment changes no gear. */
  demand: number;
  /** Torque at the wheels, Nm, all driven wheels together. */
  torque: number;
  /** Engine and wheels turn together (no slip in converter or clutch). */
  locked: boolean;
}

export const createPowertrain = (): Powertrain => ({ rpm: 0, gear: 1, ratio: 0, load: 0, shifting: 0, sinceShift: 9, demand: 0, torque: 0, locked: false });

const TO_RPM = 60 / (2 * Math.PI);
const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));

/** Full-load torque: published peaks joined by straight lines; the ends of the curve are estimated. */
export function fullTorque(e: EngineProfile, rpm: number): number {
  const [from, to] = e.torqueRpm;
  if (rpm <= from) return e.torque * (0.62 + 0.38 * clamp((rpm - e.idle) / (from - e.idle)));
  if (rpm <= to) return e.torque;
  const atPower = e.power / (e.powerRpm / TO_RPM);
  if (rpm <= e.powerRpm) return e.torque + ((atPower - e.torque) * (rpm - to)) / Math.max(1, e.powerRpm - to);
  return atPower * (1 - 0.18 * clamp((rpm - e.powerRpm) / Math.max(200, e.redline - e.powerRpm)));
}

/** What a closed throttle takes: friction and pumping, by displacement. Estimated. */
export const dragTorque = (e: EngineProfile, rpm: number): number => e.litres * (9 + 9 * clamp(rpm / e.redline));

/** Losses between engine and wheels. Estimated by kind. */
const EFFICIENCY = { automatic: 0.88, dct: 0.92, manual: 0.92, cvt: 0.86 };
export const efficiency = (p: VehicleProfile): number => EFFICIENCY[p.gearbox.kind] - (p.drive === "awd" ? 0.03 : 0);

/** Share of the pull that stays during a gear change. */
const THROUGH = { automatic: 0.4, dct: 0.75, manual: 0, cvt: 1 };

/** Engine speed with the car held and the throttle open: converter stall, or a slipping clutch. */
export const stallRpm = (e: EngineProfile): number => clamp(e.torqueRpm[0] * 0.9, 1900, 2600);

/** Engine speed at which the gearbox changes up, by how hard the driver presses. */
export function upshiftRpm(e: EngineProfile, demand: number): number {
  const full = Math.min(e.redline * 0.97, e.powerRpm * 1.07);
  return e.redline * 0.34 + (full - e.redline * 0.34) * clamp(demand);
}

const ratioOf = (p: VehicleProfile, gear: number): number => (gear < 0 ? -p.gearbox.reverse : (p.gearbox.ratios[gear - 1] ?? 0)) * p.gearbox.final;

/** Changes gear when it is time to: only one change at a time, and with 20 % between up and down so that it never hunts. */
function chooseGear(t: Powertrain, p: VehicleProfile, speed: number, radius: number): void {
  const wheel = (Math.max(0, speed) / radius) * TO_RPM;
  const { ratios } = p.gearbox;
  const up = upshiftRpm(p.engine, t.demand);
  if (p.gearbox.kind === "cvt") {
    const [low, high] = [ratios[0]! * p.gearbox.final, ratios[1]! * p.gearbox.final];
    const wanted = 1350 + (p.engine.powerRpm - 1350) * t.demand;
    t.gear = 1;
    t.ratio = clamp(wanted / Math.max(1, wheel), high, low);
    return;
  }
  if (t.gear < 1) t.gear = 1;
  if (t.shifting <= 0 && t.sinceShift > 0.5) {
    let gear = t.gear;
    if (gear < ratios.length && wheel * ratioOf(p, gear) > up) gear += 1;
    else while (gear > 1 && wheel * ratioOf(p, gear - 1) < up * 0.8) gear -= 1;
    if (gear !== t.gear) {
      t.gear = gear;
      t.shifting = p.gearbox.shift;
      t.sinceShift = 0;
    }
  }
  t.ratio = ratioOf(p, t.gear);
}

/**
 * One step of the engine: `gas` is the pedal, `reverse` the selected direction, `speed` the car's, `wheels` the mean speed of
 * the driven wheels (rad/s), `cut` what traction control leaves of the engine (it takes back the ignition, so at once).
 */
export function stepPowertrain(t: Powertrain, p: VehicleProfile, gas: number, reverse: boolean, speed: number, wheels: number, radius: number, cut: number, dt: number): void {
  const e = p.engine;
  t.sinceShift += dt;
  t.shifting = Math.max(0, t.shifting - dt);
  t.demand += gas > t.demand ? (gas - t.demand) * Math.min(1, dt * 12) : (gas - t.demand) * Math.min(1, dt * 0.9);
  if (reverse) {
    t.gear = -1;
    t.ratio = ratioOf(p, -1);
  } else chooseGear(t, p, speed, radius);

  const coupled = wheels * t.ratio * TO_RPM;
  // The limiter closes the throttle; the engine takes up what the pedal asks for within about a tenth of a second.
  const limit = coupled > e.redline || (p.limiter !== undefined && speed > p.limiter) ? 0 : 1;
  t.load += (gas * limit - t.load) * Math.min(1, dt * 9);
  const launch = e.idle + (stallRpm(e) - e.idle) * t.load;
  t.locked = coupled >= launch;
  const target = t.locked ? Math.min(coupled, e.redline * 1.03) : launch;
  t.rpm += (target - t.rpm) * Math.min(1, dt * (t.shifting > 0 ? 10 : 22));

  let torque: number;
  if (t.locked) torque = t.load * cut * fullTorque(e, coupled) - (1 - t.load) * dragTorque(e, coupled);
  else {
    // A converter multiplies the torque while it slips; a clutch only passes it on.
    const slip = 1 - clamp(coupled / launch / 0.87);
    const gain = p.gearbox.kind === "automatic" || p.gearbox.kind === "cvt" ? 1 + 0.85 * slip : 1;
    torque = t.load * cut * fullTorque(e, launch) * gain;
  }
  if (t.shifting > 0) torque *= THROUGH[p.gearbox.kind];
  t.torque = torque * t.ratio * (torque > 0 ? efficiency(p) : 1);
}

/** Rotating mass of the engine as the driven wheels feel it, kg·m². Estimated by displacement. */
export const engineInertia = (t: Powertrain, p: VehicleProfile): number => (t.locked && t.shifting <= 0 ? (0.035 + 0.035 * p.engine.litres) * t.ratio * t.ratio : 0);
