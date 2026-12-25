import type { AssetId, InteriorAssetId } from "@/three/loaders/assetRegistry";
import type { InteriorLayout } from "../types";
import type { ArchetypeId } from "./archetypes";
import academy from "./learning-academy.layout.json";
import arena from "./coding-arena.layout.json";
import companyHq from "./company-hq.layout.json";
import dataCenter from "./cloud-data-center.layout.json";
import hub from "./innovation-hub.layout.json";
import marketplace from "./developer-marketplace.layout.json";
import nodejs from "./nodejs-building.layout.json";
import openSourceLab from "./open-source-lab.layout.json";
import tower from "./developer-tower.layout.json";

/**
 * Buildings with rooms behind their door. To add one: a layout file, its models (docs/3d/COMPANY_INTERIOR_ASSETS.md)
 * and an entry here. The building itself (name, place, facade) stays in the world's own registry.
 */
export interface CompanyInterior {
  /** Stable id; also the id of the building and of its entrance in the location registry. */
  id: string;
  archetype: ArchetypeId;
  layout: InteriorLayout;
  /** The rooms. Furniture and moving parts come from the shared kits. */
  model: AssetId;
  /** Its furniture: one file or two, in the order in which a piece is looked for. */
  kits: readonly [AssetId] | readonly [AssetId, AssetId];
  /** Baked light of the rooms, path under /public. */
  lightmap: { path: string; pathLow: string; scale: number };
}

const lightmapOf = (id: string, scale: number) => ({ path: `assets/3d/interiors/${id}.lightmap.webp`, pathLow: `assets/3d/interiors/${id}.lightmap-low.webp`, scale });

/** A building written by scripts/interiors/layouts.mjs. `scale` is the brightness of its light, from `<id>.lightmap.json` of its bake. */
const venue = (id: string, archetype: ArchetypeId, layout: unknown, model: InteriorAssetId, scale: number): CompanyInterior => ({
  id, archetype, layout: layout as InteriorLayout, model, kits: ["venueKit", "officeKit"], lightmap: lightmapOf(id, scale),
});

export const COMPANY_INTERIORS: readonly CompanyInterior[] = [
  { id: "company-hq", archetype: "enterprise", layout: companyHq as unknown as InteriorLayout, model: "companyHqInterior", kits: ["officeKit"], lightmap: lightmapOf("company-hq", 3.72) },
  venue("learning-academy", "academic", academy, "learningAcademyInterior", 2.165),
  venue("innovation-hub", "academic", hub, "innovationHubInterior", 2.126),
  venue("cloud-data-center", "technical", dataCenter, "cloudDataCenterInterior", 1.751),
  venue("open-source-lab", "academic", openSourceLab, "openSourceLabInterior", 2.038),
  venue("coding-arena", "stage", arena, "codingArenaInterior", 1.919),
  venue("developer-marketplace", "enterprise", marketplace, "developerMarketplaceInterior", 2.441),
  venue("developer-tower", "enterprise", tower, "developerTowerInterior", 2.049),
  venue("nodejs-building", "technical", nodejs, "nodejsBuildingInterior", 1.661),
];

/** Loaded within the first distance of the building's walls, released beyond the second, metres. */
export const STREAM_IN = 34;
export const STREAM_OUT = 50;
/** Another building takes over once it is this much nearer. */
export const STREAM_SWITCH = 6;

export const companyInterior = (id: string): CompanyInterior | undefined => COMPANY_INTERIORS.find((c) => c.id === id);
