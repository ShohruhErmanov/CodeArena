import type { DistrictId } from "@/features/world/config/districts";
import { getBuilding } from "@/features/world/config/buildings";
import type { AreaTrack } from "@/features/practice/area/areas";

/**
 * What opens when the player interacts:
 * - "developer-tower": the career hub with working avatar customisation.
 * - "district-info": an active district building with real information.
 * - "preview": a placeholder landmark that states what will open and when.
 * - "practice": a technology building; its button opens that technology's practice area.
 */
export type LocationPanelKind = "developer-tower" | "district-info" | "preview" | "practice";

export interface InteractiveLocation {
  id: string;
  name: string;
  /** One line, shown in the proximity prompt. */
  summary: string;
  /** Longer text for the panel. */
  description: string;
  districtId: DistrictId;
  buildingId: string;
  /** Point (x, z) the avatar must be near, usually in front of the entrance. */
  point: readonly [number, number];
  /** Prompt appears within this distance of `point`, metres. */
  radius: number;
  panel: LocationPanelKind;
  /** Bullet list for the panel: what the place offers now or later. */
  features: readonly string[];
  /** For "preview" panels: the phase that turns this location on. */
  plannedPhase?: number;
  /** For "practice" panels: the technology taught here. Never compare names: they are translated. */
  practiceTrack?: AreaTrack;
}

/** Point `offset` metres in front of a building's +Z (south) face, on its centre line. */
function frontOf(buildingId: string, offset = 3.5): readonly [number, number] {
  const b = getBuilding(buildingId);
  const halfDepth = b.round ? b.size[0] / 2 : b.size[1] / 2;
  return [b.center[0], b.center[1] + halfDepth + offset];
}

export const LOCATIONS: readonly InteractiveLocation[] = [
  {
    id: "developer-tower",
    name: "Developer Tower",
    summary: "Career hub and developer profile.",
    description:
      "Headquarters of the CodeArena network. Customise your developer here; your profile, rank and verified skills live on the Developer and Skills pages.",
    districtId: "central-plaza",
    buildingId: "developer-tower",
    point: frontOf("developer-tower", 3),
    radius: 6,
    panel: "developer-tower",
    features: ["Avatar outfit and skin tone", "Career ladder: Intern to Distinguished Engineer", "Developer profile and verified skills"],
  },
  {
    id: "innovation-hub",
    name: "Innovation Hub",
    summary: "Startup incubator of the Tech District.",
    description: "Where new product ideas are pitched and prototyped. Future home of team projects and hackathon kick-offs.",
    districtId: "tech",
    buildingId: "innovation-hub",
    point: frontOf("innovation-hub"),
    radius: 5.5,
    panel: "district-info",
    features: ["Frontend and full-stack project tracks", "Hackathon briefings", "Team formation board"],
  },
  {
    id: "cloud-data-center",
    name: "Cloud Data Center",
    summary: "Infrastructure, DevOps and cloud labs.",
    description: "Racks of virtual servers for DevOps, databases and deployment challenges.",
    districtId: "tech",
    buildingId: "cloud-data-center",
    point: frontOf("cloud-data-center"),
    radius: 5.5,
    panel: "district-info",
    features: ["Docker and CI/CD labs", "Database performance challenges", "Incident-response drills"],
  },
  {
    id: "open-source-lab",
    name: "Open Source Lab",
    summary: "Contribute to shared CodeArena projects.",
    description: "A workshop for open source contribution: issues, reviews and maintainership.",
    districtId: "tech",
    buildingId: "open-source-lab",
    point: frontOf("open-source-lab"),
    radius: 5.5,
    panel: "district-info",
    features: ["Good-first-issue board", "Code review practice", "Maintainer mentoring"],
  },
  {
    id: "learning-academy",
    name: "Learning Academy",
    summary: "Learning paths and coding labs.",
    description: "Structured learning paths, guided labs and an AI coding mentor.",
    districtId: "learning",
    buildingId: "learning-academy",
    point: frontOf("learning-academy"),
    radius: 6,
    panel: "preview",
    plannedPhase: 3,
    features: ["Learning paths", "Coding labs", "AI coding mentor"],
  },
  {
    id: "coding-arena",
    name: "Coding Arena",
    summary: "Competitions and boss battles.",
    description: "Individual and team competitions, live leaderboards and boss battles.",
    districtId: "competition",
    buildingId: "coding-arena",
    point: frontOf("coding-arena"),
    radius: 7,
    panel: "preview",
    plannedPhase: 4,
    features: ["Individual competitions", "Team battles", "Boss battles", "Global leaderboards"],
  },
  {
    id: "company-hq",
    name: "Company Headquarters",
    summary: "Virtual IT companies and jobs.",
    description: "Apply for developer jobs, join a company and manage your own team.",
    districtId: "company",
    buildingId: "company-hq",
    point: frontOf("company-hq"),
    radius: 6,
    panel: "preview",
    plannedPhase: 5,
    features: ["Job board", "Company management", "Office customisation"],
  },
  {
    id: "developer-marketplace",
    name: "Developer Marketplace",
    summary: "Projects, shop and CA Coins.",
    description: "Trade projects, buy workspace upgrades and manage your CA Coins and Gems.",
    districtId: "marketplace",
    buildingId: "developer-marketplace",
    point: frontOf("developer-marketplace"),
    radius: 6,
    panel: "preview",
    plannedPhase: 6,
    features: ["Project marketplace", "Developer shop", "Wallet: CA Coins and CA Gems"],
  },
  {
    id: "nodejs-building",
    name: "Node.js Building",
    summary: "Backend practice: 12 Node.js lessons.",
    description:
      "The first building of the Backend District. Learn Node.js from the runtime to a web server and a CLI file manager, with challenges checked on the server.",
    districtId: "backend",
    buildingId: "nodejs-building",
    point: frontOf("nodejs-building"),
    radius: 6,
    panel: "practice",
    practiceTrack: "BACKEND",
    features: ["12 lessons: modules, fs, events, streams, HTTP", "39 challenges: quizzes, code, debugging, projects", "XP, progress and unlocking as in every practice area"],
  },
];

export const LOCATIONS_BY_ID: ReadonlyMap<string, InteractiveLocation> = new Map(LOCATIONS.map((l) => [l.id, l]));
