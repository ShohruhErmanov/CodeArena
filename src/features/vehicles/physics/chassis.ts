import type { VehicleSpec } from "../config/vehicles";
import { createPowertrain, engineInertia, stepPowertrain, type Powertrain } from "./powertrain";
import { createContact, floating, tyreForce, type RoadContact, type TyreForce } from "./tyre";

/**
 * The forces on a car: four tyres, each with its own load, turning speed and road, and the body between them that moves
 * forwards, sideways and about its vertical axis. Pure arithmetic, no allocations per step.
 *
 * Car frame: forward f, left l. A wheel at (f, l) moves with (u − r·l, w + r·f), u being the forward speed, w the speed to the
 * left and r the yaw rate (positive turns left). Order of the wheels everywhere: front left, front right, rear left, rear right.
 */
export interface WheelState {
  /** Turning speed (rad/s) and roll angle (rad). */
  omega: number;
  spin: number;
  /** Load, N, and how far the wheel stands above (+) the plane of the car, m. */
  load: number;
  lift: number;
  /** Slip as a share of the slip at the best grip: above 1 the tyre slides. `kappa` is the longitudinal slip alone. */
  use: number;
  kappa: number;
  /** Speed of the rubber over the road, m/s. */
  sliding: number;
  /** Share of the brake pressure that the anti-lock system leaves. */
  pressure: number;
  road: RoadContact;
  /** Share of the grip lost to a film of water. */
  afloat: number;
}

const createWheel = (): WheelState => ({ omega: 0, spin: 0, load: 0, lift: 0, use: 0, kappa: 0, sliding: 0, pressure: 1, road: createContact(), afloat: 0 });

/** Which driving aids are switched on. A car has only those its profile lists. */
export interface Aids {
  abs: boolean;
  tcs: boolean;
  esc: boolean;
}
export const ALL_ON: Readonly<Aids> = Object.freeze({ abs: true, tcs: true, esc: true });

export interface Chassis {
  /** Speed to the left, m/s. */
  slide: number;
  wheels: [WheelState, WheelState, WheelState, WheelState];
  drive: Powertrain;
  /** Pedals as the feet have moved them, 0 to 1. */
  gas: number;
  brake: number;
  /** What traction control leaves of the engine: what it has learnt, and its answer to the slip of this moment. */
  cut: number;
  ease: number;
  /** Seconds since each aid last had to act. */
  sinceAbs: number;
  sinceTcs: number;
  sinceEsc: number;
}

export const createChassis = (): Chassis => ({ slide: 0, wheels: [createWheel(), createWheel(), createWheel(), createWheel()], drive: createPowertrain(), gas: 0, brake: 0, cut: 1, ease: 1, sinceAbs: 9, sinceTcs: 9, sinceEsc: 9 });

export type ChassisSpec = Pick<VehicleSpec, "profile" | "wheelbase" | "wheelRadius" | "wheels">;

/** What a car's measurements come to; worked out once per spec. */
export interface Layout {
  /** From the centre of mass to the front and the rear axle, and half the track, m. */
  front: number;
  rear: number;
  half: number;
  /** The centre of mass ahead of the model's origin, m. */
  ahead: number;
  yawInertia: number;
  wheelInertia: number;
  /** Load of one wheel at rest. */
  still: [number, number, number, number];
  driven: [boolean, boolean, boolean, boolean];
}

export const GRAVITY = 9.81;
const AIR = 1.2;
const layouts = new WeakMap<object, Layout>();

export function layoutOf(spec: ChassisSpec): Layout {
  const known = layouts.get(spec);
  if (known) return known;
  const { profile: p, wheelbase, wheels, wheelRadius } = spec;
  const front = wheelbase * (1 - p.frontShare);
  const rear = wheelbase - front;
  const [f, r] = [(p.mass * GRAVITY * p.frontShare) / 2, (p.mass * GRAVITY * (1 - p.frontShare)) / 2];
  const layout: Layout = {
    front,
    rear,
    half: Math.abs(wheels.fl.pivot[0] - wheels.fr.pivot[0]) / 2,
    ahead: (wheels.fl.pivot[2] + wheels.fr.pivot[2]) / 2 - front,
    // Close to the NHTSA examples in the research document: about the mass times the two axle distances.
    yawInertia: p.mass * front * rear * 1.02,
    wheelInertia: 30 * wheelRadius * wheelRadius * wheelRadius,
    still: [f, f, r, r],
    driven: [p.drive !== "rwd", p.drive !== "rwd", p.drive !== "fwd", p.drive !== "fwd"],
  };
  layouts.set(spec, layout);
  return layout;
}

/** What moves with the body and is needed here. */
export interface BodyMotion {
  speed: number;
  yawRate: number;
  steer: number;
  incline: number;
  bank: number;
  pitch: number;
  pitchRate: number;
  roll: number;
  rollRate: number;
}

/** What the driver does with the car this step, after the pedals' meaning has been worked out. */
export interface Controls {
  /** 0 to 1. */
  gas: number;
  brake: number;
  reverse: boolean;
  handbrake: boolean;
}

/** Internal steps per fixed step: the tyres react faster than the body. */
export const SUBSTEPS = 4;
/** Below this speed slip is measured against it, m/s: at a standstill there is nothing to divide by. */
const SLOW = 1.6;
/** Part of the weight transfer that goes through the suspension arms at once; the rest comes with the springs. Estimated. */
const AT_ONCE = 0.4;
/** Share of the roll that the front axle takes: what makes ordinary cars understeer. Estimated. */
const FRONT_ROLL = 0.57;
/** A tyre pressed down twice as hard grips this much less than twice. Estimated. */
const LOAD_SENSITIVITY = 0.1;
/** Peak grip sideways compared with that along the wheel: between the braking and the skidpad figures of the tested cars. */
const SIDE = 0.93;

const force: TyreForce = { x: 0, y: 0, use: 0 };
const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));

/** Pitch at 1 g, radians: from the springs, less what the suspension geometry holds back (estimated). */
export function pitchPerG(spec: ChassisSpec): number {
  const w = 2 * Math.PI * spec.profile.suspension.frequency;
  return (0.65 * GRAVITY * spec.profile.cgHeight) / (w * w * (spec.wheelbase / 2) ** 2);
}

/**
 * Loads of the four wheels from the accelerations and the springs. The springs' share follows the body's own pitch and roll,
 * dampers included, so a car that is still diving loads its front tyres as it dives.
 */
function setLoads(c: Chassis, body: BodyMotion, spec: ChassisSpec, layout: Layout, ax: number, ay: number, heave: number): void {
  const p = spec.profile;
  const w = 2 * Math.PI * p.suspension.frequency;
  const lag = (2 * p.suspension.damping) / w;
  const viaPitch = ((body.pitch + lag * body.pitchRate) / pitchPerG(spec)) * -GRAVITY;
  const viaRoll = ((body.roll + lag * body.rollRate) / ((p.suspension.roll * Math.PI) / 180)) * GRAVITY;
  const long = (p.mass * p.cgHeight * (ax * AT_ONCE + viaPitch * (1 - AT_ONCE))) / spec.wheelbase / 2;
  const side = (p.mass * p.cgHeight * (ay * AT_ONCE + viaRoll * (1 - AT_ONCE))) / (2 * layout.half);
  const lift = Math.max(0.2, 1 + heave / GRAVITY);
  for (let i = 0; i < 4; i += 1) {
    const isFront = i < 2;
    // Turning left (ay > 0) presses the right wheels down.
    const onSide = (i % 2 === 0 ? -1 : 1) * side * (isFront ? FRONT_ROLL : 1 - FRONT_ROLL);
    c.wheels[i]!.load = Math.max(0, layout.still[i]! * lift + (isFront ? -long : long) + onSide);
  }
}

/** Accelerations of the last fixed step, for the body on its springs. */
export interface ChassisResult {
  ax: number;
  ay: number;
}
const result: ChassisResult = { ax: 0, ay: 0 };

/**
 * One fixed step of the forces. Changes `body.speed`, `body.yawRate` and the chassis; the position is the caller's business.
 * `heave` is the vertical acceleration of the body on its springs.
 */
export function stepChassis(c: Chassis, body: BodyMotion, controls: Controls, spec: ChassisSpec, aids: Readonly<Aids>, last: Readonly<ChassisResult>, heave: number, dt: number): ChassisResult {
  const p = spec.profile;
  const layout = layoutOf(spec);
  const radius = spec.wheelRadius;
  const has = p.aids;
  const abs = has.abs && aids.abs;
  const tcs = has.tcs && aids.tcs;
  const esc = has.esc && aids.esc;
  const h = dt / SUBSTEPS;
  c.sinceAbs += dt;
  c.sinceTcs += dt;
  c.sinceEsc += dt;

  // Feet need a moment to move the pedals.
  c.gas += clamp(controls.gas - c.gas, -dt * 9, dt * 4.5);
  c.brake += clamp(controls.brake - c.brake, -dt * 10, dt * 7);

  // The inner front wheel turns further than the outer one (Ackermann).
  const tan = Math.tan(body.steer);
  const steerLeft = Math.atan(tan / (1 - (tan * layout.half) / spec.wheelbase));
  const steerRight = Math.atan(tan / (1 + (tan * layout.half) / spec.wheelbase));

  const speed = Math.hypot(body.speed, c.slide);
  let grip = 0;
  for (const wheel of c.wheels) {
    wheel.afloat = floating(speed, p.tyre.pressure, wheel.road.water);
    grip += (wheel.road.grip * (1 - wheel.afloat)) / 4;
  }
  grip *= p.tyre.grip;

  let [sumX, sumY] = [0, 0];
  let [ax, ay] = [last.ax, last.ay];
  for (let n = 0; n < SUBSTEPS; n += 1) {
    setLoads(c, body, spec, layout, ax, ay, heave);
    const [u, w, r] = [body.speed, c.slide, body.yawRate];

    let turning = 0;
    let count = 0;
    for (let i = 0; i < 4; i += 1) if (layout.driven[i]) [turning, count] = [turning + c.wheels[i]!.omega, count + 1];
    stepPowertrain(c.drive, p, c.gas, controls.reverse, Math.abs(u), turning / count, radius, c.cut * c.ease, h);
    const inertia = layout.wheelInertia + engineInertia(c.drive, p) / count;
    const drive = controls.handbrake ? Math.min(0, c.drive.torque) : c.drive.torque;
    const frontLoad = (c.wheels[0].load + c.wheels[1].load) / Math.max(1, c.wheels[0].load + c.wheels[1].load + c.wheels[2].load + c.wheels[3].load);

    // Electronic stability: compares the turn with the one the driver steers, and brakes one wheel to correct it.
    let [helpFront, helpRear, side] = [0, 0, 0];
    if (esc && u > 5) {
      const hold = (grip * GRAVITY) / u;
      const wanted = clamp((u * tan) / (spec.wheelbase * (1 + 0.0018 * u * u)), -hold, hold);
      const error = r - wanted;
      const slip = Math.abs(w - r * layout.rear) / u;
      // Turning more than asked, or the rear on its way out.
      if (Math.abs(error) > 0.1 && error * r > 0 && slip > 0.06) {
        helpFront = clamp((Math.abs(error) - 0.08) * 3.4) * p.mass * 2.4 * radius;
        side = Math.sign(r);
      } else if (Math.abs(error) > 0.16 && error * wanted < 0 && Math.max(c.wheels[0].use, c.wheels[1].use) > 1.25) {
        helpRear = clamp((Math.abs(error) - 0.14) * 2) * p.mass * 0.9 * radius;
        side = Math.sign(wanted);
        c.cut = Math.min(c.cut, 0.5);
      }
      if (helpFront + helpRear > 0) c.sinceEsc = 0;
    }

    // A limited-slip differential passes torque from the faster rear wheel to the slower one.
    const apart = c.wheels[3].omega - c.wheels[2].omega;
    const across = clamp(apart * 60, -Math.abs(drive) * 0.2 - 60, Math.abs(drive) * 0.2 + 60);

    let [fx, fy, moment, slipping] = [0, 0, 0, -1];
    for (let i = 0; i < 4; i += 1) {
      const wheel = c.wheels[i]!;
      const isFront = i < 2;
      const isLeft = i % 2 === 0;
      const at = isFront ? layout.front : -layout.rear;
      const beside = isLeft ? layout.half : -layout.half;
      const steer = isFront ? (isLeft ? steerLeft : steerRight) : 0;
      const [cos, sin] = steer === 0 ? [1, 0] : [Math.cos(steer), Math.sin(steer)];
      const vf = u - r * beside;
      const vl = w + r * at;
      const vx = vf * cos + vl * sin;
      const vy = -vf * sin + vl * cos;
      const den = Math.max(Math.abs(vx), SLOW);
      const scale = p.tyre.grip * (1 - wheel.afloat) * (1 - LOAD_SENSITIVITY * clamp(wheel.load / layout.still[i]! - 1, -1, 1.5));
      tyreForce((wheel.omega * radius - vx) / den, vy / den, wheel.load, scale, wheel.road, force);

      // Torque from the engine: equal on both sides of an axle; four-wheel drive shares by the load on the axles.
      let torque = 0;
      if (layout.driven[i]) {
        torque = p.drive === "awd" ? (drive * (isFront ? frontLoad : 1 - frontLoad)) / 2 : drive / 2;
        if (p.lsd && !isFront) {
          torque += (isLeft ? 1 : -1) * across;
        }
      }
      // Brakes: electronic distribution follows the load, otherwise the share is fixed.
      const share = abs ? wheel.load / (p.mass * GRAVITY) : (isFront ? p.brakes.front : 1 - p.brakes.front) / 2;
      let braking = c.brake * p.brakes.demand * p.mass * share * radius * (abs ? wheel.pressure : 1);
      if (controls.handbrake && !isFront) braking += wheel.load * 1.3 * radius;
      if (side !== 0 && isFront && isLeft === side < 0) braking += helpFront;
      if (side !== 0 && !isFront && isLeft === side > 0) braking += helpRear;

      // The wheel settles against the road within a few milliseconds, so its speed is solved with the force it will have.
      const mass = layout.driven[i] ? inertia : layout.wheelInertia;
      const stiff = (h * force.x * radius) / den;
      const heavy = mass + stiff * radius;
      let omega = (mass * wheel.omega + h * torque + stiff * vx) / heavy;
      const stop = (h * braking) / heavy;
      omega = Math.abs(omega) <= stop ? 0 : omega - Math.sign(omega) * stop;
      wheel.omega = omega;
      const kappa = (omega * radius - vx) / den;
      wheel.kappa = kappa;
      wheel.use = Math.hypot(kappa / wheel.road.slip, vy / den / wheel.road.angle);
      wheel.sliding = Math.hypot(omega * radius - vx, vy);

      // Anti-lock: lets the pressure go as soon as the wheel slips past the best grip, and gives it back slowly.
      if (abs) {
        const past = Math.abs(vx) > 1.2 && braking > 0 && kappa * Math.sign(vx) < -wheel.road.slip * 0.98 && !(controls.handbrake && !isFront);
        wheel.pressure = clamp(wheel.pressure + (past ? -h * 30 : h * 5), 0.05, 1);
        if (past && c.brake > 0.05) c.sinceAbs = 0;
      }
      if (layout.driven[i] && c.gas > 0.05) slipping = Math.max(slipping, (kappa * Math.sign(c.drive.ratio || 1)) / wheel.road.slip);

      // The slip changed with the wheel's speed, the force per slip did not: that is what makes this step stable.
      const limit = wheel.load * scale * wheel.road.grip;
      const along = clamp(force.x * kappa, -limit, limit) - (Math.abs(vx) > 0.05 ? Math.sign(vx) : 0) * wheel.road.rolling * wheel.load;
      const lateral = (-force.y * vy * (p.tyre.side ?? SIDE)) / den;
      const f = along * cos - lateral * sin;
      const l = along * sin + lateral * cos;
      fx += f;
      fy += l;
      moment += at * l - beside * f;
      wheel.spin = (wheel.spin + omega * h) % (Math.PI * 2);
    }

    // Traction control: takes as much of the engine away as keeps the driven wheels near their best grip.
    const over = tcs ? slipping - 0.95 : -1;
    c.cut = clamp(c.cut - h * (over > 0 ? 14 * Math.min(2, over) : 5 * Math.max(-0.6, over)), 0.03, 1);
    c.ease = 1 - 0.7 * clamp(over);
    if (over > 0.12) c.sinceTcs = 0;

    fx -= 0.5 * AIR * p.dragArea * u * Math.abs(u);
    ax = fx / p.mass;
    ay = fy / p.mass;
    sumX += ax;
    sumY += ay;
    // Gravity on a slope: nose down pulls forwards, left side up pulls to the right.
    body.speed += h * (ax + GRAVITY * Math.sin(body.incline) + w * r);
    c.slide += h * (ay - GRAVITY * Math.sin(body.bank) - u * r);
    body.yawRate += (h * moment) / layout.yawInertia;
  }
  result.ax = sumX / SUBSTEPS;
  result.ay = sumY / SUBSTEPS;
  return result;
}

/** Everything at rest. */
export function haltChassis(c: Chassis): void {
  c.slide = 0;
  c.gas = 0;
  for (const wheel of c.wheels) {
    wheel.omega = 0;
    wheel.kappa = wheel.use = wheel.sliding = 0;
    wheel.pressure = 1;
  }
}
