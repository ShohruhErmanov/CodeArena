import type { InteriorId, InteriorPlan } from "../types";
import { EXPRESS_STUDIO } from "./expressStudio";
import { NODE_OFFICE } from "./nodeOffice";
import { STARTER_HOME } from "./starterHome";

export const INTERIORS: Readonly<Record<InteriorId, InteriorPlan>> = { "nodejs-building": NODE_OFFICE, "expressjs-building": EXPRESS_STUDIO, "starter-home": STARTER_HOME };

export const hasInterior = (buildingId: string): buildingId is InteriorId => Object.hasOwn(INTERIORS, buildingId);
