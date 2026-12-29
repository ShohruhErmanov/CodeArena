import { DISTRICTS, type DistrictId } from "@/features/world/config/districts";
import { AREAS, type AreaId } from "@/features/world/openworld/areas";
import { lotOf, type DealershipId } from "@/features/world/openworld/dealerships/lots";
import { dealershipSites } from "@/features/world/openworld/dealerships/site";
import type { AreaTravelRequest, TravelRequest } from "@/features/world/store/districtStore";
import { getBuilding } from "@/features/world/config/buildings";
import { LESSON_PLOTS } from "@/features/frontend-city/config/layout";
import type { AreaTrack } from "@/features/practice/area/areas";
import { HOME_SITES } from "@/features/interiors/sites";
import type { HomeId } from "@/features/interiors/types";

/**
 * What opens when the player interacts:
 * - "developer-tower": the career hub with working avatar customisation.
 * - "district-info": an active district building with real information.
 * - "preview": a placeholder landmark that states what will open and when.
 * - "practice": a technology building; its button opens that technology's practice area.
 * - "dealership": a car dealership of the open world, to look at from outside.
 * - "venue": a place of the economy: jobs, a shop or a service (features/economy/venues.ts).
 * - "home": a home, entered like the practice offices (features/interiors); the panel sells it to who does not own it yet.
 * - "practice-lesson": a FRONTEND lesson building; its content comes from the Practice catalogue.
 */
export type LocationPanelKind = "developer-tower" | "district-info" | "preview" | "practice" | "dealership" | "venue" | "home" | "practice-lesson";

export interface InteractiveLocation {
  id: string;
  name: string;
  /** One line, shown in the proximity prompt. */
  summary: string;
  /** Longer text for the panel. */
  description: string;
  districtId: DistrictId;
  areaId?: undefined;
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
  /** For "practice-lesson": the Practice lesson number (its stable id). */
  lessonNumber?: number;
}

/** A place in the open world around the city: it belongs to an area, not to a district. */
export interface AreaLocation extends Omit<InteractiveLocation, "districtId" | "areaId"> {
  districtId?: undefined;
  areaId: AreaId;
  /** Heading of the player who arrives, towards the door. */
  arrivalYaw: number;
}
export type AnyLocation = InteractiveLocation | AreaLocation;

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
    panel: "district-info",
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
    description: "Offices over three floors. A recruiter waits in the lounge, the developers work upstairs.",
    districtId: "company",
    buildingId: "company-hq",
    point: frontOf("company-hq"),
    radius: 6,
    panel: "district-info",
    features: ["Open vacancies at the recruiter’s", "A team that tells you about its work", "Later: applications and your own desk"],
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
  {
    id: "expressjs-building",
    name: "Express.js Building",
    summary: "Express.js practice: 12 lessons.",
    description:
      "Learn Express.js from the first route to a task management REST API. Write the code in the editor; every challenge runs and is checked on the server.",
    districtId: "backend",
    buildingId: "expressjs-building",
    point: frontOf("expressjs-building"),
    radius: 6,
    panel: "practice",
    practiceTrack: "EXPRESS",
    features: ["12 lessons: routing, middleware, validation, errors, REST API", "37 code challenges, the last a full project", "Student checklist and teacher recommendations"],
  },
];

/**
 * The FRONTEND lesson buildings: one console in front of each. Names and summaries are written by the
 * panel and prompt from the Practice catalogue, so these English fallbacks are only for logs and tests.
 */
export const PRACTICE_LOCATIONS: readonly InteractiveLocation[] = LESSON_PLOTS.map((plot) => ({
  id: `frontend-lesson-${plot.lesson}`,
  name: `Lesson ${plot.lesson}`,
  summary: "",
  description: "",
  districtId: "learning",
  buildingId: `frontend-lesson-${plot.lesson}`,
  point: plot.point,
  radius: 2.4,
  panel: "practice-lesson",
  features: [],
  lessonNumber: plot.lesson,
}));

const dealership = (id: DealershipId, areaId: AreaId, text: Pick<AreaLocation, "name" | "summary" | "description" | "features">): AreaLocation => ({
  id,
  ...text,
  areaId,
  buildingId: id,
  point: dealershipSites().find((s) => s.lot.id === id)!.door,
  arrivalYaw: lotOf(id).yaw + Math.PI,
  radius: 5,
  panel: "dealership",
});
/** A home, on the pavement in front of its house. */
const home = (id: HomeId, z: number, text: Pick<AreaLocation, "name" | "summary" | "description" | "features">): AreaLocation => ({
  id, ...text, areaId: "residential", buildingId: HOME_SITES[id].block, point: [HOME_SITES[id].center[0], z], arrivalYaw: Math.PI, radius: 3.5, panel: "home",
});
/** A place of the economy, in front of a building of the open world that is already there. Its radius is a doorway's. */
const venue = (id: string, areaId: AreaId, buildingId: string, point: readonly [number, number], arrivalYaw: number, text: Pick<AreaLocation, "name" | "summary" | "description" | "features">): AreaLocation => ({
  id, ...text, areaId, buildingId, point, arrivalYaw, radius: 3.5, panel: "venue",
});

/** Places of the open world. Not in LOCATIONS, whose places are buildings of the old city's districts. */
export const AREA_LOCATIONS: readonly AreaLocation[] = [
  home("starter-home", -203.4, {
    name: "Your Home",
    summary: "A bed, a desk and your first computer.",
    description: "A small rented flat in the residential area. Your career starts at this desk: the computer shows your profile, wallet, belongings and messages.",
    features: ["A computer with your profile, wallet, belongings and messages", "The steps of a developer's career, with a short quiz"],
  }),
  home("improved-apartment", -203.4, {
    name: "Improved Apartment",
    summary: "A home to buy: bedroom, kitchen, table for four.",
    description: "A brighter home two houses from the starter flat: a bed behind a wall, a full kitchen, a table for four and a sofa.",
    features: ["Look around before you buy", "Your computer, furniture and equipment move in with you"],
  }),
  home("premium-apartment", -203.4, {
    name: "Premium Apartment",
    summary: "A home to buy: kitchen island and television.",
    description: "A wide apartment at the western end of the street, with windows on two sides, a kitchen with an island and a living room with a television.",
    features: ["Look around before you buy", "Your computer, furniture and equipment move in with you"],
  }),
  home("luxury-home", -301.8, {
    name: "Luxury Home",
    summary: "A home to buy: fireplace, piano, high ceilings.",
    description: "The largest home of the Garden Quarter, on its quiet northern street: a high living room with a fireplace, a piano and a garden window.",
    features: ["Look around before you buy", "Your computer, furniture and equipment move in with you"],
  }),
  dealership("mercedes-dealership", "business", {
    name: "Mercedes-Benz Showroom",
    summary: "Car dealership of the business quarter.",
    description: "A black and silver glass showroom on the quarter's eastern street. The AMG GT, the G-Class and the classic 300 SL stand behind the glass and on the forecourt.",
    features: ["AMG GT, G-Class and 300 SL Gullwing", "Customer parking with a way in from the street", "Lit logos and showroom at night"],
  }),
  dealership("bmw-dealership", "shopping", {
    name: "BMW Showroom",
    summary: "Car dealership on the southern ring road.",
    description: "A white showroom with a tall blue entrance portal. BMW X5 cars stand behind the glass, on the forecourt and in the car park.",
    features: ["BMW X5 in several colours", "Large customer car park with a way in from the ring road", "Lit logos and showroom at night"],
  }),
  dealership("chevrolet-dealership", "shopping", {
    name: "Chevrolet Showroom (UzAuto Motors)",
    summary: "Chevrolet dealership on the western ring road.",
    description: "A graphite showroom with a golden entrance portal, a canopy on columns and a glazed roof lantern. Onix, Cobalt, Equinox, Damas and Traverse stand behind the glass and on the forecourt.",
    features: ["Damas, Cobalt, Onix, Tracker, Equinox, Traverse and Tahoe", "Large customer car park with a way in from the ring road", "Lit sign and showroom at night"],
  }),
  // The same points as VENUES in backend/src/config/economy.ts (tests/economy-places.test.ts).
  venue("city-cafe", "shopping", "open-block-236", [110.5, 240.6], Math.PI * 1.5, {
    name: "City Café",
    summary: "Food, drinks and work at the till.",
    description: "The café of the shopping quarter. What you eat and drink here makes you quicker on foot for a while.",
    features: ["Coffee, energy drinks and lunch", "Work as a shop assistant"],
  }),
  venue("courier-depot", "shopping", "open-block-235", [111.5, 212.9], Math.PI * 1.5, {
    name: "Courier Depot",
    summary: "Deliveries on foot, and shoes for them.",
    description: "Parcels for the whole city start here. Take a round, follow the GPS and you are paid after the last address.",
    features: ["Courier rounds nearby", "Express rounds against the clock", "Running shoes"],
  }),
  venue("auto-service", "shopping", "open-block-228", [42.8, 203.1], Math.PI * 2, {
    name: "Auto Service",
    summary: "A new colour for your car.",
    description: "Park your own car in front of the workshop and choose a colour.",
    features: ["Repainting in eight colours", "Back to the factory colour at any time"],
  }),
  venue("taxi-office", "business", "open-block-156", [403, 95.4], Math.PI * 1.5, {
    name: "Taxi Office",
    summary: "Passengers for drivers with a car.",
    description: "The dispatcher of the city's taxis. Come by car, take a ride and bring the passenger to the address.",
    features: ["Rides across the city, paid by distance"],
  }),
  venue("city-office", "business", "open-block-135", [370.8, -9.6], Math.PI, {
    name: "City Office",
    summary: "Desk work for careful people.",
    description: "Invoices of the business quarter are checked here. Work at a desk, paid by the shift.",
    features: ["Work as an office clerk"],
  }),
];

/** Everything the avatar can interact with. */
export const INTERACTIVE_LOCATIONS: readonly AnyLocation[] = [...LOCATIONS, ...PRACTICE_LOCATIONS, ...AREA_LOCATIONS];

export const LOCATIONS_BY_ID: ReadonlyMap<string, AnyLocation> = new Map(INTERACTIVE_LOCATIONS.map((l) => [l.id, l]));

/** Where fast travel puts the player, and the heading: at the location's door, facing it, else the district's entry. */
export function arrivalOf(travel: TravelRequest | AreaTravelRequest): { point: readonly [number, number]; yaw: number } {
  if ("areaId" in travel) {
    const place = AREA_LOCATIONS.find((l) => l.id === travel.locationId);
    if (place) return { point: place.point, yaw: place.arrivalYaw };
    return { point: AREAS[travel.areaId].entry, yaw: AREAS[travel.areaId].entryYaw };
  }
  const { districtId, locationId } = travel;
  const location = LOCATIONS.find((l) => l.id === locationId);
  // Every door is in its building's +Z face (frontOf), so the player looks north at it.
  if (location) return { point: location.point, yaw: Math.PI };
  const { entryPoint, entryYaw } = DISTRICTS[districtId].navigation;
  return { point: entryPoint, yaw: entryYaw };
}
