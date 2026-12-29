export type AssetId = LandmarkAssetId | "nodeOffice" | "expressStudio" | "starterHome" | "homeFurniture" | "landmarksFar" | "frontendCity" | "developerAvatar" | "developerAvatarLite" | "avatarWardrobe" | "avatarWardrobeLite" | "cityStreets" | "buildingKit" | "streetProps" | "cityBird" | "perchingBirds" | "cityPeople" | "trafficSignals" | "trafficCars" | "seasons" | "openWorldDecor" | "dealerships" | "dealershipChevrolet" | OwnedCarAssetId | "officeKit" | "venueKit" | InteriorAssetId | "backendDistrict" | "playerAvatar" | "playerAvatarLite" | SettingAssetId;
/** The nine buildings with a Blender-made facade and rooms behind their door. */
export type LandmarkAssetId =
  | "developerTower"
  | "innovationHub"
  | "cloudDataCenter"
  | "openSourceLab"
  | "learningAcademy"
  | "codingArena"
  | "companyHq"
  | "developerMarketplace"
  | "nodejsBuilding";
/** Rooms of one building each; furniture and moving parts are shared in officeKit and venueKit. */
export type InteriorAssetId =
  | "companyHqInterior"
  | "learningAcademyInterior"
  | "innovationHubInterior"
  | "cloudDataCenterInterior"
  | "openSourceLabInterior"
  | "codingArenaInterior"
  | "developerMarketplaceInterior"
  | "developerTowerInterior"
  | "nodejsBuildingInterior";
export type SettingAssetId = "settingPlaza" | "settingTech" | "settingLearning" | "settingCompetition" | "settingCompany" | "settingMarketplace";

/** Cars of the dealerships with a file of their own under assets/3d/vehicles (the codes of the API's catalogue). */
export type DealerCarCode = "bmw-x5" | "bmw-m2" | "bmw-m3-e36" | "mercedes-amg-gt" | "mercedes-300-sl" | "mercedes-g-class";
export type OwnedCarAssetId = `car:${DealerCarCode}`;
/** Cars of the dealerships whose models also stand in the city: external-assets.json, by the id there. */
export const CITY_CAR_ASSETS = {
  "chevrolet-damas": "chevrolet-damas-70f855",
  "chevrolet-cobalt": "chevrolet-cobalt-ltz-2014-f91cbe",
  "chevrolet-onix": "chevrolet-onix-bfd798",
  "chevrolet-tracker": "2022-chevrolet-tracker-rs-335t-43e737",
  "chevrolet-equinox": "chevrolet-equinox-rs-5ce094",
  "chevrolet-traverse": "2025-chevrolet-traverse-lt-da39e6",
  "chevrolet-tahoe": "chevrolet-tahoe-1dd788",
} as const;
export type CityCarCode = keyof typeof CITY_CAR_ASSETS;
/** Every car a player can own. */
export type OwnedCarCode = DealerCarCode | CityCarCode;
export const DEALER_CAR_CODES: readonly DealerCarCode[] = ["mercedes-g-class", "mercedes-amg-gt", "mercedes-300-sl", "bmw-m3-e36", "bmw-x5", "bmw-m2"];
export const OWNED_CAR_CODES: readonly OwnedCarCode[] = [...DEALER_CAR_CODES, ...(Object.keys(CITY_CAR_ASSETS) as CityCarCode[])];
export const isCityCar = (code: OwnedCarCode): code is CityCarCode => code in CITY_CAR_ASSETS;

export interface ModelAsset {
  id: AssetId;
  label: string;
  /** Path under /public, without the base URL. */
  path: string;
  /** Upper bound checked by tests/assets: keeps the asset budget honest. */
  maxBytes: number;
  maxTriangles: number;
}

/** Third-party CC BY models: assets-src/third-party/dealerships/sources.json. Loaded for a preview, or for a car that is out. */
function ownedCar<Code extends DealerCarCode>(code: Code, label: string) {
  const id = `car:${code}` as const;
  const asset: ModelAsset = { id, label, path: `assets/3d/vehicles/${code}.glb`, maxBytes: 320_000, maxTriangles: 20_700 };
  return { [id]: asset } as { [K in typeof id]: ModelAsset };
}

/** Arcade keeps Meridian's district pivots and Ground/Setting node contract. */
function setting<Id extends SettingAssetId>(id: Id, label: string, file: string, maxBytes = 260_000, maxTriangles = 12_000): ModelAsset {
  return { id, label, path: `assets/3d/arcade/arc-setting-${file}.glb`, maxBytes, maxTriangles };
}

/** Detailed facades with real rooms behind the glass: scripts/blender/open_shell.py and company_hq_shell.py. Far silhouettes stay shared. */
function landmark<Id extends LandmarkAssetId>(id: Id, label: string, file: string, maxBytes = 260_000, maxTriangles = 12_000): ModelAsset {
  return { id, label, path: `assets/3d/arcade/arc-${file}.glb`, maxBytes, maxTriangles };
}

/**
 * Rooms from scripts/blender/company_interior.py, loaded only near their building. About 30 bytes per triangle: occlusion colours,
 * a second UV set for the lightmap and 16-bit positions. The three larger budgets are the buildings with the most storeys of furniture trim.
 */
function rooms<Id extends InteriorAssetId>(id: Id, label: string, file: string, maxBytes = 500_000, maxTriangles = 22_000): ModelAsset {
  return { id, label: `${label} rooms`, path: `assets/3d/interiors/${file}.glb`, maxBytes, maxTriangles };
}

/** Single source of truth for 3D assets the app is allowed to load. */
export const MODEL_ASSETS: Record<AssetId, ModelAsset> = {
  developerTower: landmark("developerTower", "Developer Tower", "developer-tower-open", 480_000, 18_000),
  innovationHub: landmark("innovationHub", "Innovation Hub", "innovation-hub-open", 290_000),
  cloudDataCenter: landmark("cloudDataCenter", "Cloud Data Center", "cloud-data-center-open"),
  openSourceLab: landmark("openSourceLab", "Open Source Lab", "open-source-lab-open"),
  learningAcademy: landmark("learningAcademy", "Learning Academy", "learning-academy-open"),
  codingArena: landmark("codingArena", "Coding Arena", "coding-arena-open", 280_000),
  companyHq: landmark("companyHq", "Company Headquarters", "company-hq-open", 300_000, 12_000),
  developerMarketplace: landmark("developerMarketplace", "Developer Marketplace", "developer-marketplace-open"),
  nodejsBuilding: landmark("nodejsBuilding", "Node.js Building", "nodejs-building-open"),
  // All nine in simple form, drawn together in one call.
  landmarksFar: {
    id: "landmarksFar",
    label: "Buildings from afar",
    path: "assets/3d/buildings/landmarks-far.glb",
    maxBytes: 400_000,
    maxTriangles: 11_500,
  },
  developerAvatar: {
    id: "developerAvatar",
    label: "Developer avatar",
    path: "assets/3d/characters/developer-avatar-v3.glb",
    maxBytes: 600_000,
    // Sculpted hero character, drawn once per world: face, hands and cloth folds need the extra density.
    maxTriangles: 24_000,
  },
  // The player character since 2026-12-21: "3D person" by leandroluca404 (CC BY 4.0, external-assets.json
  // "3d-person-798ed3"), rebuilt by scripts/blender/person_avatar.py with authored, foot-planted clips.
  playerAvatar: {
    id: "playerAvatar",
    label: "Player character",
    path: "assets/3d/external/characters/3d-person-798ed3.glb",
    maxBytes: 880_000,
    maxTriangles: 13_000,
  },
  playerAvatarLite: {
    id: "playerAvatarLite",
    label: "Player character, light",
    path: "assets/3d/external/characters/3d-person-798ed3-lite.glb",
    maxBytes: 840_000,
    maxTriangles: 9_000,
  },
  // The same avatar for the Low tier.
  developerAvatarLite: {
    id: "developerAvatarLite",
    label: "Developer avatar, light",
    path: "assets/3d/characters/developer-avatar-lite.glb",
    maxBytes: 260_000,
    maxTriangles: 10_500,
  },
  // Every choice that is not part of the default look; loaded when one is picked. Never all drawn at once.
  avatarWardrobe: {
    id: "avatarWardrobe",
    label: "Avatar wardrobe",
    path: "assets/3d/characters/avatar-wardrobe.glb",
    maxBytes: 600_000,
    maxTriangles: 24_000,
  },
  avatarWardrobeLite: {
    id: "avatarWardrobeLite",
    label: "Avatar wardrobe, light",
    path: "assets/3d/characters/avatar-wardrobe-lite.glb",
    maxBytes: 160_000,
    maxTriangles: 10_500,
  },
  cityStreets: {
    id: "cityStreets",
    label: "Streets and Central Plaza",
    path: "assets/3d/meridian/city-streets.glb",
    maxBytes: 300_000,
    maxTriangles: 15_000,
  },
  // Kits: each piece counts once here; the frame cost depends on how many are placed.
  buildingKit: {
    id: "buildingKit",
    label: "City buildings kit",
    path: "assets/3d/arcade/arc-building-kit.glb",
    maxBytes: 400_000,
    maxTriangles: 18_000,
  },
  streetProps: {
    id: "streetProps",
    label: "Street furniture kit",
    path: "assets/3d/arcade/arc-street-props.glb",
    maxBytes: 300_000,
    maxTriangles: 9_000,
  },
  // The FRONTEND learning city (scripts/blender/frontend_city.py): its ground and the kit its buildings are stacked from.
  // Loaded only when the player comes near it.
  frontendCity: {
    id: "frontendCity",
    label: "FRONTEND city",
    path: "assets/3d/environment/frontend-city.glb",
    maxBytes: 320_000,
    maxTriangles: 10_000,
  },
  // One bird, drawn several times in one call. Third-party model: assets-src/third-party/README.md.
  cityBird: {
    id: "cityBird",
    label: "City bird",
    path: "assets/3d/environment/city-bird.glb",
    maxBytes: 60_000,
    maxTriangles: 600,
  },
  // Pigeon, crow and gull, each standing and flying: scripts/assets/build-perching-birds.mjs.
  perchingBirds: {
    id: "perchingBirds",
    label: "Perching birds",
    path: "assets/3d/environment/perching-birds.glb",
    maxBytes: 90_000,
    maxTriangles: 3_400,
  },
  // Ten characters, each near by and from afar, on two rigs. Third-party models: assets-src/third-party/README.md.
  cityPeople: {
    id: "cityPeople",
    label: "City people",
    path: "assets/3d/characters/city-people.glb",
    maxBytes: 590_000,
    maxTriangles: 33_300,
  },
  // Traffic lights and road signs, and the cars of the city's traffic (src/features/traffic).
  trafficSignals: {
    id: "trafficSignals",
    label: "Traffic lights",
    path: "assets/3d/traffic/traffic-signals.glb",
    maxBytes: 60_000,
    maxTriangles: 2_400,
  },
  trafficCars: {
    id: "trafficCars",
    label: "Traffic",
    path: "assets/3d/traffic/traffic-cars.glb",
    maxBytes: 920_000,
    maxTriangles: 63_000,
  },
  // Trees, flowers and New Year decorations (src/features/world/climate/seasonal).
  openWorldDecor: {
    id: "openWorldDecor",
    label: "Open world",
    path: "assets/3d/districts/open-world-decor.glb",
    maxBytes: 1_500_000,
    maxTriangles: 80_000,
  },
  // Two car dealerships, loaded only near one of them (src/features/world/openworld/dealerships).
  dealerships: {
    id: "dealerships",
    label: "Car dealerships",
    path: "assets/3d/districts/dealerships.glb",
    maxBytes: 1_900_000,
    maxTriangles: 147_000,
  },
  dealershipChevrolet: {
    id: "dealershipChevrolet",
    label: "Chevrolet dealership",
    path: "assets/3d/districts/dealership-chevrolet.glb",
    maxBytes: 1_750_000,
    maxTriangles: 125_000,
  },
  seasons: {
    id: "seasons",
    label: "Seasons",
    path: "assets/3d/seasons/seasons.glb",
    maxBytes: 330_000,
    maxTriangles: 21_500,
  },
  ...ownedCar("bmw-x5", "BMW X5"),
  ...ownedCar("bmw-m2", "BMW M2"),
  ...ownedCar("bmw-m3-e36", "BMW M3 (E36)"),
  ...ownedCar("mercedes-amg-gt", "Mercedes-AMG GT"),
  ...ownedCar("mercedes-300-sl", "Mercedes-Benz 300 SL"),
  ...ownedCar("mercedes-g-class", "Mercedes-Benz G-Class"),
  // Loaded only near a building with rooms (src/features/company-interiors).
  officeKit: {
    id: "officeKit",
    label: "Office furniture",
    path: "assets/3d/interiors/office-kit.glb",
    maxBytes: 1_250_000,
    maxTriangles: 40_000,
  },
  // What the other eight buildings add: lecture rows, arena desks, shelves, exhibits, plant rooms (scripts/blender/venue_kit.py).
  venueKit: {
    id: "venueKit",
    label: "Venue furniture",
    path: "assets/3d/interiors/venue-kit.glb",
    maxBytes: 1_600_000,
    maxTriangles: 46_000,
  },
  companyHqInterior: rooms("companyHqInterior", "Company Headquarters", "company-hq", 400_000, 16_000),
  learningAcademyInterior: rooms("learningAcademyInterior", "Learning Academy", "learning-academy", 600_000),
  innovationHubInterior: rooms("innovationHubInterior", "Innovation Hub", "innovation-hub"),
  cloudDataCenterInterior: rooms("cloudDataCenterInterior", "Cloud Data Center", "cloud-data-center"),
  openSourceLabInterior: rooms("openSourceLabInterior", "Open Source Lab", "open-source-lab", 650_000),
  codingArenaInterior: rooms("codingArenaInterior", "Coding Arena", "coding-arena", 600_000),
  developerMarketplaceInterior: rooms("developerMarketplaceInterior", "Developer Marketplace", "developer-marketplace"),
  developerTowerInterior: rooms("developerTowerInterior", "Developer Tower", "developer-tower"),
  nodejsBuildingInterior: rooms("nodejsBuildingInterior", "Node.js Building", "nodejs-building"),
  // Buildings, furniture and equipment of the Backend District, each piece once; placed with instancing.
  // Third-party CC0 models: assets-src/third-party/README.md.
  backendDistrict: {
    id: "backendDistrict",
    label: "Backend District",
    path: "assets/3d/districts/backend-district.glb",
    maxBytes: 640_000,
    maxTriangles: 29_000,
  },
  // Furniture and surfaces of the two walkable offices (src/features/interiors/), each loaded only at its building's door.
  // Third-party CC0 models and textures: assets-src/third-party/README.md.
  nodeOffice: { id: "nodeOffice", label: "Node.js office", path: "assets/3d/interiors/node-office.glb", maxBytes: 2_300_000, maxTriangles: 60_000 },
  expressStudio: { id: "expressStudio", label: "Express.js studio", path: "assets/3d/interiors/express-studio.glb", maxBytes: 2_300_000, maxTriangles: 42_000 },
  // The player's first home (scripts/blender/starter_home.py): bed, desk, computer, kitchenette. Also loaded only at its door.
  starterHome: { id: "starterHome", label: "Starter home", path: "assets/3d/interiors/starter-home.glb", maxBytes: 600_000, maxTriangles: 11_000 },
  // The dearer homes, and all furniture a player can buy (scripts/blender/home_furniture.py).
  homeFurniture: { id: "homeFurniture", label: "Home furniture", path: "assets/3d/interiors/home-furniture.glb", maxBytes: 900_000, maxTriangles: 30_000 },
  settingPlaza: setting("settingPlaza", "Central Plaza setting", "central-plaza"),
  settingTech: setting("settingTech", "Tech District setting", "tech"),
  settingLearning: setting("settingLearning", "Learning District setting", "learning", 340_000),
  settingCompetition: setting("settingCompetition", "Competition District setting", "competition"),
  settingCompany: setting("settingCompany", "Company District setting", "company", 340_000),
  // Eight stocked stalls and the string lights.
  settingMarketplace: setting("settingMarketplace", "Marketplace setting", "marketplace", 380_000, 18_000),
};

/** Short, user-facing reason for a failed asset load (no stack traces in the UI). */
export function describeAssetError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/404|not found/i.test(message)) return "file not found";
  if (/fetch|network|Failed to load/i.test(message)) return "network error";
  if (/JSON|Unexpected|glTF|magic|version/i.test(message)) return "file is not a valid glTF model";
  return message.length > 80 ? `${message.slice(0, 77)}...` : message || "unknown error";
}

export function assetUrl(asset: ModelAsset, baseUrl: string = import.meta.env.BASE_URL): string {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${base}${asset.path}`;
}
