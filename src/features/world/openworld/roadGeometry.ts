import type { BufferGeometry } from "three";
import { STREET_HEIGHTS } from "../config/streets";
import { openLayout, PYLONS } from "./layout";
import { MeshBuilder, type Vec } from "./meshBuilder";
import { CITY_EDGE, LAKES, LIFT, RIVER, riverHalf, riverX, ROADS, ROUNDABOUTS, shoreFactor, SQUARES, VEHICLE_BRIDGES, type Point, type RoadSpec } from "./plan";
import { archAt, baseHeight, carveAt, halfWidths, lakeLevel, landHeight, roadLength, roadsAt, smooth } from "./terrain";

/** What the roads and bridges are made of; each is one material. */
export type RoadLayer = "asphalt" | "paving" | "path" | "marking" | "wood" | "concrete" | "metal" | "kerb";
export interface RoadPart {
  layer: RoadLayer;
  geometry: BufferGeometry;
}

/** Side of the squares the roads are cut into, so that what is behind the camera is not drawn. */
const SQUARE = 260;
/** Distance between two rows of vertices along a road. */
const STEP = 3;
const UP: Vec = [0, 1, 0];

class Builders {
  private readonly all = new Map<string, { layer: RoadLayer; mesh: MeshBuilder }>();
  at(layer: RoadLayer, x: number, z: number): MeshBuilder {
    const key = `${layer}:${Math.floor(x / SQUARE)}:${Math.floor(z / SQUARE)}`;
    let entry = this.all.get(key);
    if (!entry) this.all.set(key, (entry = { layer, mesh: new MeshBuilder() }));
    return entry.mesh;
  }
  build(): RoadPart[] {
    return [...this.all.values()].map(({ layer, mesh }) => ({ layer, geometry: mesh.build() }));
  }
}

interface Row {
  x: number;
  z: number;
  /** To the left of the direction of travel, lengthened in bends so the strip keeps its width. */
  lx: number;
  lz: number;
  along: number;
}

function rowsOf(road: RoadSpec): Row[] {
  const ends = road.closed ? [...road.points, road.points[0]!] : [...road.points];
  const line: Point[] = [ends[0]!];
  for (let i = 1; i < ends.length; i += 1) {
    const [a, b] = [ends[i - 1]!, ends[i]!];
    const count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
    for (let k = 1; k <= count; k += 1) line.push([a[0] + ((b[0] - a[0]) * k) / count, a[1] + ((b[1] - a[1]) * k) / count]);
  }
  let along = 0;
  return line.map(([x, z], i) => {
    const before = line[i - 1] ?? (road.closed ? line.at(-2)! : null);
    const after = line[i + 1] ?? (road.closed ? line[1]! : null);
    const direction = (from: Point, to: Point) => {
      const l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
      return [(to[0] - from[0]) / l, (to[1] - from[1]) / l] as const;
    };
    const u = before ? direction(before, [x, z]) : direction([x, z], after!);
    const v = after ? direction([x, z], after) : u;
    const [mx, mz] = [u[0] + v[0], u[1] + v[1]];
    const m = Math.hypot(mx, mz) || 1;
    const stretch = 1 / Math.max(0.5, (mx * u[0] + mz * u[1]) / m);
    if (i > 0) along += Math.hypot(x - line[i - 1]![0], z - line[i - 1]![1]);
    return { x, z, lx: (mz / m) * stretch, lz: (-mx / m) * stretch, along };
  });
}

const FREE = 5;
/** Metres to the nearest other road's carriageway or pavement, negative on it. */
function clearOf(road: RoadSpec, x: number, z: number, of: "road" | "walk"): number {
  let room = FREE;
  for (const other of roadsAt(x, z)) if (other.road !== road && other.road.kind !== "path") room = Math.min(room, other.distance - halfWidths(other.road, x, z)[of]);
  for (const r of ROUNDABOUTS) room = Math.min(room, Math.hypot(x - r.x, z - r.z) - r[of]);
  return room;
}
const clearOfIsland = (x: number, z: number) => ROUNDABOUTS.reduce((room, r) => Math.min(room, Math.hypot(x - r.x, z - r.z) - r.island), FREE);

/** Rises from the old city's road height to the open world's in the first metres outside it. */
const roadLift = (x: number, z: number) => {
  const t = smooth(CITY_EDGE, CITY_EDGE + 16, Math.max(Math.abs(x), Math.abs(z)));
  return STREET_HEIGHTS.road + (LIFT.road - STREET_HEIGHTS.road) * t;
};

interface Edge {
  p: Vec;
  room: number;
}
/** One strip between two rows: a surface that faces up. `left` and `right` as seen in the direction of travel. */
function strip(mesh: MeshBuilder, [l0, r0]: readonly [Edge, Edge], [l1, r1]: readonly [Edge, Edge]): void {
  if (Math.max(l0.room, r0.room, l1.room, r1.room) <= 0) return;
  mesh.quad([r0.p, r1.p, l1.p, l0.p], UP, [r0.room, r1.room, l1.room, l0.room]);
}
/** The side of a slab under an edge, `depth` metres down. Drawn from both sides. */
function wall(mesh: MeshBuilder, a: Edge, b: Edge, depth: number, normal: Vec, from: number, to: number): void {
  if (Math.max(a.room, b.room) <= 0) return;
  const down = ({ p }: Edge): Vec => [p[0], p[1] - depth, p[2]];
  mesh.quad([down(a), down(b), b.p, a.p], normal, [a.room, b.room, b.room, a.room], [[from, 0], [to, 0], [to, depth], [from, depth]]);
}

function layStreet(road: RoadSpec, out: Builders): void {
  const rows = rowsOf(road).map((row) => {
    const { road: half, walk } = halfWidths(road, row.x, row.z);
    const at = (offset: number, lift: (x: number, z: number) => number, room: (x: number, z: number) => number): Edge => {
      const [x, z] = [row.x + row.lx * offset, row.z + row.lz * offset];
      return { p: [x, baseHeight(x, z) + lift(x, z), z], room: room(x, z) };
    };
    const kerb = (x: number, z: number) => clearOf(road, x, z, "road");
    const paint = (x: number, z: number) => clearOf(road, x, z, "walk") - 2.9;
    const painted = (x: number, z: number) => roadLift(x, z) + 0.012;
    const lines = road.kind === "main" ? [-0.22, 0.22, half - 0.45, -half + 0.45] : [0];
    return {
      row,
      road: [half, 0, -half].map((o) => at(o, roadLift, clearOfIsland)),
      walks: [1, -1].map((side) => [half, walk].map((o) => at(o * side, () => LIFT.walk, kerb))),
      lines: lines.map((o) => [at(o + 0.07, painted, paint), at(o - 0.07, painted, paint)] as const),
      cut: carveAt(row.x, row.z),
    };
  });
  rows.slice(1).forEach((b, i) => {
    const a = rows[i]!;
    const { x, z, lx, lz } = a.row;
    const asphalt = out.at("asphalt", x, z);
    strip(asphalt, [a.road[0]!, a.road[1]!], [b.road[0]!, b.road[1]!]);
    strip(asphalt, [a.road[1]!, a.road[2]!], [b.road[1]!, b.road[2]!]);
    const bridge = Math.max(a.cut, b.cut) > 0.03;
    a.walks.forEach(([inner, outer], side) => {
      const s = side === 0 ? 1 : -1;
      const [inner1, outer1] = b.walks[side]!;
      const paving = out.at("paving", x, z);
      if (s > 0) strip(paving, [outer!, inner!], [outer1!, inner1!]);
      else strip(paving, [inner!, outer!], [inner1!, outer1!]);
      const kerb = out.at("kerb", x, z);
      wall(kerb, inner!, inner1!, 0.16, [-lx * s, 0, -lz * s], a.row.along, b.row.along);
      wall(bridge ? out.at("concrete", x, z) : kerb, outer!, outer1!, bridge ? 1.25 : 0.3, [lx * s, 0, lz * s], a.row.along, b.row.along);
    });
    if (bridge) underside(out, [a.walks[0]![1]!, a.walks[1]![1]!], [b.walks[0]![1]!, b.walks[1]![1]!], 1.25);
    a.lines.forEach(([l, r], n) => {
      // The outer lines of a main road run through; the middle is dashed on streets and double on main roads.
      if (road.kind === "street" && i % 2 === 0) return;
      strip(out.at("marking", x, z), [l, r], b.lines[n]!);
    });
  });
}

function underside(out: Builders, [l0, r0]: readonly [Edge, Edge], [l1, r1]: readonly [Edge, Edge], depth: number): void {
  const down = ({ p }: Edge): Vec => [p[0], p[1] - depth, p[2]];
  out.at("concrete", l0.p[0], l0.p[2]).quad([down(l0), down(l1), down(r1), down(r0)], [0, -1, 0]);
}

/** White stripes where the pavement of a crossing road goes on, one set on each arm of a junction. */
function layCrossings(road: RoadSpec, out: Builders): void {
  const line = rowsOf(road);
  let before: number | null = null;
  for (let i = 1; i < line.length; i += 1) {
    const [a, b] = [line[i - 1]!, line[i]!];
    const length = b.along - a.along;
    for (let s = 0; s < length; s += 0.25) {
      const [x, z] = [a.x + ((b.x - a.x) * s) / length, a.z + ((b.z - a.z) * s) / length];
      const room = clearOf(road, x, z, "walk") - 1.6;
      if (before !== null && before * room < 0 && Math.abs(before - room) < 1) {
        const [dx, dz] = [(b.x - a.x) / length, (b.z - a.z) / length];
        const half = halfWidths(road, x, z).road;
        for (let o = -half + 0.7; o <= half - 0.6; o += 1) {
          const corner = (along: number, across: number): Edge => {
            const [px, pz] = [x + dx * along + dz * across, z + dz * along - dx * across];
            return { p: [px, baseHeight(px, pz) + roadLift(px, pz) + 0.014, pz], room: 1 };
          };
          strip(out.at("marking", x, z), [corner(-1.2, o + 0.25), corner(-1.2, o - 0.25)], [corner(1.2, o + 0.25), corner(1.2, o - 0.25)]);
        }
      }
      before = room;
    }
  }
}

function layPath(road: RoadSpec, out: Builders): void {
  const half = 1.7;
  const rows = rowsOf(road).map((row) => ({
    row,
    edges: [half, -half].map((o): Edge => {
      const [x, z] = [row.x + row.lx * o, row.z + row.lz * o];
      const y = road.arch ? baseHeight(x, z) + archAt(road, row.along) : landHeight(x, z);
      return { p: [x, y + LIFT.path, z], room: clearOf(road, x, z, "walk") };
    }),
  }));
  rows.slice(1).forEach((b, i) => {
    const a = rows[i]!;
    const { x, z, lx, lz } = a.row;
    strip(out.at(road.arch ? "wood" : "path", x, z), [a.edges[0]!, a.edges[1]!], [b.edges[0]!, b.edges[1]!]);
    const sides = out.at(road.arch ? "concrete" : "kerb", x, z);
    const depth = road.arch ? 0.45 : 0.25;
    wall(sides, a.edges[0]!, b.edges[0]!, depth, [lx, 0, lz], a.row.along, b.row.along);
    wall(sides, a.edges[1]!, b.edges[1]!, depth, [-lx, 0, -lz], a.row.along, b.row.along);
    if (road.arch) underside(out, [a.edges[0]!, a.edges[1]!], [b.edges[0]!, b.edges[1]!], depth);
  });
}

const around = (cx: number, cz: number, radius: number, angle: number): Point => [cx + Math.sin(angle) * radius, cz + Math.cos(angle) * radius];

function layCircles(out: Builders): void {
  const parts = 72;
  const ring = (mesh: MeshBuilder, x: number, z: number, from: number, to: number, lift: number, room: (px: number, pz: number) => number) => {
    for (let i = 0; i < parts; i += 1) {
      const at = (radius: number, k: number): Edge => {
        const [px, pz] = around(x, z, radius, (k / parts) * Math.PI * 2);
        return { p: [px, baseHeight(px, pz) + lift, pz], room: room(px, pz) };
      };
      strip(mesh, [at(to, i), at(to, i + 1)], [at(from, i), at(from, i + 1)]);
    }
  };
  const side = (mesh: MeshBuilder, x: number, z: number, radius: number, lift: number, depth: number, sign: number, room: (px: number, pz: number) => number) => {
    for (let i = 0; i < parts; i += 1) {
      const at = (k: number): Edge => {
        const [px, pz] = around(x, z, radius, (k / parts) * Math.PI * 2);
        return { p: [px, baseHeight(px, pz) + lift, pz], room: room(px, pz) };
      };
      const middle = ((i + 0.5) / parts) * Math.PI * 2;
      const arc = (radius * Math.PI * 2) / parts;
      wall(mesh, at(i), at(i + 1), depth, [Math.sin(middle) * sign, 0, Math.cos(middle) * sign], i * arc, (i + 1) * arc);
    }
  };
  const open = () => 1;
  /** The pavement around a roundabout is open where a road comes in. */
  const beside = (x: number, z: number) => roadsAt(x, z).reduce((room, o) => (o.road.kind === "path" ? room : Math.min(room, o.distance - halfWidths(o.road, x, z).road)), FREE);
  for (const r of ROUNDABOUTS) {
    ring(out.at("asphalt", r.x, r.z), r.x, r.z, r.island, 14, LIFT.road + 0.004, open);
    ring(out.at("asphalt", r.x, r.z), r.x, r.z, 14, r.road, LIFT.road + 0.004, open);
    ring(out.at("paving", r.x, r.z), r.x, r.z, r.road, r.walk, LIFT.walk, beside);
    side(out.at("kerb", r.x, r.z), r.x, r.z, r.road, LIFT.walk, 0.16, -1, beside);
    side(out.at("kerb", r.x, r.z), r.x, r.z, r.walk, LIFT.walk, 0.3, 1, beside);
    // The island: a kerb, a paved rim, and grass inside it (drawn with the terrain's material).
    side(out.at("kerb", r.x, r.z), r.x, r.z, r.island, 0.4, 0.5, 1, open);
    ring(out.at("paving", r.x, r.z), r.x, r.z, r.island - 1, r.island, 0.4, open);
    for (let i = 0; i < parts; i += 2) {
      const at = (radius: number, k: number): Edge => {
        const [px, pz] = around(r.x, r.z, radius, (k / parts) * Math.PI * 2);
        return { p: [px, baseHeight(px, pz) + LIFT.road + 0.016, pz], room: 1 };
      };
      strip(out.at("marking", r.x, r.z), [at(14.07, i), at(14.07, i + 1)], [at(13.93, i), at(13.93, i + 1)]);
    }
  }
  for (const s of SQUARES) {
    ring(out.at("path", s.x, s.z), s.x, s.z, 0, s.radius / 2, LIFT.path + 0.006, open);
    ring(out.at("path", s.x, s.z), s.x, s.z, s.radius / 2, s.radius, LIFT.path + 0.006, open);
    side(out.at("kerb", s.x, s.z), s.x, s.z, s.radius, LIFT.path + 0.006, 0.25, 1, open);
  }
}

function layBridges(out: Builders): void {
  for (const { a, b, ya, yb, road } of openLayout().railings) {
    const tall = 1.05;
    const mesh = out.at("metal", a[0], a[1]);
    mesh.beam([a[0], ya, a[1]], [a[0], ya + tall, a[1]], 0.1);
    for (const h of road.arch ? [tall, 0.55] : [tall, 0.72, 0.38]) mesh.beam([a[0], ya + h, a[1]], [b[0], yb + h, b[1]], h === tall ? 0.12 : 0.05);
  }
  for (const bridge of VEHICLE_BRIDGES) {
    const top = (x: number) => baseHeight(x, bridge.z) - 1;
    for (const offset of bridge.style === "beam" ? [-15, 0, 15] : []) {
      const x = bridge.x + offset;
      const mesh = out.at("concrete", x, bridge.z);
      mesh.beam([x, landHeight(x, bridge.z) - 1, bridge.z], [x, top(x), bridge.z], 1.6, 13);
      mesh.beam([x, top(x) - 0.6, bridge.z - 8.6], [x, top(x) - 0.6, bridge.z + 8.6], 2.2, 1);
    }
  }
  const HEIGHT = 27;
  const deck = (x: number, z: number) => baseHeight(x, z) + LIFT.walk;
  for (const p of PYLONS) {
    const y = deck(p.x, p.z);
    const mesh = out.at("concrete", p.x, p.z);
    mesh.beam([p.x, landHeight(p.x, p.z) - 1, p.z], [p.x, y + HEIGHT, p.z], 1.3, 1.1);
    if (p.side > 0) for (const h of [HEIGHT - 1.4, 13]) mesh.beam([p.x, y + h, -p.z], [p.x, y + h, p.z], 1, 1.2);
    for (const reach of [-30, -24, -18, -12, -6, 6, 12, 17]) {
      const x = p.x + reach * Math.sign(VEHICLE_BRIDGES[0].x - p.x);
      const edge = p.side * 8.88;
      out.at("metal", x, p.z).beam([p.x, y + HEIGHT - 2 - (30 - Math.abs(reach)) * 0.2, p.z], [x, deck(x, edge) + 0.1, edge], 0.13);
    }
  }
  // Foot bridges over the river stand on two pairs of posts.
  for (const road of ROADS.filter((r) => r.arch)) {
    const [a, b] = [road.points[0]!, road.points.at(-1)!];
    const length = roadLength.get(road.id)!;
    const [ux, uz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    for (const share of [0.32, 0.68]) for (const side of [-1.2, 1.2]) {
      const [x, z] = [a[0] + ux * length * share - uz * side, a[1] + uz * length * share + ux * side];
      out.at("concrete", x, z).beam([x, landHeight(x, z) - 0.8, z], [x, baseHeight(x, z) + archAt(road, length * share) - 0.3, z], 0.45);
    }
  }
}

/** All roads, pavements, paths, markings and bridges, cut into squares. */
export function buildRoads(): RoadPart[] {
  const out = new Builders();
  for (const road of ROADS) {
    if (road.kind === "path") layPath(road, out);
    else {
      layStreet(road, out);
      layCrossings(road, out);
    }
  }
  layCircles(out);
  layBridges(out);
  return out.build();
}

/** Water surfaces. `room` carries the depth: shallow water is clear. */
export function buildWater(): BufferGeometry {
  const mesh = new MeshBuilder();
  const at = (x: number, z: number, level: number): Edge => ({ p: [x, level, z], room: level - landHeight(x, z) });
  const pour = (a: Edge, b: Edge, c: Edge, d: Edge) => mesh.quad([a.p, b.p, c.p, d.p], UP, [a.room, b.room, c.room, d.room]);
  const across = [-1, -0.8, -0.6, -0.3, 0, 0.3, 0.6, 0.8, 1];
  const reach = (z: number) => riverHalf(z) + RIVER.bank * 0.75;
  for (let z = -1050; z < 1050; z += 7) {
    for (let i = 1; i < across.length; i += 1) {
      const p = (share: number, pz: number) => at(riverX(pz) + share * reach(pz), pz, RIVER.level);
      pour(p(across[i - 1]!, z), p(across[i - 1]!, z + 7), p(across[i]!, z + 7), p(across[i]!, z));
    }
  }
  for (const lake of LAKES) {
    const level = lakeLevel(lake);
    const parts = 64;
    const rings = [0, 0.45, 0.8, 0.95, 1.05, 1.16];
    const p = (ratio: number, k: number) => {
      const a = (k / parts) * Math.PI * 2;
      const f = shoreFactor(lake, a) * ratio;
      return at(lake.x + Math.cos(a) * lake.rx * f, lake.z + Math.sin(a) * lake.rz * f, level);
    };
    for (let k = 0; k < parts; k += 1) for (let i = 1; i < rings.length; i += 1) pour(p(rings[i - 1]!, k), p(rings[i - 1]!, k + 1), p(rings[i]!, k + 1), p(rings[i]!, k));
  }
  return mesh.build();
}
