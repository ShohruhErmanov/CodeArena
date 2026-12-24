import { boxCollider, type SolidCollider } from "@/features/character/physics/collision";
import { EXTERNAL_ASSETS_BY_ID, type ExternalAsset } from "@/three/loaders/externalAssets";
import type { DistrictId } from "./districts";
import data from "./external-placements.json";
import { isDrivableAsset } from "@/features/vehicles/config/vehicles";

/**
 * Where third-party models stand in the city. Data only: the scene, the colliders and the tests
 * read the same list. A placement streams in with its district, like the district's own models.
 */
export interface ExternalPlacement {
  /** Id in src/three/loaders/external-assets.json. */
  asset: string;
  district: DistrictId;
  x: number;
  z: number;
  y?: number;
  /** Radians about +Y; 0 keeps the model's own front (+Z). */
  yaw?: number;
  scale?: number;
  /** Blocks the player (default). Off for things one walks through, like rugs. */
  solid?: boolean;
}

export const EXTERNAL_PLACEMENTS: readonly ExternalPlacement[] = data.placements as ExternalPlacement[];

/**
 * Placements of assets that are ready to draw (optimised, with a file). Drivable cars are left out: their
 * placement is only where they start, and the vehicle system draws and collides them where they are.
 */
export function drawablePlacements(
  placements: readonly ExternalPlacement[] = EXTERNAL_PLACEMENTS,
  byId: ReadonlyMap<string, ExternalAsset> = EXTERNAL_ASSETS_BY_ID,
  drivable: (assetId: string) => boolean = isDrivableAsset,
): Array<ExternalPlacement & { model: ExternalAsset }> {
  return placements.flatMap((p) => {
    const model = byId.get(p.asset);
    return model?.path && model.optimized && !drivable(p.asset) ? [{ ...p, model }] : [];
  });
}

/** Footprint colliders from each model's measured size: boxes when square to the axes, otherwise a circle around it. */
export function externalColliders(
  placements: readonly ExternalPlacement[] = EXTERNAL_PLACEMENTS,
  byId: ReadonlyMap<string, ExternalAsset> = EXTERNAL_ASSETS_BY_ID,
  drivable: (assetId: string) => boolean = isDrivableAsset,
): SolidCollider[] {
  return drawablePlacements(placements, byId, drivable)
    .filter((p) => p.solid !== false)
    .map((p, i) => {
      const size = p.model.optimized!.size;
      const s = p.scale ?? 1;
      const yaw = p.yaw ?? 0;
      const quarter = Math.abs(Math.sin(2 * yaw)) < 1e-3;
      const height = size.height * s + (p.y ?? 0);
      const id = `external-${p.asset}-${i}`;
      if (quarter) {
        const turned = Math.abs(Math.sin(yaw)) > 0.5;
        const w = (turned ? size.depth : size.width) * s;
        const d = (turned ? size.width : size.depth) * s;
        return { ...boxCollider(id, [p.x, p.z], [w, d], height), seeThrough: true as const };
      }
      return { kind: "cylinder" as const, id, x: p.x, z: p.z, radius: (Math.max(size.width, size.depth) * s) / 2, height, seeThrough: true as const };
    });
}
