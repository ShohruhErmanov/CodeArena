<<<<<<< HEAD
import { scooterColliders } from "@/features/scooter/runtime";
=======
import { GUIDE_COLLIDER } from "@/features/career/guidePlace";
>>>>>>> 6a014ddbf868d587a042d7bd8941416a915b2545
import { boxCollider, groundHeightAt, type CollisionWorld, type SolidCollider } from "@/features/character/physics/collision";
import { FRONTEND_EXCLUSIONS, frontendColliders } from "@/features/frontend-city/config/layout";
import { externalColliders } from "./externalPlacements";
import { trafficColliders } from "@/features/traffic/colliders";
import { vehicleColliders } from "@/features/vehicles/runtime";
import { generateCityBlocks, type CityBlock, type ExclusionRect } from "../components/cityLayout";
import { BACKEND_BOUNDS, BACKEND_SOLIDS, EXPRESS_TOWER } from "./backendDistrict";
import { CAMPUS_SOLIDS } from "./backendCampus";
import { GATE_SOLIDS } from "./backendGate";
import { BUILDINGS } from "./buildings";
import { DISTRICT_ORDER, DISTRICTS } from "./districts";
import { boundsOf, DISTRICT_COURTS, SETTING_FOOTPRINTS } from "./districtSettings";
import { streetColliders, streetProps, type PropPlacement } from "./streetProps";
import { pavingHeightAt, STREET_HEIGHTS, surfaceAt, TECH_PLATE } from "./streets";
import { festiveColliders, openLayout } from "../openworld/layout";
import { dealershipSites } from "../openworld/dealerships/site";
import { PERIMETER } from "../openworld/plan";
import { inOldCity, openGroundAt } from "../openworld/terrain";
import { FESTIVE_FOOT, layoutSeasons, TRUNK, type SeasonalLayout } from "../climate/seasonal/layout";

/** Half-size of the old city's square, metres. The open world around it is in ../openworld. */
export const WORLD_HALF_EXTENT = 150;
export const PLAZA_RADIUS = 24;
export const PLAZA_DECK_HEIGHT = STREET_HEIGHTS.deck;
/** Centre lines of the two Tech walkways (they cross) and the height of their top face. */
export const TECH_WALKWAY = { z: -72, x: 78, width: 6, height: 0.05 } as const;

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
    // The Backend District's own building is cleared with the whole district below, after the skyline is laid out.
    if (building.id === "developer-tower" || building.districtId === "backend") continue;
    zones.push(rectAround(building.center, building.size, MARGIN + 4));
  }
  return zones;
})();

/** The placeholder skyline for a quality tier: shared by the 3D scene, the colliders and the 2D map. */
export function cityBlocksFor(count: number): CityBlock[] {
  // Filtered afterwards, so the rest of the skyline stays exactly as it was.
  return generateCityBlocks(count, undefined, PLACEHOLDER_EXCLUSIONS).filter(
    (b) =>
      // The district courts, the Backend District and the FRONTEND learning city with the walk up to its gate.
      ![...DISTRICT_COURTS, BACKEND_BOUNDS, ...FRONTEND_EXCLUSIONS].some(
        (r) => b.x + b.width / 2 > r.minX - 1 && b.x - b.width / 2 < r.maxX + 1 && b.z + b.depth / 2 > r.minZ - 1 && b.z - b.depth / 2 < r.maxZ + 1,
      ),
  );
}

const insideAny = (rects: readonly ExclusionRect[], x: number, z: number) => rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);

/** Street furniture and planting. Laid out against the full skyline, so every quality tier has the same city. */
export const CITY_PROPS: readonly PropPlacement[] = streetProps({
  solids: [
    ...BUILDINGS.filter((b) => b.id !== "expressjs-building").map((b) => rectAround(b.center, b.size, 0)),
    ...cityBlocksFor(Infinity).map((b) => rectAround([b.x, b.z], [b.width, b.depth], 0)),
    ...SETTING_FOOTPRINTS.map(boundsOf),
    // First of the Backend District's towers, as before it could be entered: the random planting follows this order.
    rectAround(EXPRESS_TOWER.center, EXPRESS_TOWER.size, 0),
    ...BACKEND_SOLIDS,
  ],
  clear: [
    // A lamp here would stand in front of the Arena's scoreboard for everyone who arrives.
    { x: -45.9, z: 39.5, radius: 1 },
    ...BUILDINGS.map((b) => ({ x: b.center[0], z: b.center[1] + b.size[1] / 2 + 3, radius: 3.4 })),
    ...DISTRICT_ORDER.map((id) => {
      const [x, z] = DISTRICTS[id].navigation.entryPoint;
      return { x, z, radius: 2.5 };
    }),
    // Where the camera stands behind an arriving player: no tree may fill the first view.
    ...DISTRICT_ORDER.flatMap((id) => {
      const { entryPoint: [x, z], entryYaw } = DISTRICTS[id].navigation;
      return [3, 7].map((back) => ({ x: x - Math.sin(entryYaw) * back, z: z - Math.cos(entryYaw) * back, radius: 3.6 }));
    }),
  ],
  // Where the camera stands behind a player at a door: the sign above it must be readable.
  views: BUILDINGS.flatMap((b) => [8, 12.5].map((out) => ({ x: b.center[0], z: b.center[1] + b.size[1] / 2 + out, radius: 3.8 }))),
  // Loose planting would grow through the FRONTEND city's lanes. Filtered afterwards, so nothing else moves.
}).filter((p) => !((p.piece === "Grass" || p.piece === "Bush") && insideAny(FRONTEND_EXCLUSIONS, p.x, p.z)));

/** Everything solid that stands in the city whatever the season. */
function permanentColliders(blockCount: number): SolidCollider[] {
  const colliders: SolidCollider[] = BUILDINGS.map((b) =>
    b.round
      ? { kind: "cylinder", id: b.id, x: b.center[0], z: b.center[1], radius: b.size[0] / 2, height: b.height }
      : boxCollider(b.id, b.center, b.size, b.height),
  );
  cityBlocksFor(blockCount).forEach((block, index) => {
    colliders.push(boxCollider(`block-${index}`, [block.x, block.z], [block.width, block.depth], block.height));
  });
  colliders.push(...streetColliders(CITY_PROPS));
  for (const solid of BACKEND_SOLIDS) {
    colliders.push(boxCollider(solid.id, [(solid.minX + solid.maxX) / 2, (solid.minZ + solid.maxZ) / 2], [solid.maxX - solid.minX, solid.maxZ - solid.minZ], solid.height));
  }
  // Not in CITY_PROPS above: its random planting follows the list of solids, and the rest of the city stays as it is.
  for (const { id, minX, maxX, minZ, maxZ, height } of [...CAMPUS_SOLIDS, ...GATE_SOLIDS]) {
    colliders.push({ kind: "box", id, minX, maxX, minZ, maxZ, height, seeThrough: true });
  }
  colliders.push(...frontendColliders());
  colliders.push(...externalColliders());
  return colliders;
}

function edgeDistance(c: SolidCollider, x: number, z: number): number {
  if (c.kind === "cylinder") return Math.hypot(x - c.x, z - c.z) - c.radius;
  return Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - z, 0, z - c.maxZ));
}

/** Trees, flower beds and New Year trees of the seasons, on lawns nobody has to cross. */
export const SEASONAL: SeasonalLayout = (() => {
  const solids = permanentColliders(Infinity);
  const doors = BUILDINGS.map((b) => ({ x: b.center[0], z: b.center[1] + b.size[1] / 2 + 5, radius: 9 }));
  // Where players arrive, and where the camera then stands behind them.
  const arrivals = DISTRICT_ORDER.flatMap((id) => {
    const { entryPoint: [x, z], entryYaw } = DISTRICTS[id].navigation;
    return [0, 4, 8].map((back) => ({ x: x - Math.sin(entryYaw) * back, z: z - Math.cos(entryYaw) * back, radius: 4 }));
  });
  const kept: readonly ExclusionRect[] = [BACKEND_BOUNDS, ...FRONTEND_EXCLUSIONS, TECH_PLATE, ...SETTING_FOOTPRINTS.map(boundsOf)];
  const around = (x: number, z: number, reach: number) =>
    Array.from({ length: 12 }, (_, k) => surfaceAt(x + Math.sin((k * Math.PI) / 6) * reach, z + Math.cos((k * Math.PI) / 6) * reach));
  const limit = WORLD_HALF_EXTENT - 8;
  return layoutSeasons({
    half: limit,
    arrivals: DISTRICT_ORDER.map((id) => DISTRICTS[id].navigation.entryPoint),
    isLawn: (x, z, room) =>
      Math.max(Math.abs(x), Math.abs(z)) + room < limit &&
      surfaceAt(x, z) === null &&
      around(x, z, room).every((s) => s === null) &&
      !kept.some((r) => x > r.minX - room && x < r.maxX + room && z > r.minZ - room && z < r.maxZ + room) &&
      [...doors, ...arrivals].every((c) => Math.hypot(x - c.x, z - c.z) > c.radius + room) &&
      solids.every((c) => edgeDistance(c, x, z) > room),
    isNearPaving: (x, z, reach) => [reach / 3, (reach * 2) / 3, reach].some((r) => around(x, z, r).some((s) => s !== null)),
  });
})();

/**
 * Static collision world: buildings, city blocks, street furniture, the Backend District, the plaza deck and the world
 * edge; during the New Year holidays its decorated trees too.
 */
export function buildCollisionWorld(blockCount: number, newYear = false): CollisionWorld<SolidCollider> {
  const colliders = permanentColliders(blockCount);
  SEASONAL.trees.forEach(({ x, z, scale }, i) => colliders.push({ kind: "cylinder", id: `season-tree-${i}`, x, z, radius: TRUNK * scale, height: 5, seeThrough: true }));
  if (newYear) {
    SEASONAL.festiveTrees.forEach(({ x, z, scale }, i) => colliders.push({ kind: "cylinder", id: `new-year-tree-${i}`, x, z, radius: FESTIVE_FOOT * scale, height: scale, seeThrough: true }));
  }
  // Drivable cars and the scooter: the same collider objects every build, moved in place as the cars move.
  colliders.push(...vehicleColliders(), ...scooterColliders());
  return {
    colliders,
    walkables: [{ x: 0, z: 0, radius: PLAZA_RADIUS, height: PLAZA_DECK_HEIGHT }],
    bounds: { minX: -WORLD_HALF_EXTENT, maxX: WORLD_HALF_EXTENT, minZ: -WORLD_HALF_EXTENT, maxZ: WORLD_HALF_EXTENT },
  };
}

/** The city and the open world around it: what the player, the cars and the camera move in. */
export function buildOpenWorld(blockCount: number, newYear = false): CollisionWorld {
  const city = buildCollisionWorld(blockCount, newYear);
  return {
    ...city,
    colliders: [...city.colliders, ...openLayout().colliders, ...(newYear ? festiveColliders() : []), ...trafficColliders(), GUIDE_COLLIDER],
    surfaces: [...(city.surfaces ?? []), ...dealershipSites().flatMap((s) => s.floors)],
    terrain: openGroundAt,
    // Never reached: the barrier on the slopes stands well inside.
    bounds: { minX: PERIMETER.minX - 20, maxX: PERIMETER.maxX + 20, minZ: PERIMETER.minZ - 20, maxZ: PERIMETER.maxZ + 20 },
  };
}

/**
 * Height of thin paving that collision ignores (it treats everything but the plaza as 0).
 * Only for drawing: the character is shown standing on the paving, not sunk into it.
 */
export function surfaceLiftAt(x: number, z: number): number {
  // Around the city the ground itself has its paving on top (openGroundAt).
  if (!inOldCity(x, z)) return -Infinity;
  const tech = DISTRICTS.tech.bounds;
  if (tech.kind === "rect" && x >= tech.minX && x <= tech.maxX && z >= tech.minZ && z <= tech.maxZ) {
    const half = TECH_WALKWAY.width / 2;
    if (Math.abs(z - TECH_WALKWAY.z) <= half || Math.abs(x - TECH_WALKWAY.x) <= half) return TECH_WALKWAY.height;
  }
  return pavingHeightAt(x, z);
}

/** Height at which to draw the character: its simulated height, or the paving if that is higher. */
export function drawnHeight(position: { readonly x: number; readonly y: number; readonly z: number }): number {
  return Math.max(position.y, surfaceLiftAt(position.x, position.z));
}

/** Top of whatever is drawn under (x, z). */
export function visualGroundHeight(world: CollisionWorld, x: number, z: number, reach?: number): number {
  return Math.max(groundHeightAt(world, x, z, reach), surfaceLiftAt(x, z));
}
