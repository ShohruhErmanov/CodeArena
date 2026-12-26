import type { Collider } from "@/features/character/physics/collision";
import { createRandom, randomBetween } from "@/three/utils/random";
import { AREAS, areaRects } from "./areas";
import SIZES from "./decorSizes.json";
import type { OpenBlock } from "./layout";
import { COURTS, LAKES, RIVER, ROADS, ROUNDABOUTS, riverHalf, riverX, shoreFactor, SQUARES, VEHICLE_BRIDGES, type Point } from "./plan";
import { baseHeight, carveAt, halfWidths, inOldCity, lakeLevel, openGroundAt, SEGMENTS, surfaceKindAt } from "./terrain";

/**
 * What makes the new quarters lived in: fountains, playgrounds, cafes, stops, boats, gardens. Every model is a ready-made
 * one (assets-src/third-party/open-world/, built into open-world-decor.glb). Each quarter has scenes of its own, composed
 * by hand; a piece that would stand on a road, in the water or in something else is left out (`skipped`).
 */
export type DecorPiece = keyof typeof SIZES;
/** Width, height and depth of a piece in metres, its front towards +Z. Written by scripts/assets/build-open-world-decor.mjs. */
export const sizeOf = (piece: DecorPiece) => SIZES[piece] as unknown as readonly [number, number, number];

export interface DecorItem {
  piece: DecorPiece;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  afloat?: boolean;
}
/** A paved slab under something flat on ground that is not. */
export interface Slab {
  x: number;
  z: number;
  yaw: number;
  width: number;
  depth: number;
  foot: number;
  top: number;
}

/** Walked through or over, or too low to matter. */
const SOFT: ReadonlySet<DecorPiece> = new Set<DecorPiece>(["flower-group", "flower-roses", "basketball-court", "tennis-court", "soccer-goal", "parasol"]);
/** Radius of what is really in the way of pieces that are wider above. */
const TRUNK: Partial<Record<DecorPiece, number>> = {
  "park-sign": 0.15, "signpost": 0.15, "billboard": 0.5, "parking-meter": 0.15, "flower-bush": 0.6, "menu-board": 0.3, parasol: 0.04,
  "tree-oak": 0.35, "tree-grand": 0.35, "tree-round": 0.25, "tree-willow": 0.4, "tree-pine": 0.3, "tree-fir": 0.3, "tree-blossom": 0.3,
};

interface Box {
  x: number;
  z: number;
  /** Half sizes along its own axes, and the direction of its own x axis. */
  hx: number;
  hz: number;
  yaw: number;
}
const axes = (yaw: number) => [[Math.cos(yaw), -Math.sin(yaw)], [Math.sin(yaw), Math.cos(yaw)]] as const;
export const corners = ({ x, z, hx, hz, yaw }: Box): Point[] => {
  const [u, v] = axes(yaw);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + u[0] * hx * a! + v[0] * hz * b!, z + u[1] * hx * a! + v[1] * hz * b!] as const);
};
/** Separating axes of two turned rectangles. */
export function overlaps(a: Box, b: Box): boolean {
  // Nearly every pair is far apart: a plain comparison says so, before the roots and the corners.
  const reach = a.hx + a.hz + b.hx + b.hz;
  if (Math.abs(a.x - b.x) > reach || Math.abs(a.z - b.z) > reach) return false;
  if (Math.hypot(a.x - b.x, a.z - b.z) > Math.hypot(a.hx, a.hz) + Math.hypot(b.hx, b.hz)) return false;
  const [ca, cb] = [corners(a), corners(b)];
  return [...axes(a.yaw), ...axes(b.yaw)].every(([ux, uz]) => {
    const span = (list: Point[]) => {
      const on = list.map(([x, z]) => x * ux + z * uz);
      return [Math.min(...on), Math.max(...on)] as const;
    };
    const [[a0, a1], [b0, b1]] = [span(ca), span(cb)];
    return a0 < b1 && b0 < a1;
  });
}

type Ground = "land" | "street" | "water" | "bank" | "any";
interface PutOptions {
  scale?: number;
  /** Where it may stand: open land and squares (default), also street pavements, or on the water. */
  on?: Ground;
  /** Metres kept free around it. */
  room?: number;
  /** Lifts it above the ground, for example onto a roundabout's island. */
  y?: number;
  /** Stands over something else on purpose. */
  over?: boolean;
}

export interface Decor {
  items: DecorItem[];
  slabs: Slab[];
  colliders: Collider[];
  footprints: Box[];
  skipped: DecorPiece[];
}

const HALF_PI = Math.PI / 2;

export function layDecor(blocks: readonly OpenBlock[], solids: readonly { x: number; z: number; hx: number; hz: number }[]): Decor {
  const random = createRandom(5150);
  const decor: Decor = { items: [], slabs: [], colliders: [], footprints: [], skipped: [] };
  const taken: Box[] = solids.map((s) => ({ ...s, yaw: 0 }));

  function put(piece: DecorPiece, x: number, z: number, yaw = 0, { scale = 1, on = "land", room = 0.25, y, over = false }: PutOptions = {}): boolean {
    const [w, h, d] = sizeOf(piece);
    const box: Box = { x, z, hx: (w * scale) / 2, hz: (d * scale) / 2, yaw };
    const trunk = TRUNK[piece];
    const ground: Box = trunk ? { ...box, hx: trunk * scale, hz: trunk * scale } : box;
    const spots: Point[] = [[x, z], ...corners(ground), ...corners({ ...ground, hx: ground.hx / 2, hz: ground.hz / 2 })];
    const allowed = ([px, pz]: Point): boolean => {
      if (on === "any") return true;
      if (inOldCity(px, pz)) return false;
      const kind = surfaceKindAt(px, pz);
      if (on === "water") return kind === null && carveAt(px, pz) > 0.9;
      if (on === "bank") return kind === null && carveAt(px, pz) > 0.02;
      if (kind === "road" || carveAt(px, pz) > 0.35) return false;
      if (on === "street") return true;
      return kind === null || (kind === "path" && SQUARES.some((s) => Math.hypot(s.x - px, s.z - pz) < s.radius)) || COURTS.some((c) => Math.hypot(c.x - px, c.z - pz) < 1);
    };
    const wide = { ...ground, hx: ground.hx + room, hz: ground.hz + room };
    const nearEntry = Object.values(AREAS).some((a) => Math.hypot(a.entry[0] - x, a.entry[1] - z) < Math.hypot(ground.hx, ground.hz) + 2.5);
    if (nearEntry || !spots.every(allowed) || (!over && taken.some((t) => overlaps(wide, t)))) {
      decor.skipped.push(piece);
      return false;
    }
    taken.push(ground);
    decor.footprints.push(ground);
    const heights = spots.map(([px, pz]) => openGroundAt(px, pz));
    let base = y ?? heights[0]!;
    if (y === undefined && on !== "water" && !trunk && box.hx * box.hz > 6) {
      base = Math.max(...heights) + 0.06;
      if (base - Math.min(...heights) > 0.12) decor.slabs.push({ x, z, yaw, width: box.hx * 2 + 0.8, depth: box.hz * 2 + 0.8, foot: Math.min(...heights) - 0.4, top: base });
    }
    decor.items.push({ piece, x, y: base, z, yaw, scale, ...(on === "water" ? { afloat: true } : {}) });
    if (!SOFT.has(piece) && on !== "water" && on !== "bank" && h * scale > 0.35) {
      const id = `open-decor-${decor.items.length}`;
      const height = base + h * scale;
      const seeThrough = h * scale < 3.2 || trunk !== undefined;
      if (piece === "park-gate") {
        // Two piers; the walk goes through between them.
        const [u] = axes(yaw);
        for (const side of [-1, 1]) decor.colliders.push({ kind: "cylinder", id: `${id}${side}`, x: x + u[0] * side * box.hx * 0.68, z: z + u[1] * side * box.hx * 0.68, radius: box.hx * 0.32, height, seeThrough: true });
      } else if (trunk) decor.colliders.push({ kind: "cylinder", id, x, z, radius: trunk * scale, height, seeThrough });
      else if (Math.abs(Math.sin(yaw * 2)) < 0.02) {
        const turned = Math.abs(Math.sin(yaw)) > 0.5;
        const [hx, hz] = turned ? [box.hz, box.hx] : [box.hx, box.hz];
        decor.colliders.push({ kind: "box", id, minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, height, seeThrough });
      } else {
        // A turned oblong: a capsule along its longer side.
        const [u, v] = axes(yaw);
        const [along, half, radius] = box.hx > box.hz ? [u, box.hx - box.hz, box.hz] : [v, box.hz - box.hx, box.hx];
        decor.colliders.push({ kind: "segment", id, ax: x - along[0] * half, az: z - along[1] * half, bx: x + along[0] * half, bz: z + along[1] * half, radius, height, seeThrough: true });
      }
    }
    return true;
  }
  /** A scene in its own axes: x to the right and z to the front of `yaw`. */
  const scene = (cx: number, cz: number, yaw = 0) => (piece: DecorPiece, dx: number, dz: number, turn = 0, options?: PutOptions) => {
    const [u, v] = axes(yaw);
    return put(piece, cx + u[0] * dx + v[0] * dz, cz + u[1] * dx + v[1] * dz, yaw + turn, options);
  };
  const ring = (count: number, radius: number, start = 0) => Array.from({ length: count }, (_, i) => {
    const a = start + (i / count) * Math.PI * 2;
    return { dx: Math.sin(a) * radius, dz: Math.cos(a) * radius, a };
  });
  const square = (id: string) => SQUARES.find((s) => s.id === id)!;
  const lake = (id: string) => LAKES.find((l) => l.id === id)!;
  /** A point on a lake's shore line, `out` metres further out, and the way that looks at the water. */
  const shore = (id: string, angle: number, out: number) => {
    const l = lake(id);
    const f = shoreFactor(l, angle);
    const [x, z] = [l.x + Math.cos(angle) * (l.rx * f + out), l.z + Math.sin(angle) * (l.rz * f + out)];
    return { x, z, inward: Math.atan2(l.x - x, l.z - z) };
  };
  const cafeSet = (at: ReturnType<typeof scene>, dx: number, dz: number) => {
    if (!at("cafe-table", dx, dz)) return;
    for (const { dx: ox, dz: oz, a } of ring(3, 1.05, 0.5)) at("cafe-chair", dx + ox, dz + oz, a + Math.PI, { room: 0 });
    // Its pole goes through the middle of the table.
    at("parasol", dx, dz, 0, { on: "any", over: true });
  };
  /** Bays for cars side by side on one paved place, with a meter in front of each second car. */
  const carPark = (x: number, z: number, yaw: number, cars: readonly (DecorPiece | null)[]) => {
    const [width, depth] = [cars.length * 3 + 0.6, 6.4];
    const box: Box = { x, z, hx: width / 2, hz: depth / 2, yaw };
    const spots = [...corners(box), [x, z] as const];
    if (!spots.every(([px, pz]) => surfaceKindAt(px, pz) === null && carveAt(px, pz) < 0.05 && !inOldCity(px, pz)) || taken.some((t) => overlaps(box, t))) {
      decor.skipped.push("car");
      return;
    }
    const heights = spots.map(([px, pz]) => openGroundAt(px, pz));
    const top = Math.max(...heights) + 0.06;
    decor.slabs.push({ x, z, yaw, width, depth, foot: Math.min(...heights) - 0.4, top });
    decor.footprints.push(box);
    const at = scene(x, z, yaw);
    cars.forEach((car, i) => {
      const dx = (i - (cars.length - 1) / 2) * 3;
      if (car) at(car, dx, 0.3, i % 2 ? Math.PI : 0, { y: top, room: 0 });
      if (i % 2 === 0) at("parking-meter", dx + 1.5, -depth / 2 + 0.4, 0, { y: top, room: 0 });
    });
    taken.push(box);
  };

  // ── Roundabouts ────────────────────────────────────────────────────────────────────────────────
  const CENTRES: readonly (readonly [DecorPiece, number])[] = [["statue-stag", 1.7], ["fountain-round", 1.15], ["fountain-grand", 1.1], ["statue-horse", 1.7]];
  ROUNDABOUTS.forEach((r, i) => {
    const y = baseHeight(r.x, r.z) + 0.39;
    const [piece, scale] = CENTRES[i]!;
    put(piece, r.x, r.z, Math.atan2(-r.x, -r.z), { on: "any", y, scale });
    for (const { dx, dz, a } of ring(8, 6.6)) put(Math.round((a / Math.PI) * 4) % 2 ? "flower-bush" : "flower-group", r.x + dx, r.z + dz, a, { on: "any", y, scale: 1.15 });
  });

  // ── Central Park ───────────────────────────────────────────────────────────────────────────────
  {
    const s = square("park-fountain");
    put("fountain-grand", s.x, s.z, 0, { room: 0 });
    const at = scene(s.x, s.z);
    for (const { dx, dz, a } of ring(4, 18.5, Math.PI / 4)) at("flower-garden", dx, dz, a);
    put("park-gate", -206, 96, HALF_PI, { on: "any" });
    for (const side of [-1, 1]) {
      put("statue-horse", -224, 96 + side * 6.2, -HALF_PI);
      put("flower-garden", -234, 96 + side * 6.4, HALF_PI, { scale: 0.8 });
    }
    const play = scene(square("park-playground").x, square("park-playground").z);
    playground(play);
    play("treehouse", 17.5, -8);
    // A small football field on the meadow.
    put("soccer-goal", -405, 250, HALF_PI);
    put("soccer-goal", -371, 250, -HALF_PI);
    // Around the lake: a pavilion, a landing stage with rowing boats, willows, picnic places.
    const pavilion = shore("park-lake", -0.75, 21);
    put("gazebo", pavilion.x, pavilion.z, pavilion.inward);
    const stage = shore("park-lake", 0.15, -7);
    put("dock", stage.x, stage.z, stage.inward, { on: "water", y: lakeLevel(lake("park-lake")) - 0.9 });
    for (const [a, out, piece] of [[0.38, -12, "rowboat"], [-0.08, -13, "rowboat"], [0.7, -17, "kayak"], [3.5, -14, "rowboat"], [2.4, -18, "sailboat-small"]] as const) float(piece, shore("park-lake", a, out), lakeLevel(lake("park-lake")), a * 2.3);
    for (const a of [0.9, 1.35, 1.9, 2.6, 3.2, 4.1, 4.7, 5.8]) {
      const p = shore("park-lake", a, 7.4);
      put("tree-willow", p.x, p.z, a, { scale: randomBetween(random, 0.85, 1.05) });
    }
    for (const [x, z] of [[-222, 170], [-226, 182], [-221, 194], [-386, 118], [-392, 128], [-290, 60], [-372, 40]] as const) put("picnic-table", x, z, random() * 3);
    for (const [x, z] of [[-318, 34], [-240, 60], [-396, 196], [-230, 150], [-286, 276], [-352, 284]] as const) put("flower-garden", x, z, random() * 3, { scale: 0.85 });
    put("statue-fox", -300, 50, 0.4);
    put("statue-reader", -262, 128, 0.6);
    put("food-truck", -228, 118, -HALF_PI);
    put("snack-stand", -284, 262, -HALF_PI);
    put("signpost", -240, 91.6, -HALF_PI);
  }

  // ── Mirror Lake ────────────────────────────────────────────────────────────────────────────────
  {
    const level = lakeLevel(lake("mirror-lake"));
    const falls = shore("mirror-lake", -1.45, 24);
    put("waterfall", falls.x, falls.z, falls.inward);
    for (const [dx, dz, piece] of [[-9, 2, "rocks"], [9, 1, "rock"], [-13, -3, "rock"], [13, -4, "rocks"]] as const) scene(falls.x, falls.z, falls.inward)(piece, dx, dz, dx);
    const pavilion = shore("mirror-lake", 2.5, 22);
    put("gazebo-white", pavilion.x, pavilion.z, pavilion.inward);
    for (const a of [1.2, 2.95]) {
      const stage = shore("mirror-lake", a, -8);
      put("dock", stage.x, stage.z, stage.inward, { on: "water", y: level - 0.9 });
      float("rowboat", shore("mirror-lake", a + 0.13, -14), level, a);
      float("kayak", shore("mirror-lake", a - 0.13, -13), level, a + 0.4);
    }
    for (const [a, out, piece] of [[0.4, -26, "sailboat"], [5.2, -30, "sailboat-red"], [3.7, -24, "sailboat-small"], [2.1, -34, "sailboat"]] as const) float(piece, shore("mirror-lake", a, out), level, a * 1.7);
    for (const a of [0.2, 0.75, 1.6, 2.2, 3.4, 4, 5.4, 5.9]) {
      const p = shore("mirror-lake", a, 8);
      put("tree-willow", p.x, p.z, a, { scale: randomBetween(random, 0.9, 1.1) });
    }
    for (const side of [-1, 1]) {
      put("flower-garden", 112 + side * 7, -217, 0);
      put("tree-blossom", 112 + side * 7, -226, side);
    }
    for (const [x, z] of [[30, -250], [38, -258], [198, -330], [204, -340], [180, -396]] as const) put("picnic-table", x, z, random() * 3);
    put("statue-stag", 60, -228, 0.8);
  }

  // ── River and waterfront ───────────────────────────────────────────────────────────────────────
  {
    const crossings = [...VEHICLE_BRIDGES.map((b) => b.z), 150, -190];
    const clear = (z: number, room: number) => crossings.every((c) => Math.abs(c - z) > room);
    const MOORED: readonly DecorPiece[] = ["motorboat", "sailboat", "fishing-boat", "houseboat", "sailboat-red", "rowboat"];
    let next = 0;
    for (const side of [-1, 1] as const) {
      for (let z = -380 + (side > 0 ? 28 : 0); z < 400; z += 58) {
        if (!clear(z, 26)) continue;
        const edge = riverHalf(z) + RIVER.bank * 0.36;
        const x = riverX(z) + side * (edge - 3.4);
        // Its far end on the bank, its near end in the stream.
        if (!put("dock-long", x, z, (side * HALF_PI), { on: "water", y: RIVER.level - 1.05 })) continue;
        const boat = MOORED[next % MOORED.length]!;
        const [w, , d] = sizeOf(boat);
        next += 1;
        float(boat, { x: riverX(z + d / 2 + 4) + side * (riverHalf(z) - w / 2 - 1.5), z: z + d / 2 + 3 }, RIVER.level, side > 0 ? 0 : Math.PI);
      }
    }
    float("ferry", { x: riverX(-95), z: -95 }, RIVER.level, 0.16);
    float("sailboat", { x: riverX(235) + 3, z: 235 }, RIVER.level, 0.2);
    float("kayak", { x: riverX(96) - 4, z: 96 }, RIVER.level, 0.5);
    float("kayak", { x: riverX(102) - 1, z: 103 }, RIVER.level, 0.4);
    // Along the promenades: benches that look at the river, flowers between them, now and then a cart or a bicycle.
    for (const side of [-1, 1] as const) {
      for (let z = -400, i = 0; z < 410; z += 14, i += 1) {
        if (!clear(z, 9)) continue;
        const walk = riverX(z) + side * (riverHalf(z) + RIVER.bank + 5);
        const toRiver = -side * HALF_PI;
        const beside = walk + side * 2.75;
        if (i % 2 === 0) put("bench", beside, z, toRiver);
        else if (i % 6 === 1) put("market-cart", beside + side * 0.7, z, toRiver);
        else if (i % 6 === 3) {
          put("bike-rack", beside + side * 0.4, z, toRiver);
          put("bicycle", beside + side * 0.4, z + 2.4, toRiver + 0.2);
        } else put("planter-bushes", beside, z, toRiver);
      }
    }
  }

  // ── Business quarter ───────────────────────────────────────────────────────────────────────────
  {
    const plaza = square("business-plaza");
    put("fountain-round", plaza.x, plaza.z, 0, { room: 0 });
    const at = scene(plaza.x, plaza.z);
    for (const { dx, dz, a } of ring(4, 9.6, Math.PI / 4)) at("planter-bushes", dx, dz, a);
    for (const { dx, dz, a } of ring(4, 6.4, Math.PI / 4)) at("bench-modern", dx, dz, a);
    at("statue-reader", -10.5, 4.5, 2);
    at("food-truck", 9.5, 12, -2.6);
    cafeSet(at, 5.5, 14.5);
    cafeSet(at, 1.5, 14.8);
  }

  // ── Gallery quarter ────────────────────────────────────────────────────────────────────────────
  {
    const plaza = square("gallery-square");
    put("fountain-pool", plaza.x, plaza.z, 0, { room: 0 });
    const at = scene(plaza.x, plaza.z);
    for (const { dx, dz, a } of ring(6, 19.4, Math.PI / 6)) at(Math.round(a) % 2 ? "market-stand" : "market-cart", dx, dz, a + Math.PI);
    for (const { dx, dz } of ring(6, 8.6, 0.26)) cafeSet(at, dx, dz);
    at("menu-board", 3, 10.8, 0.3);
    at("food-truck", -22, 6, HALF_PI);
  }

  // ── Sports ground and playground of the residential quarter, picnic garden of the suburb ─────────
  for (const c of COURTS) put(c.piece, c.x, c.z, c.yaw);
  for (const c of COURTS) {
    const [w, , d] = sizeOf(c.piece);
    const at = scene(c.x, c.z, c.yaw);
    for (const side of [-1, 1]) at("bench", side * (w / 4), d / 2 + 1.6, Math.PI);
  }
  {
    const { x, z } = square("residential-playground");
    const at = scene(x, z, Math.PI / 6);
    playground(at);
    for (const { dx, dz, a } of ring(4, 15, 0.6)) at("table-tennis", dx, dz, a);
    const pond = lake("garden-pond");
    const gazebo = shore("garden-pond", 2.6, 17);
    put("gazebo", gazebo.x, gazebo.z, gazebo.inward, { scale: 0.85 });
    float("rowboat", { x: pond.x + 6, z: pond.z + 3 }, lakeLevel(pond), 0.7);
    for (const a of [0.4, 1.9, 3.6, 5.2]) {
      const p = shore("garden-pond", a, 5.6);
      put("tree-willow", p.x, p.z, a, { scale: 0.8 });
    }
    for (const a of [0.9, 4.4]) {
      const p = shore("garden-pond", a, 14);
      put("picnic-table", p.x, p.z, a);
    }
  }

  carPark(430, -266, HALF_PI, ["car", "car-taxi", "car-suv", null, "car-sport", "car-pickup"]);
  carPark(430, -350, HALF_PI, ["car-suv", "car", null, "car-taxi"]);
  carPark(-216, -309, 0, ["car", null, "car-suv", "car-pickup", "car-sport"]);
  carPark(-99, -309, 0, ["car-sport", "car", "car-suv", null, "car"]);
  carPark(-233, 324, 0, ["car-pickup", "car", null, "car-suv"]);

  // ── Life at the water's edge ───────────────────────────────────────────────────────────────────
  for (const l of LAKES) {
    const count = l.id === "garden-pond" ? 6 : 14;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + 0.2;
      const p = shore(l.id, a, randomBetween(random, 1.2, 2));
      put(i % 4 === 3 ? "rock" : "reeds", p.x, p.z, a * 3, { on: "bank", scale: randomBetween(random, 0.85, 1.2) });
      if (i % 3 === 0) for (let k = 0; k < 3; k += 1) float("duck", shore(l.id, a + 0.05 + k * 0.03, -4 - k * 1.1), lakeLevel(l), a + k);
    }
  }

  // ── In front of the houses ─────────────────────────────────────────────────────────────────────
  const CARS: readonly DecorPiece[] = ["car", "car-suv", "car-sport", "car-pickup"];
  blocks.forEach((b, i) => {
    const turned = Math.abs(Math.sin(b.yaw)) > 0.5;
    const [w, d] = turned ? [b.depth, b.width] : [b.width, b.depth];
    const at = scene(b.x, b.z, b.yaw);
    const front = d / 2;
    if (b.area === "suburb") {
      at("mailbox", w / 2 - 0.4, front + 2.3);
      if (i % 2 === 0) at(CARS[(i / 2) % CARS.length]!, w / 2 + 2, 0.5, i % 4 === 0 ? 0 : Math.PI);
      for (const side of [-1, 1]) at("picket-fence", side * (w / 2 - 1), front + 3, 0, { room: 0 });
      for (const side of [-1, 1]) at("hedge", side * (w / 2 + 3.2), -front - 1, HALF_PI, { room: 0 });
      at("flower-bush", -w / 2 + 0.6, front + 1.1);
      at("flower-roses", 1.9, front + 0.8);
      if (i % 3 === 0) at("flower-garden", -1, -front - 4, 0, { scale: 0.7 });
      if (i % 3 === 1) at("picnic-table", 0.5, -front - 3.4, 0.3);
      if (i % 5 === 2) at("trampoline", 1, -front - 3.6);
    } else if (b.area === "residential") {
      for (const side of [-1, 1]) at("flower-bush", side * 2.6, front + 1.2);
      if (i % 2 === 0) at("bench", w / 2 - 1.6, front + 1.3);
      if (i % 3 === 0) at(CARS[i % CARS.length]!, w / 2 + 2.4, 0, Math.PI * (i % 2));
      if (i % 4 === 1) at("bike-rack", -w / 2 + 1.6, front + 1.5);
      if (i % 4 === 2) at("scooter", -w / 2 + 1, front + 1.5, 0.7);
      if (i % 5 === 0) at("flower-garden", 0, -front - 3.6, 0, { scale: 0.75 });
    } else if (b.area === "waterfront" || b.area === "shopping") {
      if (i % 3 !== 2) {
        cafeSet(at, -w / 4 - 0.8, front + 2.4);
        cafeSet(at, w / 4 + 1, front + 2.4);
        at("menu-board", 0.9, front + 1.7, 0.25);
      } else {
        at("planter-bushes", -w / 4, front + 1);
        at("planter-bushes", w / 4, front + 1);
        at("bicycle", w / 2 - 0.5, front + 1.8, 0.4);
      }
    } else {
      at("planter-bushes", -w / 3, front + 1.1);
      at("planter-bushes", w / 3, front + 1.1);
      if (i % 3 === 0) at("bench-modern", 0, front + 2.6);
      if (i % 4 === 1) at("car-taxi", w / 2 + 2.2, 1);
    }
  });

  // ── Lawns between the buildings: small gardens instead of empty grass ─────────────────────────────
  for (const [area, spacing] of [["residential", 17], ["business", 19], ["shopping", 18], ["suburb", 19], ["waterfront", 19]] as const) {
    for (const r of areaRects(area)) {
      for (let x = r.minX + spacing / 2; x < r.maxX; x += spacing) {
        for (let z = r.minZ + spacing / 2; z < r.maxZ; z += spacing) {
          const [cx, cz, yaw, kind] = [x + randomBetween(random, -3, 3), z + randomBetween(random, -3, 3), Math.floor(random() * 4) * HALF_PI, random()];
          const near: Box = { x: cx, z: cz, hx: 4, hz: 4, yaw: 0 };
          if ([[cx, cz] as const, ...corners(near)].some(([px, pz]) => surfaceKindAt(px, pz) !== null) || taken.some((t) => overlaps(near, t))) continue;
          const at = scene(cx, cz, yaw);
          if (kind < 0.34) {
            at("flower-garden", 0, 0);
            at("bench", 0, 3.4, Math.PI);
            at("tree-blossom", -4.4, -1.5, kind * 9, { scale: 0.85 });
          } else if (kind < 0.6) {
            at("tree-round", -2.6, -1.4, kind * 9);
            at("tree-birch", 2.4, -2.2, kind * 5);
            at("picnic-table", 0, 1.8, 0.2);
          } else if (kind < 0.8) {
            for (const side of [-1, 1]) {
              at("hedge", side * 1.3, -2.8, 0, { room: 0 });
              at("hedge", side * 3, -1.2, HALF_PI, { room: 0 });
            }
            at("bench", 0, -1.4);
            at("flower-roses", -1.6, -1.6);
            at("flower-roses", 1.6, -1.6);
          } else {
            at("tree-fir", -1.6, -1, kind * 9);
            at("tree-oak", 3, 1, kind * 7, { scale: 0.9 });
            at("rocks", -0.4, 2, kind * 6, { scale: 0.7 });
            at("flower-bush", 1.4, 2.6);
          }
        }
      }
    }
  }

  // ── Along the streets ──────────────────────────────────────────────────────────────────────────
  for (const road of ROADS) {
    if (road.kind === "path") continue;
    const main = road.kind === "main";
    let walked = main ? 30 : 16;
    let index = 0;
    for (const s of SEGMENTS) {
      if (s.road !== road) continue;
      const [ux, uz] = [(s.b[0] - s.a[0]) / s.length, (s.b[1] - s.a[1]) / s.length];
      for (; walked <= s.start + s.length; walked += main ? 34 : 38) {
        const t = walked - s.start;
        const [x, z] = [s.a[0] + ux * t, s.a[1] + uz * t];
        const side = index % 2 ? 1 : -1;
        index += 1;
        const { road: kerb, walk } = halfWidths(road, x, z);
        const [ox, oz] = [-uz * side, ux * side];
        const toRoad = Math.atan2(-ox, -oz);
        const beside = (piece: DecorPiece, out: number, on: Ground = "land", along = 0, turn = 0) => put(piece, x + ox * out + ux * along, z + oz * out + uz * along, toRoad + turn, { on });
        const step = index % 6;
        if (main && step === 1) {
          if (beside("bus-stop", walk - 1.1, "street")) beside("signpost", walk - 0.5, "street", 4.2);
        } else if (main && step === 4) beside("billboard", walk + 3.4, "land", 0, side * 0.35);
        else if (step === 2) beside("hydrant", kerb + 0.6, "street");
        else if (step === 5) beside("parking-meter", kerb + 0.5, "street");
        else if (step === 3) beside("park-sign", kerb + 0.7, "street");
      }
    }
  }
  return decor;

  function playground(at: ReturnType<typeof scene>): void {
    at("swing", -5, -3.4, HALF_PI);
    at("slide", 0.5, -6.2, HALF_PI);
    at("climbing-frame", 6.2, -2.4);
    at("seesaw", 3, 3.8, 0.4);
    at("trampoline", -4.2, 4.4);
  }
  function float(piece: DecorPiece, at: { x: number; z: number }, level: number, yaw: number): void {
    // The draught: part of the hull is under water.
    put(piece, at.x, at.z, yaw, { on: "water", y: level - DRAUGHT * sizeOf(piece)[0], room: 0.4 });
  }
}
const DRAUGHT = 0.14;
