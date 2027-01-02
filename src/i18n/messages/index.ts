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
import { employment } from "./employment";
import { frontendCity } from "./frontendCity";
import { garage } from "./garage";
import { growth } from "./growth";
import { housing } from "./housing";
import { interiors } from "./interiors";
import { mentor } from "./mentor";
import { navigation } from "./navigation";
import { onboarding } from "./onboarding";
import { ownership } from "./ownership";
import { payroll } from "./payroll";
import { practice } from "./practice";
import { projects } from "./projects";
import { recruitment } from "./recruitment";
import { scooter } from "./scooter";
import { skills } from "./skills";
import { traffic } from "./traffic";
import { vehicles } from "./vehicles";
import { work } from "./work";
import { world } from "./world";

/**
 * One file per area, each holding en/uz/ru side by side. Add a namespace here and the
 * typed `t()` keys (and the uz/ru completeness checks) follow automatically.
 */
const NAMESPACES = { admin, auth, authoring, career, common, companies, content, credits, developer, economy, employment, frontendCity, garage, growth, housing, interiors, mentor, navigation, onboarding, ownership, payroll, practice, projects, recruitment, scooter, skills, traffic, vehicles, work, world } as const;

type Namespaces = typeof NAMESPACES;
export type Messages = { [N in keyof Namespaces]: Namespaces[N]["en"] };

function catalog(locale: Locale): MessageTree {
  return Object.fromEntries(Object.entries(NAMESPACES).map(([name, ns]) => [name, ns[locale]])) as MessageTree;
}

export const CATALOGS: Record<Locale, MessageTree> = { en: catalog("en"), uz: catalog("uz"), ru: catalog("ru") };
