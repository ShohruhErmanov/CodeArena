import { randomBetween } from "@/three/utils/random";
import { inOldCity } from "../openworld/terrain";
import { CLIMBS, type BirdWorld, type Landing } from "./landings";

/** A whole flight, worked out before it starts: points about STEP metres apart, x y z each. */
export interface Route {
  points: Float32Array;
  count: number;
  length: number;
}

const STEP = 3;
/** Steepest climb and descent, metres per metre. */
const SLOPE = 0.72;
/** Metres kept free above and beside anything solid. Between two points nothing is nearer than a wing. */
const CLEAR = { above: 1.3, beside: 2.4 } as const;
/** Over the old city its signs, gates and strings of lights hang lower than this; elsewhere fields and roads are open. */
const FLOOR = { city: 9, open: 3.5 } as const;
/** A bird leaves and reaches a perch on a straight line of this length. */
const LEG = 6;

export interface Heading {
  x: number;
  z: number;
}
/** A bird already in the air instead of a perch to leave. */
export interface Aloft extends Heading {
  y: number;
  heading: number;
}
export interface Wish {
  /** Metres above what must be cleared at which it likes to fly. */
  above: number;
  /** Where it would rather not fly past: away from a player. */
  avoid?: Heading | null;
}

interface Way {
  sin: number;
  cos: number;
  climb: number;
}

/** Points on the straight way out, the last of them where the open flight begins; null when something else is in the way. */
function legOf(world: BirdWorld, from: Landing, { sin, cos, climb }: Way): [number, number, number][] | null {
  const leg: [number, number, number][] = [];
  const [out, up] = [Math.cos(climb), Math.sin(climb)];
  // Its own tree is known to be free this far; other things are not.
  if (from.tree) {
    for (let d = 0; d < from.free; d += 0.6) {
      if (world.solidTopAt(from.x + sin * out * d, from.z + cos * out * d, 0.45, from.tree) > from.y + up * d - 0.2) return null;
    }
  }
  for (let d = Math.max(from.free, 1); d <= LEG; d += 0.8) {
    if (world.topAt(from.x + sin * out * d, from.z + cos * out * d, 1) > from.y + up * d - 0.4) return null;
  }
  for (const d of [0, STEP, LEG]) {
    const p: [number, number, number] = [from.x + sin * out * d, from.y + up * d, from.z + cos * out * d];
    if (d === LEG && world.topAt(p[0], p[2], CLEAR.beside) > p[1] - 1) return null;
    if (d > 0) p[1] = Math.max(p[1], world.groundAt(p[0], p[2]) + 0.5);
    leg.push(p);
  }
  return leg;
}

/** A way out that is free, with its points. */
interface Exit extends Way {
  leg: [number, number, number][];
}
/** Worked out when a place is first thought of. */
const known = new WeakMap<Landing, readonly Exit[]>();

function findExits(world: BirdWorld, from: Landing): Exit[] {
  const exits: Exit[] = [];
  const open = from.kind === "ground" || from.kind === "water";
  // Eight ways are enough where all are open.
  for (let i = 0; i < 16; i += open ? 2 : 1) {
    const digit = from.ways[i];
    if (digit === undefined || digit === "-") continue;
    const heading = from.yaw + (i * Math.PI) / 8;
    // Off the ground a bird can also go up steeply, between two trees.
    for (const climb of from.kind === "ground" ? [CLIMBS[1], CLIMBS[2]] : [CLIMBS[Number(digit) as 0 | 1 | 2]]) {
      const way: Way = { sin: Math.sin(heading), cos: Math.cos(heading), climb };
      const leg = legOf(world, from, way);
      if (!leg) continue;
      exits.push({ ...way, leg });
      break;
    }
  }
  return exits;
}

/** The free ways out of a place. Whatever has none is no place to land: nobody would ever get away from there. */
export function exitsOf(world: BirdWorld, from: Landing): readonly Exit[] {
  let exits = known.get(from);
  if (!exits) known.set(from, (exits = findExits(world, from)));
  return exits;
}

/** Those towards (x, z) first, with some luck in it. */
function sorted(exits: readonly Exit[], from: Landing, x: number, z: number, random: () => number): Exit[] {
  const [dx, dz] = [x - from.x, z - from.z];
  const far = Math.hypot(dx, dz) || 1;
  return exits.map((exit) => ({ exit, rank: (exit.sin * dx + exit.cos * dz) / far + random() * 0.5 })).sort((a, b) => b.rank - a.rank).map((e) => e.exit);
}

type Flat = readonly [number, number];
const bezier = (a: Flat, b: Flat, c: Flat, d: Flat, t: number): Flat => {
  const s = 1 - t;
  const [ka, kb, kc, kd] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
  return [a[0] * ka + b[0] * kb + c[0] * kc + d[0] * kd, a[1] * ka + b[1] * kb + c[1] * kc + d[1] * kd];
};

/** The course over the ground: leaves one way, wanders off the straight line, arrives the other way. */
function course(a: Flat, outA: Flat, b: Flat, outB: Flat, random: () => number): Flat[] {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const far = Math.hypot(dx, dz) || 1;
  const pull = Math.max(7, Math.min(32, far * 0.4));
  const curves: [Flat, Flat, Flat, Flat][] = [];
  const parts = far > 45 ? Math.min(4, 1 + Math.round(far / 90)) : 1;
  let [from, tangent]: [Flat, Flat] = [a, outA];
  for (let i = 1; i < parts; i += 1) {
    const side = randomBetween(random, -0.24, 0.24) * Math.min(far, 160);
    const t = i / parts;
    const at: Flat = [a[0] + dx * t - (dz / far) * side, a[1] + dz * t + (dx / far) * side];
    const turn = randomBetween(random, -0.5, 0.5);
    const [ux, uz] = [dx / far, dz / far];
    const way: Flat = [ux * Math.cos(turn) - uz * Math.sin(turn), uz * Math.cos(turn) + ux * Math.sin(turn)];
    const reach = Math.min(pull, (far / parts) * 0.4);
    curves.push([from, [from[0] + tangent[0] * reach, from[1] + tangent[1] * reach], [at[0] - way[0] * reach, at[1] - way[1] * reach], at]);
    [from, tangent] = [at, way];
  }
  const last = Math.max(7, Math.min(pull, (far / parts) * 0.45));
  curves.push([from, [from[0] + tangent[0] * last, from[1] + tangent[1] * last], [b[0] + outB[0] * last, b[1] + outB[1] * last], b]);
  const line: Flat[] = [a];
  for (const c of curves) {
    const rough = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) + Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1]) + Math.hypot(c[3][0] - c[2][0], c[3][1] - c[2][1]);
    const count = Math.max(2, Math.ceil(rough / STEP));
    for (let i = 1; i <= count; i += 1) line.push(bezier(...c, i / count));
  }
  return line;
}

/** Heights along a course: over everything solid, never steeper than a bird climbs; null when that cannot be. */
function heights(world: BirdWorld, line: readonly Flat[], start: number, end: number, above: number): number[] | null {
  const n = line.length;
  const gaps = line.map((p, i) => (i === 0 ? 0 : Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1])));
  const ground = line.map(([x, z]) => world.groundAt(x, z));
  const must = line.map(([x, z], i) => Math.max(ground[i]! + 0.6, world.topAt(x, z, CLEAR.beside) + CLEAR.above));
  // The first and last points belong to the legs, which were looked at closely.
  must[0] = Math.min(must[0]!, start);
  must[n - 1] = Math.min(must[n - 1]!, end);
  const wish = line.map(([x, z], i) => Math.max(must[i]!, ground[i]! + (inOldCity(x, z) ? FLOOR.city : FLOOR.open)) + above);
  for (let i = 1; i < n; i += 1) must[i] = Math.max(must[i]!, must[i - 1]! - SLOPE * gaps[i]!);
  for (let i = n - 2; i >= 0; i -= 1) must[i] = Math.max(must[i]!, must[i + 1]! - SLOPE * gaps[i + 1]!);
  if (must[0]! > start + 0.01 || must[n - 1]! > end + 0.01) return null;
  // As high as it wants to be, eased, then held between what it can climb and what it must clear.
  const eased = wish.map((_, i) => {
    let [sum, count] = [0, 0];
    for (let k = Math.max(0, i - 4); k <= Math.min(n - 1, i + 4); k += 1) {
      sum += wish[k]!;
      count += 1;
    }
    return sum / count;
  });
  const most = new Array<number>(n).fill(Infinity);
  most[0] = start;
  most[n - 1] = end;
  for (let i = 1; i < n; i += 1) most[i] = Math.min(most[i]!, most[i - 1]! + SLOPE * gaps[i]!);
  for (let i = n - 2; i >= 0; i -= 1) most[i] = Math.min(most[i]!, most[i + 1]! + SLOPE * gaps[i + 1]!);
  const y = eased.map((h, i) => Math.max(must[i]!, Math.min(most[i]!, h)));
  // Rounds the kinks off; the clearance is larger than what this takes away.
  return y.map((h, i) => (i === 0 || i === n - 1 ? h : Math.max(must[i]! - 0.4, (y[i - 1]! + 2 * h + y[i + 1]!) / 4)));
}

function toRoute(points: readonly (readonly [number, number, number])[]): Route {
  const flat = new Float32Array(points.length * 3);
  points.forEach((p, i) => flat.set(p, i * 3));
  let length = 0;
  for (let i = 1; i < points.length; i += 1) length += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1], points[i]![2] - points[i - 1]![2]);
  return { points: flat, count: points.length, length };
}

const isLanding = (from: Landing | Aloft): from is Landing => "ways" in from;

/** A free way from one place to another, or null when a few tries find none. */
export function planRoute(world: BirdWorld, from: Landing | Aloft, to: Landing, { above, avoid }: Wish, random: () => number): Route | null {
  const away = avoid && isLanding(from) ? ([from.x * 2 - avoid.x, from.z * 2 - avoid.z] as const) : ([to.x, to.z] as const);
  const starts: Exit[] = isLanding(from) ? sorted(exitsOf(world, from), from, away[0], away[1], random) : [{ sin: Math.sin(from.heading), cos: Math.cos(from.heading), climb: 0, leg: [[from.x, from.y, from.z]] }];
  const ends = sorted(exitsOf(world, to), to, from.x, from.z, random);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const [start, end] = [starts[attempt % Math.min(4, starts.length)], ends[Math.floor((attempt * 5) / 4) % Math.min(5, ends.length)]];
    if (!start || !end) return null;
    const [out, home] = [start.leg, end.leg];
    const [a, b] = [out.at(-1)!, home.at(-1)!];
    const line = course([a[0], a[2]], [start.sin, start.cos], [b[0], b[2]], [end.sin, end.cos], random);
    const y = heights(world, line, a[1], b[1], above);
    if (!y) continue;
    return toRoute([...out.slice(0, -1), ...line.map((p, i) => [p[0], y[i]!, p[1]] as const), ...home.slice(0, -1).reverse()]);
  }
  return null;
}

export interface Place {
  x: number;
  y: number;
  z: number;
  /** Direction of flight, not normalised. */
  dx: number;
  dy: number;
  dz: number;
}

/** Where a bird is a share (0 to 1) of the way along; smooth through all points. */
export function placeOn({ points, count }: Route, share: number, into: Place): Place {
  const at = Math.max(0, Math.min(1, share)) * (count - 1);
  const i = Math.min(count - 2, Math.floor(at));
  const t = at - i;
  const axis = (k: 0 | 1 | 2): readonly [number, number] => {
    const p = (j: number) => points[Math.max(0, Math.min(count - 1, j)) * 3 + k]!;
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const [m0, m1] = [(c - a) / 2, (d - b) / 2];
    const [u, v] = [2 * b - 2 * c + m0 + m1, -3 * b + 3 * c - 2 * m0 - m1];
    return [((u * t + v) * t + m0) * t + b, (3 * u * t + 2 * v) * t + m0];
  };
  [into.x, into.dx] = axis(0);
  [into.y, into.dy] = axis(1);
  [into.z, into.dz] = axis(2);
  return into;
}
