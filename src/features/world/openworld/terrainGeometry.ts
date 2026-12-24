import { BufferAttribute, BufferGeometry } from "three";
import { LAKES, PERIMETER, RIVER, riverHalf } from "./plan";
import { carveAt, lakeRatio, landHeight, outside, riverDistance, smooth } from "./terrain";

/** Side of one tile of ground; the old city is exactly the middle tile and keeps its own flat ground. */
export const TILE = 300;
const TILES = 3;
/** How far down the edge of a tile hangs, to hide the seam to a neighbour with a coarser grid. */
const SKIRT = 4;

export interface Tile {
  x: number;
  z: number;
  /** Beyond everything a player can reach: only its outline against the sky matters. */
  remote: boolean;
}

export const TERRAIN_TILES: readonly Tile[] = Array.from({ length: (2 * TILES + 1) ** 2 }, (_, i): Tile => {
  const [cx, cz] = [(i % (2 * TILES + 1)) - TILES, Math.floor(i / (2 * TILES + 1)) - TILES];
  return { x: cx * TILE, z: cz * TILE, remote: Math.max(Math.abs(cx), Math.abs(cz)) === TILES };
}).filter((t) => t.x !== 0 || t.z !== 0);

/** One tile of ground with `cells` squares on a side. `ground`: how much rock and how much sand shows through the grass. */
export function buildTile({ x: cx, z: cz }: Tile, cells: number): BufferGeometry {
  const size = TILE / cells;
  const wide = cells + 3;
  const left = cx - TILE / 2;
  const top = cz - TILE / 2;
  // One row more on every side, so normals agree across tiles.
  const heights = new Float32Array(wide * wide);
  for (let k = 0; k < wide; k += 1) for (let i = 0; i < wide; i += 1) heights[k * wide + i] = landHeight(left + (i - 1) * size, top + (k - 1) * size);
  const h = (i: number, k: number) => heights[(k + 1) * wide + i + 1]!;

  const side = cells + 1;
  const edge: [number, number][] = [];
  for (let i = 0; i < cells; i += 1) edge.push([i, 0]);
  for (let i = 0; i < cells; i += 1) edge.push([cells, i]);
  for (let i = cells; i > 0; i -= 1) edge.push([i, cells]);
  for (let i = cells; i > 0; i -= 1) edge.push([0, i]);
  const count = side * side + edge.length;
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const ground = new Float32Array(count * 2);
  const put = (n: number, i: number, k: number, drop: number) => {
    const [x, z, y] = [left + i * size, top + k * size, h(i, k)];
    const [dx, dz] = [(h(i + 1, k) - h(i - 1, k)) / (2 * size), (h(i, k + 1) - h(i, k - 1)) / (2 * size)];
    const l = Math.hypot(dx, 1, dz);
    position.set([x, y - drop, z], n * 3);
    normal.set([-dx / l, 1 / l, -dz / l], n * 3);
    uv.set([x, z], n * 2);
    const slope = Math.hypot(dx, dz);
    const wild = smooth(20, 70, outside(PERIMETER, x, z));
    const beach = Math.max(1 - smooth(riverHalf(z) + RIVER.bank * 0.55, riverHalf(z) + RIVER.bank * 0.95, riverDistance(x, z)), ...LAKES.map((lake) => 1 - smooth(1.06, 1.18, lakeRatio(lake, x, z))));
    ground.set([Math.max(smooth(0.5, 0.9, slope) * wild, smooth(60, 120, y)), carveAt(x, z) > 0 ? beach : 0], n * 2);
  };
  for (let k = 0; k < side; k += 1) for (let i = 0; i < side; i += 1) put(k * side + i, i, k, 0);
  edge.forEach(([i, k], n) => put(side * side + n, i, k, SKIRT));

  const index: number[] = [];
  for (let k = 0; k < cells; k += 1) {
    for (let i = 0; i < cells; i += 1) {
      const a = k * side + i;
      index.push(a, a + side, a + 1, a + 1, a + side, a + side + 1);
    }
  }
  edge.forEach(([i, k], n) => {
    const next = (n + 1) % edge.length;
    const [j, m] = edge[next]!;
    const [a, b, c, d] = [k * side + i, m * side + j, side * side + n, side * side + next];
    index.push(a, b, c, b, d, c);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setAttribute("ground", new BufferAttribute(ground, 2));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}
