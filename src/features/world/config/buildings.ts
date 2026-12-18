import type { LandmarkAssetId } from "../../../three/loaders/assetRegistry";
import type { DistrictId } from "./districts";
import techLayout from "./tech-district.layout.json";

export interface Building {
  id: string;
  name: string;
  districtId: DistrictId;
  /** Footprint centre (x, z) and size (x, z) in metres; also the collision box. */
  center: readonly [number, number];
  size: readonly [number, number];
  height: number;
  /** Round buildings collide as cylinders (radius = size[0] / 2). */
  round?: boolean;
  /** Its detailed model; the simple one is in landmarks-far.glb (both from scripts/blender/landmark_buildings.py). */
  assetId: LandmarkAssetId;
}

function pair(value: readonly number[], field: string, id: string): readonly [number, number] {
  const [a, b] = value;
  if (value.length !== 2 || a === undefined || b === undefined) throw new Error(`tech-district.layout.json: ${id}.${field} must be [x, z]`);
  return [a, b];
}

const TECH_ASSETS: Record<string, LandmarkAssetId> = {
  "innovation-hub": "innovationHub",
  "cloud-data-center": "cloudDataCenter",
  "open-source-lab": "openSourceLab",
};

function techAsset(id: string): LandmarkAssetId {
  const asset = TECH_ASSETS[id];
  if (!asset) throw new Error(`tech-district.layout.json: ${id} has no model`);
  return asset;
}

/** The layout JSON is shared with Blender, so it is validated instead of cast. */
const techBuildings: Building[] = techLayout.buildings.map((b) => ({
  id: b.id,
  name: b.name,
  districtId: "tech",
  center: pair(b.center, "center", b.id),
  size: pair(b.size, "size", b.id),
  height: b.height,
  assetId: techAsset(b.id),
}));

/** Every solid building in the city. Colliders, interactions and the 2D map derive from this list. */
export const BUILDINGS: readonly Building[] = [
  {
    id: "developer-tower",
    name: "Developer Tower",
    districtId: "central-plaza",
    center: [0, 0],
    size: [20, 20],
    height: 63,
    assetId: "developerTower",
  },
  ...techBuildings,
  {
    id: "learning-academy",
    name: "Learning Academy",
    districtId: "learning",
    center: [-58, -56],
    size: [22, 16],
    height: 14,
    assetId: "learningAcademy",
  },
  {
    id: "coding-arena",
    name: "Coding Arena",
    districtId: "competition",
    center: [-60, 58],
    size: [26, 26],
    height: 12,
    round: true,
    assetId: "codingArena",
  },
  {
    id: "company-hq",
    name: "Company Headquarters",
    districtId: "company",
    center: [58, 56],
    size: [16, 16],
    height: 30,
    assetId: "companyHq",
  },
  {
    id: "developer-marketplace",
    name: "Developer Marketplace",
    districtId: "marketplace",
    center: [0, 84],
    size: [16, 12],
    height: 8,
    assetId: "developerMarketplace",
  },
];

export const BUILDINGS_BY_ID: ReadonlyMap<string, Building> = new Map(BUILDINGS.map((b) => [b.id, b]));

export function getBuilding(id: string): Building {
  const building = BUILDINGS_BY_ID.get(id);
  if (!building) throw new Error(`Unknown building "${id}"`);
  return building;
}
