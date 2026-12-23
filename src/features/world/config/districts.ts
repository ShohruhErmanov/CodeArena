import { BACKEND_BOUNDS } from "./backendDistrict";

export type DistrictId = "central-plaza" | "tech" | "learning" | "competition" | "company" | "marketplace" | "backend";

export type DistrictStatus = "active" | "placeholder";

export type DistrictBounds =
  | { kind: "circle"; x: number; z: number; radius: number }
  | { kind: "rect"; minX: number; maxX: number; minZ: number; maxZ: number };

export interface District {
  id: DistrictId;
  name: string;
  description: string;
  status: DistrictStatus;
  /** Planned phase for placeholder districts. */
  plannedPhase?: number;
  /** Centre used for labels, streaming distance and the 2D map. */
  position: readonly [number, number];
  /** Entering these bounds makes this the current district. */
  bounds: DistrictBounds;
  navigation: {
    /** Where explore mode puts the avatar when travelling here, and the heading (radians, 0 = +Z). */
    entryPoint: readonly [number, number];
    entryYaw: number;
    /** Distance from the centre within which district assets stream in. */
    streamRadius: number;
  };
  buildingIds: readonly string[];
  accent: "blue" | "violet" | "green";
}

/**
 * The Developer City. Quadrants radiate from the Central Plaza along the four
 * avenues; the Marketplace is the southern boulevard, the Backend District the northern one. Rect bounds never
 * overlap, and the plaza circle sits inside the gap between them.
 */
export const DISTRICTS: Record<DistrictId, District> = {
  "central-plaza": {
    id: "central-plaza",
    name: "Central Plaza",
    description: "The heart of the city, around the Developer Tower. Every avenue starts here.",
    status: "active",
    position: [0, 0],
    bounds: { kind: "circle", x: 0, z: 0, radius: 30 },
    navigation: { entryPoint: [0, 23], entryYaw: Math.PI, streamRadius: 200 },
    buildingIds: ["developer-tower"],
    accent: "blue",
  },
  tech: {
    id: "tech",
    name: "Tech District",
    description: "Startups, infrastructure and open source. Innovation Hub, Cloud Data Center and Open Source Lab.",
    status: "active",
    position: [74, -70],
    bounds: { kind: "rect", minX: 30, maxX: 130, minZ: -130, maxZ: -30 },
    navigation: { entryPoint: [40, -40], entryYaw: (3 * Math.PI) / 4, streamRadius: 150 },
    buildingIds: ["innovation-hub", "cloud-data-center", "open-source-lab"],
    accent: "blue",
  },
  learning: {
    id: "learning",
    name: "Learning District",
    description: "Frontend practice: the FRONTEND city with its HTML, CSS and JavaScript neighborhoods, behind the Learning Academy.",
    status: "active",
    position: [-74, -70],
    // Reaches past the other quadrants to the north, where the FRONTEND city stands.
    bounds: { kind: "rect", minX: -130, maxX: -30, minZ: -142, maxZ: -30 },
    navigation: { entryPoint: [-40, -40], entryYaw: (-3 * Math.PI) / 4, streamRadius: 150 },
    buildingIds: ["learning-academy"],
    accent: "violet",
  },
  competition: {
    id: "competition",
    name: "Competition District",
    description: "Coding competitions, team battles and boss fights. Opens with the competition system.",
    status: "placeholder",
    plannedPhase: 4,
    position: [-74, 70],
    bounds: { kind: "rect", minX: -130, maxX: -30, minZ: 30, maxZ: 130 },
    navigation: { entryPoint: [-40, 40], entryYaw: -Math.PI / 4, streamRadius: 150 },
    buildingIds: ["coding-arena"],
    accent: "violet",
  },
  company: {
    id: "company",
    name: "Company District",
    description: "Virtual IT companies, jobs and teams. Opens with the career system.",
    status: "placeholder",
    plannedPhase: 5,
    position: [74, 70],
    bounds: { kind: "rect", minX: 30, maxX: 130, minZ: 30, maxZ: 130 },
    navigation: { entryPoint: [40, 40], entryYaw: Math.PI / 4, streamRadius: 150 },
    buildingIds: ["company-hq"],
    accent: "blue",
  },
  marketplace: {
    id: "marketplace",
    name: "Marketplace District",
    description: "Project marketplace and developer shop along the southern boulevard. Opens with the economy.",
    status: "placeholder",
    plannedPhase: 6,
    position: [0, 78],
    bounds: { kind: "rect", minX: -16, maxX: 16, minZ: 30, maxZ: 130 },
    navigation: { entryPoint: [0, 36], entryYaw: 0, streamRadius: 150 },
    buildingIds: ["developer-marketplace"],
    accent: "violet",
  },
  backend: {
    id: "backend",
    name: "Backend District",
    description: "Servers, APIs and databases along the northern boulevard. The Node.js and Express.js Buildings open their practice areas.",
    status: "active",
    position: [0, -84],
    bounds: { kind: "rect", ...BACKEND_BOUNDS },
    navigation: { entryPoint: [0, -40], entryYaw: Math.PI, streamRadius: 150 },
    buildingIds: ["nodejs-building", "expressjs-building"],
    accent: "green",
  },
};

export const DISTRICT_ORDER: readonly DistrictId[] = ["central-plaza", "tech", "learning", "competition", "company", "marketplace", "backend"];

export function isInsideBounds(bounds: DistrictBounds, x: number, z: number): boolean {
  if (bounds.kind === "circle") return (x - bounds.x) ** 2 + (z - bounds.z) ** 2 <= bounds.radius ** 2;
  return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
}

/** District containing (x, z), or null on the avenues between districts. Circle first: the plaza wins. */
export function districtAt(x: number, z: number): DistrictId | null {
  for (const id of DISTRICT_ORDER) {
    if (isInsideBounds(DISTRICTS[id].bounds, x, z)) return id;
  }
  return null;
}
