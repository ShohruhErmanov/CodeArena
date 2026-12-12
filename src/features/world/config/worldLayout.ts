import { boxCollider, type Collider, type CollisionWorld } from "@/features/character/physics/collision";
import { generateCityBlocks, type CityBlock, type ExclusionRect } from "../components/cityLayout";
import { BUILDINGS } from "./buildings";
import { DISTRICTS } from "./districts";

/** Half-size of the walkable world square, metres. */
export const WORLD_HALF_EXTENT = 150;
export const PLAZA_RADIUS = 24;
export const PLAZA_DECK_HEIGHT = 0.3;

const MARGIN = 8;

function rectAround(center: readonly [number, number], size: readonly [number, number], margin: number): ExclusionRect {
  return {
    minX: center[0] - size[0] / 2 - margin,
    maxX: center[0] + size[0] / 2 + margin,
    minZ: center[1] - size[1] / 2 - margin,
    maxZ: center[1] + size[1] / 2 + margin,
  };
}

/**
 * Areas kept free of placeholder blocks: the whole active Tech District (its
 * real buildings and walkways), every landmark with a walking margin, and the
 * Marketplace boulevard.
 */
export const PLACEHOLDER_EXCLUSIONS: readonly ExclusionRect[] = (() => {
  const tech = DISTRICTS.tech.bounds;
  const market = DISTRICTS.marketplace.bounds;
  const zones: ExclusionRect[] = [];
  if (tech.kind === "rect") zones.push({ minX: tech.minX - MARGIN, maxX: tech.maxX, minZ: tech.minZ, maxZ: tech.maxZ + MARGIN });
  if (market.kind === "rect") zones.push({ minX: market.minX, maxX: market.maxX, minZ: market.minZ, maxZ: market.maxZ });
  for (const building of BUILDINGS) {
    if (building.id === "developer-tower") continue;
    zones.push(rectAround(building.center, building.size, MARGIN + 4));
  }
  return zones;
})();

/** The placeholder skyline for a quality tier: shared by the 3D scene, the colliders and the 2D map. */
export function cityBlocksFor(count: number): CityBlock[] {
  return generateCityBlocks(count, undefined, PLACEHOLDER_EXCLUSIONS);
}

/** Static collision world: buildings, placeholder blocks, the plaza deck and the world edge. */
export function buildCollisionWorld(blockCount: number): CollisionWorld {
  const colliders: Collider[] = BUILDINGS.map((b) =>
    b.round
      ? { kind: "cylinder", id: b.id, x: b.center[0], z: b.center[1], radius: b.size[0] / 2, height: b.height }
      : boxCollider(b.id, b.center, b.size, b.height),
  );
  cityBlocksFor(blockCount).forEach((block, index) => {
    colliders.push(boxCollider(`block-${index}`, [block.x, block.z], [block.width, block.depth], block.height));
  });
  return {
    colliders,
    walkables: [{ x: 0, z: 0, radius: PLAZA_RADIUS, height: PLAZA_DECK_HEIGHT }],
    bounds: { minX: -WORLD_HALF_EXTENT, maxX: WORLD_HALF_EXTENT, minZ: -WORLD_HALF_EXTENT, maxZ: WORLD_HALF_EXTENT },
  };
}
