import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { areaPath } from "@/features/practice/area/areas";
import type { StepCode } from "./api";
import { GUIDE } from "./guidePlace";

const HOME = "starter-home";
const LOCATION: Partial<Record<StepCode, string>> = {
  "use-computer": HOME,
  "open-profile": HOME,
  "open-wallet": HOME,
  "open-inventory": HOME,
  "visit-frontend-campus": "frontend-lesson-1",
  "visit-courier-depot": "courier-depot",
  "visit-city-cafe": "city-cafe",
  "visit-company-hq": "company-hq",
  "visit-innovation-hub": "innovation-hub",
  "visit-cloud-data-center": "cloud-data-center",
};

export interface Objective {
  /** Location in the registry; null for the guide, who is no location. */
  id: string | null;
  x: number;
  z: number;
}

const PAGE: Partial<Record<StepCode, string>> = {
  "solve-challenge": areaPath("HTML", 1),
  "prove-skill": "/skills/html-css",
  "prove-second-skill": "/skills/javascript",
  "write-cv": "/career/cv",
  "submit-application": "/career/vacancies",
  "finish-assessment": "/career/applications",
  "finish-interview": "/career/applications",
  "answer-offer": "/career/applications",
  "finish-onboarding": "/career/job",
  "start-sprint": "/work",
  "finish-ticket": "/work",
  "get-paid": "/career/pay",
  "open-growth": "/career/growth",
  "open-homes": "/career/home",
};
/** Steps done by opening their page. */
export const isLook = (step: StepCode): boolean => step.startsWith("open-") && step in PAGE;
/** The page a step is done on; null for the steps of the city. */
export const pageOf = (step: StepCode): string | null => PAGE[step] ?? null;

/** Where in the city a step is done; null when it can be done anywhere. */
export function objectiveOf(step: StepCode | null): Objective | null {
  if (step === "talk-guide") return { id: null, x: GUIDE.x, z: GUIDE.z };
  const id = step && LOCATION[step];
  const place = id && LOCATIONS_BY_ID.get(id);
  return place ? { id: place.id, x: place.point[0], z: place.point[1] } : null;
}
