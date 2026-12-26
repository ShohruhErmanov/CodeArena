/**
 * Tyre forces after Pacejka's Magic Formula with the similarity method for combined slip: longitudinal and lateral slip,
 * each measured in parts of its own peak, share one curve, so braking takes grip away from cornering and the reverse.
 * Pure arithmetic. Coefficients of dry, wet, snow and ice: MathWorks "Tire-Road Interaction (Magic Formula)"; the other
 * surfaces and every lateral peak are estimates (docs/vehicles/TIRE_DYNAMICS.md).
 */
export const SURFACES = ["dry", "wet", "gravel", "grass", "slush", "snow", "ice", "mud"] as const;
export type Surface = (typeof SURFACES)[number];

interface Curve {
  b: number;
  c: number;
  /** Peak grip of the reference tyre. */
  d: number;
  e: number;
  /** Tangent of the slip angle at the lateral peak. */
  angle: number;
  /** Rolling resistance coefficient. */
  rolling: number;
}

export const CURVES: Record<Surface, Curve> = {
  dry: { b: 10, c: 1.9, d: 1, e: 0.97, angle: 0.15, rolling: 0.012 },
  wet: { b: 12, c: 2.3, d: 0.82, e: 1, angle: 0.13, rolling: 0.013 },
  gravel: { b: 7, c: 1.7, d: 0.6, e: 0.9, angle: 0.2, rolling: 0.02 },
  grass: { b: 7, c: 1.7, d: 0.45, e: 0.9, angle: 0.2, rolling: 0.05 },
  slush: { b: 6, c: 2, d: 0.24, e: 1, angle: 0.2, rolling: 0.04 },
  snow: { b: 5, c: 2, d: 0.3, e: 1, angle: 0.2, rolling: 0.03 },
  ice: { b: 4, c: 2, d: 0.1, e: 1, angle: 0.18, rolling: 0.013 },
  mud: { b: 6, c: 1.8, d: 0.32, e: 0.95, angle: 0.2, rolling: 0.07 },
};

/** Longitudinal slip at the peak of a curve, found once. */
function peakOf({ b, c, e }: Curve): number {
  let best = 0;
  let at = 0.1;
  for (let k = 0.02; k <= 0.8; k += 0.002) {
    const x = b * k;
    const f = Math.sin(c * Math.atan(x - e * (x - Math.atan(x))));
    if (f > best) [best, at] = [f, k];
  }
  return at;
}
const LIST = SURFACES.map((s) => ({ ...CURVES[s], slip: peakOf(CURVES[s]) }));
export const slipPeak = (surface: Surface): number => LIST[SURFACES.indexOf(surface)]!.slip;

/** What one wheel stands on: shares of the surfaces, which add up to 1, and the water between tyre and road. */
export interface RoadContact {
  shares: number[];
  /** What the tyre makes of each surface compared with the reference tyre: 1 for summer tyres (see WINTER_TYRE). */
  factors: readonly number[];
  /** Water film, millimetres. */
  water: number;
  /** Share of the grip a mixture of surfaces has, all things considered: peak friction of the reference tyre. */
  grip: number;
  rolling: number;
  /** Slip (longitudinal, and tangent of the angle) at which this mixture grips best. */
  slip: number;
  angle: number;
}

export const SUMMER_TYRE: readonly number[] = SURFACES.map(() => 1);
/** Winter tyres: from the snow tests in the research document for snow, estimated for the others. */
export const WINTER_TYRE: readonly number[] = [0.94, 0.96, 1, 1.1, 1.2, 1.2, 1.3, 1.1];

export function createContact(): RoadContact {
  const contact: RoadContact = { shares: SURFACES.map(() => 0), factors: SUMMER_TYRE, water: 0, grip: 1, rolling: 0.012, slip: 0.18, angle: 0.15 };
  contact.shares[0] = 1;
  return settleContact(contact);
}

/** Works out the summary of a contact after its shares have changed. */
export function settleContact(contact: RoadContact): RoadContact {
  let [grip, rolling, slip, angle] = [0, 0, 0, 0];
  for (let i = 0; i < LIST.length; i += 1) {
    const share = contact.shares[i]!;
    if (share === 0) continue;
    const curve = LIST[i]!;
    grip += share * curve.d * contact.factors[i]!;
    rolling += share * curve.rolling;
    slip += share * curve.slip;
    angle += share * curve.angle;
  }
  contact.grip = grip;
  contact.rolling = rolling;
  contact.slip = slip;
  contact.angle = angle;
  return contact;
}

export interface TyreForce {
  /** Force per unit of slip, N: forces are `x · κ` and `y · tan α`. */
  x: number;
  y: number;
  /** Slip compared with the peak: 1 grips best, above it the tyre slides. */
  use: number;
}

/** Forces of a tyre under `load` newtons, `scale` being its own grip. Written into `out`. */
export function tyreForce(kappa: number, tan: number, load: number, scale: number, contact: RoadContact, out: TyreForce): TyreForce {
  let [x, y, use] = [0, 0, 0];
  for (let i = 0; i < LIST.length; i += 1) {
    const share = contact.shares[i]!;
    if (share === 0) continue;
    const { b, c, d, e, slip, angle } = LIST[i]!;
    const rho = Math.max(1e-4, Math.hypot(kappa / slip, tan / angle));
    const at = b * slip * rho;
    const force = (share * contact.factors[i]! * d * Math.sin(c * Math.atan(at - e * (at - Math.atan(at))))) / rho;
    x += force / slip;
    y += force / angle;
    use += share * rho;
  }
  out.x = x * load * scale;
  out.y = y * load * scale;
  out.use = use;
  return out;
}

/** Below this film (mm) the tread carries all the water away; the critical speed is given for `FULL_FILM`. Both assumed. */
const THIN_FILM = 0.6;
const FULL_FILM = 2.5;
/** A treaded tyre on a textured road floats later than the smooth one of Horne's formula. Assumed. */
const TREAD = 1.12;

/** Speed (m/s) at which a tyre floats on a film of water: 10.35·√psi mph (Horne), the sixth root of the depth (Wray, Ehrlich). */
export function floatSpeed(pressure: number, film: number): number {
  return 10.35 * Math.sqrt(pressure) * 0.44704 * TREAD * (FULL_FILM / Math.max(0.2, film)) ** (1 / 6);
}

/** Share of the tyre's grip that is lost to water, 0 to 0.92. An approximation: it grows from 70 % of the critical speed on. */
export function floating(speed: number, pressure: number, film: number): number {
  if (film <= THIN_FILM) return 0;
  const at = (speed / floatSpeed(pressure, film) - 0.7) / 0.35;
  const depth = Math.min(1, (film - THIN_FILM) / 1.2);
  const u = Math.max(0, Math.min(1, at));
  return 0.92 * depth * u * u * (3 - 2 * u);
}
