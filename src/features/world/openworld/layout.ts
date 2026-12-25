import type { Collider } from "@/features/character/physics/collision";
import type { KitPlacement } from "@/three/kit/kitBatches";
import { createRandom, randomBetween } from "@/three/utils/random";
import type { CityBlock } from "../components/cityLayout";
import { STRING_HEIGHT, stringsBetween } from "../climate/seasonal/festiveLights";
import type { LightString, SeasonalLayout, Spot } from "../climate/seasonal/layout";
import { footprintOf, type BackendPlacement } from "../config/backendDistrict";
import { stackBuilding } from "../config/buildingStack";
import { propColliders, type PropPiece, type PropPlacement } from "../config/streetProps";
import { AREAS, areaRects, type AreaId } from "./areas";
import { keepsClear } from "./dealerships/lots";
import { dealershipSites } from "./dealerships/site";
import { layDecor, sizeOf, type DecorItem, type DecorPiece } from "./decor";
import {
  COURTS, LAKE, LAKES, LIFT, PERIMETER, RIVER, ROAD_SIZE, ROADS, ROUNDABOUTS, SQUARES, riverHalf, riverX, roundedLoop, shoreFactor, VEHICLE_BRIDGES,
  type Point, type RoadSpec,
} from "./plan";
import {
  archAt, baseHeight, carveAt, halfWidths, inOldCity, lakeLevel, noise, openGroundAt, outside, roadsAt, SEGMENTS, smooth, surfaceKindAt,
} from "./terrain";

/** A building of the new quarters: a city block that stands at a height of its own and faces a chosen way. */
export interface OpenBlock extends CityBlock {
  id: string;
  area: AreaId;
  /** Height of its ground floor, and of the lowest ground around it: the plinth fills what lies between. */
  y: number;
  foot: number;
  yaw: number;
  tint: string;
  /** Drawn as this ready-made building instead of being stacked from the kit. */
  model?: DecorPiece;
  modelScale?: number;
}

interface Quarter {
  area: AreaId;
  spacing: readonly [number, number];
  width: readonly [number, number];
  depth: readonly [number, number];
  height: readonly [number, number];
  /** Share of the lots that is built on. */
  density: number;
  tints: readonly string[];
}

/** Each quarter has its own density, heights and colours. */
const QUARTERS: readonly Quarter[] = [
  { area: "residential", spacing: [23, 23], width: [11, 14], depth: [10.5, 13], height: [11.5, 19], density: 0.86, tints: ["#f3d9bd", "#e9c3a4", "#f5ead8", "#d9b49a"] },
  { area: "waterfront", spacing: [40, 21], width: [10, 11.5], depth: [12, 15], height: [9, 16], density: 0.92, tints: ["#ffffff", "#d3e4ea", "#f4efe4"] },
  { area: "business", spacing: [25, 28], width: [14, 17], depth: [14, 18], height: [24, 40], density: 0.9, tints: ["#ffffff", "#d5e0ec", "#c9d3e0"] },
  { area: "shopping", spacing: [27, 25], width: [16, 20], depth: [13, 16], height: [8, 12.5], density: 0.88, tints: ["#ffd9b8", "#f6c2ad", "#cfe5dc", "#fff0cf", "#d9d2ee"] },
  { area: "suburb", spacing: [24, 22], width: [8.5, 10.5], depth: [8, 9.5], height: [5.2, 8.8], density: 0.84, tints: ["#fff4e2", "#e8d5bd", "#dfe8e2", "#f2ddd0"] },
];

const PIECE_SOLID = 1.2;

const ringOf = (radius: number, count: number) => Array.from({ length: count }, (_, i) => [Math.sin((i / count) * 2 * Math.PI) * radius, Math.cos((i / count) * 2 * Math.PI) * radius] as const);

/** No paving, water or shore within `room` metres. */
export function isOpenGround(x: number, z: number, room: number): boolean {
  if (inOldCity(x, z) || carveAt(x, z) > 0.02) return false;
  const free = (px: number, pz: number) => !inOldCity(px, pz) && surfaceKindAt(px, pz) === null && carveAt(px, pz) < 0.4 && ROUNDABOUTS.every((r) => Math.hypot(px - r.x, pz - r.z) > r.walk);
  return free(x, z) && ringOf(room, 10).every(([dx, dz]) => free(x + dx, z + dz)) && (room < 4 || ringOf(room / 2, 6).every(([dx, dz]) => free(x + dx, z + dz)));
}

/** Direction in which paving is reached first: that is where the entrance goes. Null when none is near. */
function facing(x: number, z: number, halfX: number, halfZ: number): number | null {
  for (let d = 1; d < 17; d += 1) {
    for (const [yaw, dx, dz] of [[0, 0, 1], [Math.PI / 2, 1, 0], [Math.PI, 0, -1], [-Math.PI / 2, -1, 0]] as const) {
      const hit = surfaceKindAt(x + dx * (halfX + d), z + dz * (halfZ + d));
      if (hit && hit !== "road") return yaw;
    }
  }
  return null;
}

function layBlocks(): OpenBlock[] {
  const random = createRandom(20261224);
  const blocks: OpenBlock[] = [];
  for (const q of QUARTERS) {
    for (const r of areaRects(q.area)) {
      const [nx, nz] = [Math.floor((r.maxX - r.minX) / q.spacing[0]), Math.floor((r.maxZ - r.minZ) / q.spacing[1])];
      for (let i = 0; i < nx; i += 1) {
        for (let k = 0; k < nz; k += 1) {
          const width = randomBetween(random, ...q.width);
          const depth = randomBetween(random, ...q.depth);
          const height = randomBetween(random, ...q.height);
          const [chance, tint, accent] = [random(), random(), random()];
          if (chance > q.density) continue;
          const cx = r.minX + ((i + 0.5) * (r.maxX - r.minX)) / nx;
          const cz = r.minZ + ((k + 0.5) * (r.maxZ - r.minZ)) / nz;
          // The grid does not know the curved roads: move the lot a little until it fits beside them.
          for (const [ox, oz] of [[0, 0], ...ringOf(4, 8), ...ringOf(8, 8)] as const) {
            const [x, z] = [cx + ox, cz + oz];
            const [hx, hz] = [width / 2, depth / 2];
            const edge = [-1, -0.5, 0, 0.5, 1].flatMap((u) => [[u * (hx + 2.4), -hz - 2.4], [u * (hx + 2.4), hz + 2.4], [-hx - 2.4, u * (hz + 2.4)], [hx + 2.4, u * (hz + 2.4)]] as const);
            if (!edge.every(([dx, dz]) => isOpenGround(x + dx, z + dz, 0.5))) continue;
            if (blocks.some((b) => Math.abs(b.x - x) < (b.width + width) / 2 + 3.5 && Math.abs(b.z - z) < (b.depth + depth) / 2 + 3.5)) continue;
            if (SQUARES.some((s) => Math.hypot(s.x - x, s.z - z) < s.radius + Math.max(hx, hz) + 5)) continue;
            if (COURTS.some((c) => Math.abs(c.x - x) < sizeOf(c.piece)[0] / 2 + hx + 3 && Math.abs(c.z - z) < sizeOf(c.piece)[2] / 2 + hz + 4)) continue;
            const yaw = facing(x, z, hx, hz);
            if (yaw === null) continue;
            const ground = edge.map(([dx, dz]) => baseHeight(x + dx, z + dz));
            blocks.push({
              id: `open-block-${blocks.length}`, area: q.area, x, z, width, depth, height, accent: accent > 0.6 ? 1 : 0, yaw,
              y: baseHeight(x + Math.sin(yaw) * hx, z + Math.cos(yaw) * hz) + 0.12, foot: Math.min(...ground) - 0.4,
              tint: q.tints[Math.floor(tint * q.tints.length)]!,
            });
            break;
          }
        }
      }
    }
  }
  return blocks;
}

/** The middle of the business quarter: towers of the kit that also builds the Backend District. */
const TOWERS = ["skyscraper-glass", "skyscraper-corner", "skyscraper-ribbed", "skyscraper-wide"] as const;
const TOWER_HEIGHT = { "skyscraper-glass": 62, "skyscraper-corner": 72, "skyscraper-ribbed": 54, "skyscraper-wide": 42 } as const;

function split(blocks: OpenBlock[]): { blocks: OpenBlock[]; towers: (BackendPlacement & { y: number })[] } {
  const core = blocks.filter((b) => b.area === "business" && Math.abs(b.z) < 150 && b.width > 14.6);
  const chosen = new Set(core.filter((_, i) => i % 2 === 0));
  const towers = [...chosen].map((b, i) => {
    const piece = TOWERS[i % TOWERS.length]!;
    return { piece, x: b.x, z: b.z, y: b.y, height: TOWER_HEIGHT[piece] * (0.86 + (i % 3) * 0.07), quarterTurns: (Math.round(b.yaw / (Math.PI / 2) + 4) % 4) as 0 | 1 | 2 | 3, solid: "box" as const, accent: "blue" as const };
  });
  return { blocks: blocks.filter((b) => !chosen.has(b)), towers };
}

/** Houses with gardens for the suburb, town houses between the apartments, shops and cafes for the gallery quarter and the waterfront. */
const HOUSES: readonly DecorPiece[] = ["house-a", "house-b", "house-c", "house-d", "house-e", "house-f"];
const TOWN_HOUSES: readonly DecorPiece[] = ["house-town", "house-classic"];
const SHOPS: readonly DecorPiece[] = ["shop-corner", "shop-row", "bakery", "shop-tall", "pizzeria", "shop-double", "diner"];

/** Puts ready-made buildings on the lots they suit. A lot never grows, so everything around it keeps its place. */
function furnish(blocks: OpenBlock[]): OpenBlock[] {
  const next = { suburb: 0, shops: 0, town: 0 };
  return blocks.map((b, i) => {
    const suburb = b.area === "suburb";
    const town = b.area === "residential" && i % 3 === 0;
    if (!suburb && !town && !(b.area === "shopping" && i % 4 !== 3) && !(b.area === "waterfront" && i % 2 === 0)) return b;
    const model = suburb ? HOUSES[next.suburb++ % HOUSES.length]! : town ? TOWN_HOUSES[next.town++ % TOWN_HOUSES.length]! : SHOPS[next.shops++ % SHOPS.length]!;
    const [w, h, d] = sizeOf(model);
    const turned = Math.abs(Math.sin(b.yaw)) > 0.5;
    const scale = Math.min((turned ? b.depth : b.width) / w, (turned ? b.width : b.depth) / d, 1.2);
    const [width, depth] = turned ? [d * scale, w * scale] : [w * scale, d * scale];
    // The front stays on its line, so the way to the door does not grow.
    const [x, z] = [b.x + (Math.sin(b.yaw) * (b.width - width)) / 2, b.z + (Math.cos(b.yaw) * (b.depth - depth)) / 2];
    return { ...b, model, modelScale: scale, x, z, width, depth, height: h * scale };
  });
}

/** Walks along both edges of a road; `side` is -1 or 1, `yaw` looks at the road. */
function alongRoad(road: RoadSpec, spacing: number, offset: (x: number, z: number) => number, visit: (x: number, z: number, yaw: number, index: number, side: 1 | -1) => void): void {
  let next = spacing / 2;
  let index = 0;
  for (const s of SEGMENTS) {
    if (s.road !== road) continue;
    const [ux, uz] = [(s.b[0] - s.a[0]) / s.length, (s.b[1] - s.a[1]) / s.length];
    while (next <= s.start + s.length) {
      const [x, z] = [s.a[0] + ux * (next - s.start), s.a[1] + uz * (next - s.start)];
      const out = offset(x, z);
      for (const side of [-1, 1] as const) visit(x - uz * side * out, z + ux * side * out, Math.atan2(uz * side, -ux * side), index, side);
      next += spacing;
      index += 1;
    }
  }
}

/** Metres before a junction where its lights stand: behind the crossing, as on the old avenues. */
const LIGHT_BEFORE = 3.8;

/** Lights on the right of every road that comes to a junction with a main road; roundabouts need none. */
function trafficLights(): Pick<Spot, "x" | "z" | "yaw">[] {
  const spots: Pick<Spot, "x" | "z" | "yaw">[] = [];
  for (const road of ROADS) {
    if (road.kind === "path") continue;
    const inJunction = (x: number, z: number) =>
      roadsAt(x, z).some((r) => r.road !== road && r.road.kind !== "path" && (road.kind === "main" || r.road.kind === "main") && r.distance < halfWidths(r.road, x, z).walk + LIGHT_BEFORE);
    let before: boolean | null = null;
    for (const s of SEGMENTS) {
      if (s.road !== road) continue;
      const [ux, uz] = [(s.b[0] - s.a[0]) / s.length, (s.b[1] - s.a[1]) / s.length];
      for (let t = 0; t < s.length; t += 0.5) {
        const [x, z] = [s.a[0] + ux * t, s.a[1] + uz * t];
        const now = inJunction(x, z);
        if (before !== null && now !== before && ROUNDABOUTS.every((r) => Math.hypot(r.x - x, r.z - z) > r.walk + 12)) {
          // Travel towards the junction, and its right-hand side.
          const [dx, dz] = now ? [ux, uz] : [-ux, -uz];
          const out = halfWidths(road, x, z).road + 0.5;
          const [px, pz] = [x - dz * out, z + dx * out];
          if (surfaceKindAt(px, pz) === "walk") spots.push({ x: px, z: pz, yaw: Math.atan2(-dx, -dz) });
        }
        before = now;
      }
    }
  }
  return spots;
}

const TREE_ROOM = 1.6;
/** Kinds beside the plain street tree, mixed in patches so that neighbours belong together. */
const PARK_TREES: readonly DecorPiece[] = ["tree-oak", "tree-round", "tree-grand", "tree-fir", "tree-blossom", "tree-birch"];
const STREET_TREES: readonly DecorPiece[] = ["tree-round", "tree-birch"];
const GARDEN_TREES: readonly DecorPiece[] = ["tree-blossom", "tree-round", "tree-fir"];
const GREEN: readonly AreaId[] = ["central-park", "mirror-lake"];

type Footprint = { x: number; z: number; hx: number; hz: number };

function layProps(solids: readonly Footprint[], blocks: readonly OpenBlock[], plants: DecorItem[]) {
  const random = createRandom(4211);
  const props: PropPlacement[] = [];
  const buckets = new Map<string, PropPlacement[]>();
  const bucket = (x: number, z: number) => `${Math.floor(x / 12)},${Math.floor(z / 12)}`;
  const taken = (x: number, z: number, room: number) => {
    for (const dx of [-12, 0, 12]) for (const dz of [-12, 0, 12]) for (const p of buckets.get(bucket(x + dx, z + dz)) ?? []) if (Math.hypot(p.x - x, p.z - z) < room) return true;
    return false;
  };
  const built = (x: number, z: number, room: number) => solids.some((s) => Math.abs(s.x - x) < s.hx + room && Math.abs(s.z - z) < s.hz + room);
  const arrival = (x: number, z: number) => Object.values(AREAS).some((a) => Math.hypot(a.entry[0] - x, a.entry[1] - z) < 2.5);
  const put = (piece: PropPiece, x: number, z: number, yaw: number, scale = 1, room = 2.2) => {
    if (inOldCity(x, z) || taken(x, z, room) || built(x, z, PIECE_SOLID) || arrival(x, z)) return false;
    const p = { piece, x, y: openGroundAt(x, z), z, yaw, scale };
    props.push(p);
    const list = buckets.get(bucket(x, z));
    if (list) list.push(p);
    else buckets.set(bucket(x, z), [p]);
    return true;
  };
  const tree = (x: number, z: number, room: number, scale = randomBetween(random, 0.85, 1.2), kinds?: readonly DecorPiece[]) => {
    const kind = kinds?.[Math.floor(noise(x / 9 + 3, z / 9) * 0.999 * (kinds.length + 1))];
    if (!isOpenGround(x, z, TREE_ROOM) || !put("Street_Tree", x, z, random() * 6.28, scale, room)) return false;
    // Same place, another kind of tree: the street tree gives way to a ready-made model.
    if (kind) {
      const { y, yaw } = props.pop()!;
      plants.push({ piece: kind, x, y, z, yaw, scale });
    }
    return true;
  };
  /** On this road's own pavement only: at a crossing the other road goes first. */
  const onWalk = (x: number, z: number) => surfaceKindAt(x, z) === "walk" && ringOf(1.1, 6).every(([dx, dz]) => surfaceKindAt(x + dx, z + dz) !== "path") && roadsAt(x, z).filter((r) => r.road.kind !== "path" && r.distance < halfWidths(r.road, x, z).walk + 1).length === 1;

  for (const s of SQUARES) {
    for (const [i, [dx, dz]] of ringOf(s.radius - 2.2, 12).entries()) {
      const yaw = Math.atan2(-dx, -dz);
      // Four gaps stay open for the walks that lead here.
      if (i % 3 !== 0 && surfaceKindAt(s.x + dx, s.z + dz) !== "road") put(i % 3 === 1 ? "Bench" : "Plaza_Lamp", s.x + dx, s.z + dz, yaw);
    }
  }
  for (const { x, z, yaw } of trafficLights()) put("Traffic_Light", x, z, yaw);
  for (const road of ROADS) {
    const size = ROAD_SIZE[road.kind];
    if (road.kind === "path") {
      // On bridges the lamps stand on the railing side; along walks beside them.
      alongRoad(road, road.arch ? 11 : 17, () => size.walk + (road.arch ? -0.25 : 0.7), (x, z, yaw, i, side) => {
        if ((i + (side > 0 ? 1 : 0)) % 2 !== 0) return;
        if (road.arch ? carveAt(x, z) > 0 : isOpenGround(x, z, 0.5)) put("Plaza_Lamp", x, z, yaw);
      });
      if (road.arch) continue;
      alongRoad(road, 23, () => size.walk + 0.75, (x, z, yaw, i, side) => {
        if ((i + (side > 0 ? 1 : 0)) % 2 === 0 && isOpenGround(x, z, 0.6) && put("Bench", x, z, yaw) && i % 3 === 0) {
          const [cx, cz] = [Math.cos(yaw) * 1.7, -Math.sin(yaw) * 1.7];
          if (isOpenGround(x + cx, z + cz, 0.4)) put("Bin", x + cx, z + cz, yaw, 1, 1);
        }
      });
      alongRoad(road, 13, () => size.walk + 4.2, (x, z) => random() < 0.6 && tree(x, z, 7, undefined, PARK_TREES));
      continue;
    }
    alongRoad(road, road.kind === "main" ? 27 : 30, (x, z) => halfWidths(road, x, z).road + 0.55, (x, z, yaw, i, side) => {
      if ((road.kind === "main" || (i + (side > 0 ? 1 : 0)) % 2 === 0) && onWalk(x, z)) put("Street_Light", x, z, yaw, road.kind === "main" ? 1.15 : 1);
    });
    alongRoad(road, road.kind === "main" ? 13.5 : 16, (x, z) => halfWidths(road, x, z).walk + 1.9, (x, z) => tree(x, z, 8, undefined, road.kind === "street" ? STREET_TREES : undefined));
  }
  // Parks: groves with open meadows between them, not an even scatter.
  for (const id of GREEN) {
    const b = AREAS[id].bounds;
    for (let i = 0; i < 1500; i += 1) {
      const [x, z] = [randomBetween(random, b.minX, b.maxX), randomBetween(random, b.minZ, b.maxZ)];
      const grove = noise(x / 38 + 5, z / 38 + 11);
      if (grove > 0.56) tree(x, z, 5.5, undefined, PARK_TREES);
      else if (grove < 0.3 && i % 3 === 0 && isOpenGround(x, z, 1)) put("Bush", x, z, random() * 6.28, randomBetween(random, 0.8, 1.3), 5);
    }
  }
  // Gardens and courtyards of the quarters.
  for (const b of blocks) {
    const reach = Math.max(b.width, b.depth) / 2 + (b.area === "suburb" ? 4.5 : 3.4);
    for (let i = 0; i < (b.area === "suburb" ? 5 : 2); i += 1) {
      const a = random() * 6.28;
      const [x, z] = [b.x + Math.sin(a) * reach, b.z + Math.cos(a) * reach];
      if (i % 2 === 0) tree(x, z, 5, randomBetween(random, 0.65, 0.95), GARDEN_TREES);
      else if (isOpenGround(x, z, 0.8)) put("Bush", x, z, a, 1.1, 2);
    }
  }
  // Riverbank greenery.
  for (let z = -480; z <= 480; z += 7) {
    for (const side of [-1, 1]) {
      const x = riverX(z) + side * (riverHalf(z) + RIVER.bank + 9 + random() * 3);
      if (random() < 0.7) tree(x, z + random() * 3, 6, undefined, PARK_TREES);
    }
  }
  return props;
}

/** Woods on the slopes that close the world: dense where the player can come near, thinner towards the summits. */
function layForest(firs: DecorItem[]): KitPlacement[] {
  const random = createRandom(977);
  const trees: KitPlacement[] = [];
  const cells = new Set<string>();
  for (let i = 0; i < 9000 && trees.length + firs.length < 1700; i += 1) {
    const [x, z] = [randomBetween(random, -640, 690), randomBetween(random, -640, 640)];
    const out = outside(PERIMETER, x, z);
    if (out < -30 || out > 130 || random() < smooth(20, 130, out)) continue;
    if (!isOpenGround(x, z, 2.5) || Math.abs(x - riverX(z)) < riverHalf(z) + 26) continue;
    const cell = `${Math.floor(x / 6.5)},${Math.floor(z / 6.5)}`;
    if (cells.has(cell)) continue;
    cells.add(cell);
    if (noise(x / 45, z / 45) > 0.5) firs.push({ piece: "tree-pine", x, y: baseHeight(x, z) - 0.15, z, yaw: random() * 6.28, scale: randomBetween(random, 1, 1.7) });
    else trees.push({ piece: "Tree_Lite", x, y: baseHeight(x, z) - 0.15, z, yaw: random() * 6.28, scale: randomBetween(random, 1.1, 1.9) });
  }
  return trees;
}

function laySeasons(solids: readonly Footprint[], props: readonly { piece: string; x: number; y: number; z: number; yaw: number; scale: number }[]): SeasonalLayout {
  const random = createRandom(311);
  const spot = (x: number, z: number, scale: number): Spot => ({ x, y: openGroundAt(x, z), z, yaw: random() * 6.28, scale, chance: random() });
  const clear = (x: number, z: number, room: number) =>
    isOpenGround(x, z, room) && !solids.some((s) => Math.abs(s.x - x) < s.hx + room && Math.abs(s.z - z) < s.hz + room) && !props.some((p) => p.piece !== "Bush" && Math.hypot(p.x - x, p.z - z) < room + 0.8);
  const trees: Spot[] = [];
  const flowers: Spot[] = [];
  for (const id of GREEN) {
    const b = AREAS[id].bounds;
    for (let i = 0; i < 700 && trees.length < (id === "central-park" ? 34 : 56); i += 1) {
      const [x, z] = [randomBetween(random, b.minX, b.maxX), randomBetween(random, b.minZ, b.maxZ)];
      if (clear(x, z, 2) && trees.every((t) => Math.hypot(t.x - x, t.z - z) > 9)) trees.push(spot(x, z, randomBetween(random, 0.9, 1.25)));
    }
  }
  // Flower beds beside the walks.
  for (const road of ROADS.filter((r) => r.kind === "path" && !r.arch)) {
    alongRoad(road, 19, () => ROAD_SIZE.path.walk + 1.7, (x, z) => {
      if (random() > 0.42 || !clear(x, z, 1)) return;
      for (let k = 0; k < 7; k += 1) {
        const [a, r] = [k * 2.4, 0.18 + k * 0.13];
        flowers.push(spot(x + Math.sin(a) * r, z + Math.cos(a) * r, randomBetween(random, 0.85, 1.2)));
      }
    });
  }
  const festiveTrees: Spot[] = [];
  const presents: Spot[] = [];
  const snowmen: Spot[] = [];
  for (const { entry } of Object.values(AREAS)) {
    search: for (let radius = 6; radius < 26; radius += 1) {
      for (const [dx, dz] of ringOf(radius, 20)) {
        const [x, z] = [entry[0] + dx, entry[1] + dz];
        if (!clear(x, z, 2.2) || !trees.every((t) => Math.hypot(t.x - x, t.z - z) > 4)) continue;
        festiveTrees.push(spot(x, z, 5.4));
        for (let k = 0; k < 3; k += 1) presents.push(spot(x + Math.sin(k * 2.1) * 1.6, z + Math.cos(k * 2.1) * 1.6, 1));
        const side = ringOf(3.6, 8).find(([sx, sz]) => clear(x + sx, z + sz, 0.8));
        if (side) snowmen.push(spot(x + side[0], z + side[1], 1));
        break search;
      }
    }
  }
  return { trees, flowers, bushes: props.filter((p) => p.piece === "Bush").map((p) => ({ ...p, chance: 0.5 })), snowmen, festiveTrees, presents };
}

// ── Barriers ───────────────────────────────────────────────────────────────────────────────────────

/** Shores: nobody walks or drives into the water. Low enough to pass under every bridge deck. */
export function shoreLines(): { id: string; points: Point[]; closed: boolean; top: number }[] {
  const lines: { id: string; points: Point[]; closed: boolean; top: number }[] = [];
  // Where the bank of smooth(half, half + bank) crosses the water level.
  const at = shoreShare(RIVER.level / -RIVER.depth);
  for (const side of [-1, 1]) {
    const points: Point[] = [];
    for (let z = -560; z <= 560; z += 5) {
      const slope = (riverX(z + 1) - riverX(z - 1)) / 2;
      points.push([riverX(z) + side * (riverHalf(z) + RIVER.bank * at) * Math.hypot(1, slope), z]);
    }
    lines.push({ id: `shore-river-${side}`, points, closed: false, top: 0.3 });
  }
  for (const lake of LAKES) {
    const ratio = 0.8 + 0.4 * shoreShare(LAKE.below / LAKE.depth);
    const points = Array.from({ length: 56 }, (_, i): Point => {
      const a = (i / 56) * Math.PI * 2;
      const [px, pz] = [Math.cos(a) * lake.rx, Math.sin(a) * lake.rz];
      const f = shoreFactor(lake, Math.atan2(pz / lake.rz, px / lake.rx)) * ratio;
      return [lake.x + px * f, lake.z + pz * f];
    });
    lines.push({ id: `shore-${lake.id}`, points, closed: true, top: lakeLevel(lake) + LAKE.below + 0.3 });
  }
  return lines;
}
/** Solves 1 - smoothstep(t) = share. */
function shoreShare(share: number): number {
  let [low, high] = [0, 1];
  for (let i = 0; i < 24; i += 1) {
    const t = (low + high) / 2;
    if (1 - t * t * (3 - 2 * t) > share) low = t;
    else high = t;
  }
  return low;
}

export interface Railing {
  a: Point;
  b: Point;
  /** Deck height at both ends. */
  ya: number;
  yb: number;
  road: RoadSpec;
}
/** Railings on both sides of every bridge, over the whole stretch where the ground falls away. */
function layRailings(): Railing[] {
  const rails: Railing[] = [];
  for (const s of SEGMENTS) {
    const { road } = s;
    if (road.kind === "path" && !road.arch) continue;
    const count = Math.max(1, Math.round(s.length / 3));
    const [ux, uz] = [(s.b[0] - s.a[0]) / s.length, (s.b[1] - s.a[1]) / s.length];
    const out = ROAD_SIZE[road.kind].walk - 0.12;
    for (const side of [-1, 1]) {
      const at = (i: number) => {
        const t = (i / count) * s.length;
        const p: Point = [s.a[0] + ux * t - uz * out * side, s.a[1] + uz * t + ux * out * side];
        return { p, y: baseHeight(...p) + (road.arch ? LIFT.path + archAt(road, s.start + t) : LIFT.walk) };
      };
      for (let i = 0; i < count; i += 1) {
        const [a, b] = [at(i), at(i + 1)];
        if (Math.max(carveAt(...a.p), carveAt(...b.p)) > 0.03) rails.push({ a: a.p, b: b.p, ya: a.y, yb: b.y, road });
      }
    }
  }
  return rails;
}

function chain(id: string, points: readonly Point[], closed: boolean, radius: number, height: number): Collider[] {
  const line = closed ? [...points, points[0]!] : points;
  return line.slice(1).map((b, i) => ({ kind: "segment", id: `${id}-${i}`, ax: line[i]![0], az: line[i]![1], bx: b[0], bz: b[1], radius, height, seeThrough: true }));
}

/** Pylons of the cable bridge, feet of their legs between road and pavement. */
export const PYLONS = [-1, 1].flatMap((end) => [-1, 1].map((side) => ({ x: VEHICLE_BRIDGES[0].x + end * 17, z: side * 6.6, side })));

/** Middle of a collider. */
const middleOf = (c: Collider): Point => (c.kind === "box" ? [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2] : c.kind === "segment" ? [(c.ax + c.bx) / 2, (c.az + c.bz) / 2] : [c.x, c.z]);
/**
 * Takes trees, lamps and small scenes off the plots of the car dealerships. Afterwards, not while they are laid out:
 * everything elsewhere keeps the place it has always had.
 */
const offLots = <T extends { x: number; z: number }>(list: readonly T[], room = 1): T[] => list.filter((p) => !keepsClear(p.x, p.z, room));

function build() {
  const { blocks: lots, towers } = split(layBlocks());
  const blocks = furnish(lots);
  const buildings: Footprint[] = [
    ...blocks.map((b) => ({ x: b.x, z: b.z, hx: b.width / 2, hz: b.depth / 2 })),
    ...towers.map((t) => ({ x: t.x, z: t.z, hx: footprintOf(t)[0] / 2, hz: footprintOf(t)[1] / 2 })),
  ];
  // Traffic lights, and the benches and lamps around the squares, keep their places.
  const reserved = [...trafficLights(), ...SQUARES.flatMap((s) => ringOf(s.radius - 2.2, 12).filter((_, i) => i % 3 !== 0).map(([dx, dz]) => ({ x: s.x + dx, z: s.z + dz })))];
  const scenes = layDecor(blocks, [...buildings, ...reserved.map(({ x, z }) => ({ x, z, hx: 0.6, hz: 0.6 }))]);
  // The box around a turned piece.
  const solids: Footprint[] = [...buildings, ...scenes.footprints.map((f) => {
    const [c, s] = [Math.abs(Math.cos(f.yaw)), Math.abs(Math.sin(f.yaw))];
    return { x: f.x, z: f.z, hx: f.hx * c + f.hz * s - 0.6, hz: f.hx * s + f.hz * c - 0.6 };
  })];
  const grown: DecorItem[] = [];
  const laid = layProps(solids, blocks, grown);
  const railings = layRailings();
  const garden = laySeasons(solids, [...laid, ...grown]);
  const firs: DecorItem[] = [];
  const forest = layForest(firs);
  const sites = dealershipSites();
  const props = offLots(laid);
  const plants = offLots(grown, 2.5);
  // A piece goes when any of it would reach onto a plot, and what it is solid with goes with it.
  const gone = new Set(scenes.items.filter((i) => keepsClear(i.x, i.z, Math.max(1, (Math.max(sizeOf(i.piece)[0], sizeOf(i.piece)[2]) * i.scale) / 2))));
  const decor = {
    ...scenes,
    items: [...scenes.items.filter((i) => !gone.has(i)), ...sites.flatMap((s) => s.decor)],
    slabs: offLots(scenes.slabs),
    colliders: scenes.colliders.filter((c) => {
      const [x, z] = middleOf(c);
      return !keepsClear(x, z) && ![...gone].some((i) => Math.hypot(i.x - x, i.z - z) < 0.05);
    }),
  };
  const seasonal: SeasonalLayout = {
    ...garden, trees: offLots(garden.trees), flowers: offLots(garden.flowers), bushes: offLots(garden.bushes), snowmen: offLots(garden.snowmen), festiveTrees: offLots(garden.festiveTrees), presents: offLots(garden.presents),
  };
  const colliders: Collider[] = [
    ...blocks.map((b): Collider => ({ kind: "box", id: b.id, minX: b.x - b.width / 2, maxX: b.x + b.width / 2, minZ: b.z - b.depth / 2, maxZ: b.z + b.depth / 2, height: b.y + b.height })),
    ...towers.map((t, i): Collider => {
      const [w, d] = footprintOf(t);
      return { kind: "box", id: `open-tower-${i}`, minX: t.x - w / 2, maxX: t.x + w / 2, minZ: t.z - d / 2, maxZ: t.z + d / 2, height: t.y + t.height };
    }),
    ...propColliders(props, "open-prop"),
    ...decor.colliders,
    ...sites.flatMap((s) => s.colliders),
    ...plants.map((t, i): Collider => ({ kind: "cylinder", id: `open-tree-${i}`, x: t.x, z: t.z, radius: 0.28 * t.scale, height: t.y + 5, seeThrough: true })),
    ...seasonal.trees.map((t, i): Collider => ({ kind: "cylinder", id: `open-season-tree-${i}`, x: t.x, z: t.z, radius: 0.24 * t.scale, height: t.y + 5, seeThrough: true })),
    ...ROUNDABOUTS.map((r): Collider => ({ kind: "cylinder", id: `open-roundabout-${r.id}`, x: r.x, z: r.z, radius: r.island, height: baseHeight(r.x, r.z) + 0.55, seeThrough: true })),
    ...PYLONS.map((p, i): Collider => ({ kind: "cylinder", id: `open-pylon-${i}`, x: p.x, z: p.z, radius: 0.75, height: 30, seeThrough: true })),
    ...railings.map((r, i): Collider => ({ kind: "segment", id: `open-railing-${i}`, ax: r.a[0], az: r.a[1], bx: r.b[0], bz: r.b[1], radius: 0.12, height: Math.max(r.ya, r.yb) + 1.2, seeThrough: true })),
    ...shoreLines().flatMap((l) => chain(`open-${l.id}`, l.points, l.closed, 0.4, l.top)),
    // The end of the world: unseen, half way up the first wooded slope.
    ...chain("open-perimeter", roundedLoop(PERIMETER, 12), true, 1.2, 200),
  ];
  return { blocks, towers, props, forest, decor, plants: [...plants, ...firs], furniture: readyMade(props), railings, seasonal, colliders };
}

/** Street furniture that the open world draws with ready-made models, on the places and with the solids of the kit's pieces. */
export const READY_MADE: Partial<Record<string, DecorPiece>> = { Bench: "bench", Plaza_Lamp: "lamp-post", Street_Light: "street-light", Traffic_Light: "traffic-light" };
const readyMade = (props: readonly PropPlacement[]): DecorItem[] =>
  props.flatMap(({ piece, x, y, z, yaw, scale }) => (READY_MADE[piece] ? [{ piece: READY_MADE[piece], x, y, z, yaw, scale }] : []));

export type OpenLayout = ReturnType<typeof build>;
let cached: OpenLayout | null = null;
/** Takes over a layout that a worker has made (prepareLayout.ts). */
export function adoptLayout(layout: OpenLayout): void {
  cached ??= layout;
}
/** Everything that stands in the open world. Laid out once, the same for every quality tier. */
export const openLayout = () => (cached ??= build());

/** Kit pieces of the buildings, lifted to their ground. */
export function buildingPieces(blocks: readonly OpenBlock[]): KitPlacement[] {
  return blocks.flatMap((b, i) => b.model ? [] : stackBuilding(b, i, b.yaw).map((p) => ({ ...p, y: p.y + b.y, tint: p.piece === "Pad" ? p.tint : b.tint })));
}

/** Lights over the ground floors of the gallery quarter and the waterfront at New Year, on the side of the entrance. */
export const openStrings = (): LightString[] =>
  openLayout().blocks.filter((b) => b.area === "shopping" || b.area === "waterfront").flatMap((b) => {
    const [sin, cos] = [Math.round(Math.sin(b.yaw)), Math.round(Math.cos(b.yaw))];
    const out = (sin ? b.width : b.depth) / 2 + 0.32;
    const half = (sin ? b.depth : b.width) / 2;
    const [mx, mz] = [b.x + sin * out, b.z + cos * out];
    return stringsBetween([mx - cos * half, mz + sin * half], [mx + cos * half, mz - sin * half], b.y + STRING_HEIGHT);
  });

/** Trees and other growing or lying things of the New Year that block the way. */
export const festiveColliders = (): Collider[] =>
  openLayout().seasonal.festiveTrees.map(({ x, y, z, scale }, i) => ({ kind: "cylinder", id: `open-new-year-tree-${i}`, x, z, radius: 0.24 * scale, height: y + scale, seeThrough: true }));
