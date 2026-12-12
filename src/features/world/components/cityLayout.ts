import { createRandom, randomBetween } from "@/three/utils/random";

export interface CityBlock {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  /** 0 = electric blue accent, 1 = violet accent. */
  accent: 0 | 1;
}

/** Axis-aligned area kept free of placeholder blocks (real buildings, walkways). */
export interface ExclusionRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const PLAZA_CLEARANCE = 38;
const AVENUE_HALF_WIDTH = 9;
const DISTRICT_RADIUS = 125;

/**
 * Deterministic placeholder skyline: blocks on a jittered grid, keeping the plaza
 * and the four avenues clear. Taller blocks sit nearer the centre so the
 * Developer Tower stays the focal point. Placeholder only: real company
 * buildings replace these in later phases.
 */
export function generateCityBlocks(count: number, seed = 20261212, exclusions: readonly ExclusionRect[] = []): CityBlock[] {
  const random = createRandom(seed);
  const blocks: CityBlock[] = [];
  const spacing = 16;
  const cells: Array<[number, number]> = [];
  for (let gx = -8; gx <= 8; gx += 1) {
    for (let gz = -8; gz <= 8; gz += 1) cells.push([gx * spacing, gz * spacing]);
  }
  // Shuffle deterministically, then take cells that pass the clearance rules.
  for (let i = cells.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = cells[i];
    const b = cells[j];
    if (a && b) {
      cells[i] = b;
      cells[j] = a;
    }
  }
  for (const [cx, cz] of cells) {
    if (blocks.length >= count) break;
    const x = cx + randomBetween(random, -3, 3);
    const z = cz + randomBetween(random, -3, 3);
    const distance = Math.hypot(x, z);
    if (distance < PLAZA_CLEARANCE || distance > DISTRICT_RADIUS) continue;
    if (Math.abs(x) < AVENUE_HALF_WIDTH + 5 || Math.abs(z) < AVENUE_HALF_WIDTH + 5) continue;
    const width = randomBetween(random, 7, 11);
    const depth = randomBetween(random, 7, 11);
    const overlapsExclusion = exclusions.some(
      (r) => x + width / 2 > r.minX && x - width / 2 < r.maxX && z + depth / 2 > r.minZ && z - depth / 2 < r.maxZ,
    );
    if (overlapsExclusion) continue;
    const falloff = 1 - (distance - PLAZA_CLEARANCE) / (DISTRICT_RADIUS - PLAZA_CLEARANCE);
    blocks.push({
      x,
      z,
      width,
      depth,
      height: randomBetween(random, 6, 14) + falloff * randomBetween(random, 6, 22),
      accent: random() > 0.62 ? 1 : 0,
    });
  }
  return blocks;
}
