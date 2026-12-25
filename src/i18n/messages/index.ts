import type { Locale, MessageTree } from "../core";
import { admin } from "./admin";
import { auth } from "./auth";
import { authoring } from "./authoring";
import { common } from "./common";
import { content } from "./content";
import { credits } from "./credits";
import { developer } from "./developer";
import { economy } from "./economy";
import { frontendCity } from "./frontendCity";
import { garage } from "./garage";
import { interiors } from "./interiors";
import { mentor } from "./mentor";
import { navigation } from "./navigation";
import { practice } from "./practice";
import { projects } from "./projects";
import { skills } from "./skills";
import { traffic } from "./traffic";
import { vehicles } from "./vehicles";
import { world } from "./world";

/**
 * One file per area, each holding en/uz/ru side by side. Add a namespace here and the
 * typed `t()` keys (and the uz/ru completeness checks) follow automatically.
 */
<<<<<<< HEAD
const NAMESPACES = { admin, auth, authoring, common, content, credits, developer, economy, frontendCity, garage, interiors, mentor, navigation, practice, projects, skills, vehicles, world } as const;
=======
const NAMESPACES = { admin, auth, authoring, common, content, credits, developer, frontendCity, interiors, mentor, practice, projects, skills, traffic, vehicles, world } as const;
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5

type Namespaces = typeof NAMESPACES;
export type Messages = { [N in keyof Namespaces]: Namespaces[N]["en"] };

function catalog(locale: Locale): MessageTree {
  return Object.fromEntries(Object.entries(NAMESPACES).map(([name, ns]) => [name, ns[locale]])) as MessageTree;
}

export const CATALOGS: Record<Locale, MessageTree> = { en: catalog("en"), uz: catalog("uz"), ru: catalog("ru") };
