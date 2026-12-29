import type { HomeId, HomePlan, InteriorId, InteriorPlan } from "../types";
import { EXPRESS_STUDIO } from "./expressStudio";
import { NODE_OFFICE } from "./nodeOffice";
import { IMPROVED_APARTMENT, LUXURY_HOME, PREMIUM_APARTMENT } from "./homes";
import { STARTER_HOME } from "./starterHome";

const HOMES: Readonly<Record<HomeId, HomePlan>> = { "starter-home": STARTER_HOME, "improved-apartment": IMPROVED_APARTMENT, "premium-apartment": PREMIUM_APARTMENT, "luxury-home": LUXURY_HOME };
export const isHome = (id: string): id is HomeId => Object.hasOwn(HOMES, id);

/** Every room as it is built; a home with its owner's furniture: planOf (homes.ts). */
export const INTERIORS: Readonly<Record<Exclude<InteriorId, HomeId>, InteriorPlan> & Record<HomeId, HomePlan>> = { "nodejs-building": NODE_OFFICE, "expressjs-building": EXPRESS_STUDIO, ...HOMES };

export const hasInterior = (buildingId: string): buildingId is InteriorId => Object.hasOwn(INTERIORS, buildingId);
