import type { CityBlock } from "../components/cityLayout";
import { surfaceAt } from "./streets";

/** Sizes the kit pieces are modelled at (scripts/blender/city_kit.py). */
export const KIT = { footprint: 9, base: 4.2, storey: 3.6, roof: 1 } as const;

export type BuildingStyle = "A" | "B" | "C" | "D";
export type BuildingPiece = `${"Base" | "Storey" | "Storey2" | "Roof"}_${BuildingStyle}` | "Pad";

export interface StackedPiece {
  piece: BuildingPiece;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: readonly [number, number, number];
  /** Wall tint, multiplied with the material colour. */
  tint: string;
}

const TINTS: Record<BuildingStyle, readonly string[]> = {
  A: ["#ffffff", "#f7e6cf", "#e6ecf5", "#f0d3bd"],
  B: ["#ffffff", "#f4e9da", "#dfe6ea"],
  C: ["#ffffff", "#dce5ef", "#f3ece2"],
  D: ["#f1e2d2", "#ffffff", "#d9e0e4"],
};
const MID_RISE: readonly BuildingStyle[] = ["A", "B", "D", "C", "B"];

const SIDES = [
  { yaw: 0, dx: 0, dz: 1 },
  { yaw: Math.PI / 2, dx: 1, dz: 0 },
  { yaw: Math.PI, dx: 0, dz: -1 },
  { yaw: -Math.PI / 2, dx: -1, dz: 0 },
] as const;

/** Heading of the side that reaches paving first: that is where the entrance goes. */
export function frontYaw(block: CityBlock): number {
  let best = 0;
  let bestDistance = 40;
  for (const side of SIDES) {
    const wall = side.dx ? block.width / 2 : block.depth / 2;
    for (let d = 0.5; d < bestDistance; d += 0.5) {
      if (surfaceAt(block.x + side.dx * (wall + d), block.z + side.dz * (wall + d)) === null) continue;
      best = side.yaw;
      bestDistance = d;
    }
  }
  return best;
}

function styleOf(block: CityBlock, index: number): BuildingStyle {
  if (block.height > 19) return index % 3 === 0 ? "A" : "C";
  if (block.height < 10) return index % 2 === 0 ? "D" : "B";
  return MID_RISE[index % MID_RISE.length] ?? "A";
}

/**
 * Turns a city block into kit pieces: ground floor, as many storeys as fit, roof. The walls fill the
 * block's footprint and the parapet ends at its height, so colliders and the 2D map stay valid.
 */
export function stackBuilding(block: CityBlock, index: number): StackedPiece[] {
  const yaw = frontYaw(block);
  const style = styleOf(block, index);
  const tints = TINTS[style];
  const tint = tints[(index * 7 + block.accent) % tints.length] ?? "#ffffff";
  const turned = Math.abs(Math.sin(yaw)) > 0.5;
  const sx = (turned ? block.depth : block.width) / KIT.footprint;
  const sz = (turned ? block.width : block.depth) / KIT.footprint;
  const storeys = Math.max(0, Math.round((block.height - KIT.base - KIT.roof) / KIT.storey));
  const sy = block.height / (KIT.base + KIT.roof + storeys * KIT.storey);

  const piece = (name: BuildingPiece, y: number, turn = 0): StackedPiece => ({
    piece: name,
    x: block.x,
    y,
    z: block.z,
    yaw: yaw + turn,
    scale: [sx, sy, sz],
    tint,
  });
  const pieces: StackedPiece[] = [piece(`Base_${style}`, 0)];
  for (let i = 0; i < storeys; i += 1) {
    // Two window patterns, each usable front to back: four floors before one repeats.
    const pattern = (i + index) % 4;
    pieces.push(piece(`${pattern % 2 ? "Storey2" : "Storey"}_${style}`, (KIT.base + i * KIT.storey) * sy, pattern > 1 ? Math.PI : 0));
  }
  pieces.push(piece(`Roof_${style}`, block.height - KIT.roof * sy));
  // Plots of neighbours can overlap: a few millimetres between them avoid flicker.
  pieces.push({ ...piece("Pad", 0.012 + (index % 6) * 0.003), scale: [sx, 1, sz], tint: "#ffffff" });
  return pieces;
}
