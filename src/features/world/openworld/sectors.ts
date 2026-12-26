import type { KitPlacement } from "@/three/kit/kitBatches";
import type { QualityProfile } from "../config/quality";
import { buildingPieces, openLayout, READY_MADE } from "./layout";

/** Everything that stands in the open world is loaded square by square around the player. */
const SECTOR = 350;

export interface Sector {
  id: string;
  /** What it holds lies within this rectangle. */
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  buildings: KitPlacement[];
  props: KitPlacement[];
}

type Tier = QualityProfile["tier"];
/** Metres at which things are drawn at all; the fog hides the rest. */
export const VIEW: Record<Tier, { building: number; tree: number; plain: number; treeFar: number; buildingFar: number }> = {
  low: { building: 230, tree: 120, plain: 120, treeFar: 11, buildingFar: 24 },
  medium: { building: 340, tree: 230, plain: 230, treeFar: 26, buildingFar: 44 },
  high: { building: 450, tree: 330, plain: 330, treeFar: 36, buildingFar: 62 },
};

export function buildSectors(tier: Tier): Sector[] {
  const { blocks, props, forest } = openLayout();
  const view = VIEW[tier];
  const sectors = new Map<string, Sector>();
  const at = (x: number, z: number): Sector => {
    const id = `${Math.floor((x + SECTOR / 2) / SECTOR)}:${Math.floor((z + SECTOR / 2) / SECTOR)}`;
    let sector = sectors.get(id);
    if (!sector) sectors.set(id, (sector = { id, minX: x, maxX: x, minZ: z, maxZ: z, buildings: [], props: [] }));
    sector.minX = Math.min(sector.minX, x);
    sector.maxX = Math.max(sector.maxX, x);
    sector.minZ = Math.min(sector.minZ, z);
    sector.maxZ = Math.max(sector.maxZ, z);
    return sector;
  };
  for (const p of buildingPieces(blocks)) {
    at(p.x, p.z).buildings.push(p.piece === "Pad" ? p : { ...p, far: { piece: `Far_${p.piece.replace("Storey2", "Storey")}`, beyond: view.buildingFar } });
  }
  for (const p of [...props, ...forest]) {
    // Drawn from the ready-made models instead (components/Decor.tsx).
    if (READY_MADE[p.piece] || (tier === "low" && p.piece === "Bush")) continue;
    if (p.piece !== "Street_Tree") at(p.x, p.z).props.push(p);
    else at(p.x, p.z).props.push(tier === "low" ? { ...p, piece: "Tree_Lite" } : { ...p, far: { piece: "Tree_Lite", beyond: view.treeFar } });
  }
  return [...sectors.values()];
}

export const distanceTo = (s: Pick<Sector, "minX" | "maxX" | "minZ" | "maxZ">, x: number, z: number) =>
  Math.hypot(Math.max(s.minX - x, 0, x - s.maxX), Math.max(s.minZ - z, 0, z - s.maxZ));

/** The step from `before` towards `wanted`: everything that goes, but only the nearest one that comes. Several at once would be felt. */
export function stepSectors(sectors: readonly Sector[], before: ReadonlySet<string>, wanted: ReadonlySet<string>, x: number, z: number): ReadonlySet<string> {
  const coming = sectors.filter((s) => wanted.has(s.id) && !before.has(s.id)).sort((a, b) => distanceTo(a, x, z) - distanceTo(b, x, z));
  if (coming.length < 2) return wanted;
  return new Set([...[...before].filter((id) => wanted.has(id)), coming[0]!.id]);
}

/** Which sectors to keep: loaded a little before they can be seen, dropped only well after. */
export function nextSectors(sectors: readonly Sector[], loaded: ReadonlySet<string>, x: number, z: number, reach: number): ReadonlySet<string> {
  const next = new Set(sectors.filter((s) => distanceTo(s, x, z) < reach + (loaded.has(s.id) ? 70 : 20)).map((s) => s.id));
  return next.size === loaded.size && [...next].every((id) => loaded.has(id)) ? loaded : next;
}
