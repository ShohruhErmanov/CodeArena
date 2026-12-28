import type { Locale, MessageTree } from "../core";
import { admin } from "./admin";
import { auth } from "./auth";
import { authoring } from "./authoring";
import { career } from "./career";
import { common } from "./common";
import { companies } from "./companies";
import { content } from "./content";
import { credits } from "./credits";
import { developer } from "./developer";
import { economy } from "./economy";
import { frontendCity } from "./frontendCity";
import { garage } from "./garage";
import { interiors } from "./interiors";
import { mentor } from "./mentor";
import { navigation } from "./navigation";
import { onboarding } from "./onboarding";
import { practice } from "./practice";
import { projects } from "./projects";
<<<<<<< HEAD
import { scooter } from "./scooter";
=======
import { recruitment } from "./recruitment";
>>>>>>> 6a014ddbf868d587a042d7bd8941416a915b2545
import { skills } from "./skills";
import { traffic } from "./traffic";
import { vehicles } from "./vehicles";
import { world } from "./world";

/**
 * One file per area, each holding en/uz/ru side by side. Add a namespace here and the
 * typed `t()` keys (and the uz/ru completeness checks) follow automatically.
 */
<<<<<<< HEAD
const NAMESPACES = { admin, auth, authoring, common, content, credits, developer, economy, frontendCity, garage, interiors, mentor, navigation, onboarding, practice, projects, scooter, skills, traffic, vehicles, world } as const;
=======
const NAMESPACES = { admin, auth, authoring, career, common, companies, content, credits, developer, economy, frontendCity, garage, interiors, mentor, navigation, onboarding, practice, projects, recruitment, skills, traffic, vehicles, world } as const;
>>>>>>> 6a014ddbf868d587a042d7bd8941416a915b2545

type Namespaces = typeof NAMESPACES;
export type Messages = { [N in keyof Namespaces]: Namespaces[N]["en"] };

function catalog(locale: Locale): MessageTree {
  return Object.fromEntries(Object.entries(NAMESPACES).map(([name, ns]) => [name, ns[locale]])) as MessageTree;
}

export const CATALOGS: Record<Locale, MessageTree> = { en: catalog("en"), uz: catalog("uz"), ru: catalog("ru") };
