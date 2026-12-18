// Relative imports: the asset tests (tsconfig.node.json, no "@/" alias) read this module too.
import type { KitPlacement } from "../../../three/kit/kitBatches";
import { BUILDING, GATE, LESSON_PLOTS, NEIGHBORHOOD_IDS, NEIGHBORHOODS, type LessonPlot, type NeighborhoodId } from "./layout";

/** Same values as QualityTier in world/config/quality.ts (not imported: that module uses the "@/" alias). */
type QualityTier = "low" | "medium" | "high";

/** Width the kit pieces were modelled at (scripts/blender/frontend_city.py). */
export const KIT_WIDTH = 6;

/** Beyond these distances a building is drawn from its plain shells. */
export const FAR_BEYOND: Record<QualityTier, number> = { low: 28, medium: 45, high: 70 };

/** Wall tints per neighborhood: small variations so a lane does not look copy-pasted. */
const TINTS: Record<NeighborhoodId, readonly string[]> = {
  html: ["#f4f1ea", "#e9efe9", "#eef3f1", "#f2eee6"],
  css: ["#eceaf6", "#e6ebf6", "#efeaf3", "#e9eef8"],
  javascript: ["#ffffff", "#f3f1ec", "#ececf2", "#f6f3ea"],
};

function stack(plot: LessonPlot, tier: QualityTier): KitPlacement[] {
  const style = plot.neighborhood;
  const tint = TINTS[style][plot.lesson % TINTS[style].length];
  const scale = [plot.width / KIT_WIDTH, 1, 1] as const;
  const beyond = FAR_BEYOND[tier];
  const at = (part: "Base" | "Storey" | "Roof", y: number): KitPlacement => ({
    piece: `FE_${part}_${style}`,
    x: plot.x,
    y,
    z: plot.z,
    yaw: plot.yaw,
    scale,
    tint,
    far: { piece: `FE_Far_${part}_${style}`, beyond },
  });
  const pieces = [at("Base", 0)];
  for (let i = 0; i < plot.storeys; i++) pieces.push(at("Storey", BUILDING.base + i * BUILDING.storey));
  pieces.push(at("Roof", BUILDING.base + plot.storeys * BUILDING.storey));
  pieces.push({ piece: "FE_Console", x: plot.console[0], y: 0, z: plot.console[1], yaw: plot.yaw, scale: 1 });
  return pieces;
}

/** Every static piece of the FRONTEND city for a quality tier: ground, gate, arches, buildings and consoles. */
export function frontendKitPlacements(tier: QualityTier): KitPlacement[] {
  return [
    { piece: "FE_Ground", x: 0, y: 0, z: 0, yaw: 0, scale: 1 },
    { piece: "FE_Gate", x: GATE.x, y: 0, z: GATE.z, yaw: GATE.yaw, scale: 1 },
    ...NEIGHBORHOOD_IDS.map((id): KitPlacement => {
      const { arch } = NEIGHBORHOODS[id];
      return { piece: `FE_Arch_${id}`, x: arch.x, y: 0, z: arch.z, yaw: arch.yaw, scale: 1 };
    }),
    ...LESSON_PLOTS.flatMap((plot) => stack(plot, tier)),
  ];
}

/** Every piece name a tier uses: the kit file must contain all of them. */
export function frontendKitPieces(tier: QualityTier): string[] {
  return [...new Set(frontendKitPlacements(tier).flatMap((p) => [p.piece, ...(p.far ? [p.far.piece] : [])]))];
}
