import type { AssetId } from "@/three/loaders/assetRegistry";
import type { InteriorLayout } from "../types";
import type { ArchetypeId } from "./archetypes";
import companyHq from "./company-hq.layout.json";

/**
 * Buildings with rooms behind their door. To add one: a layout file, its models (docs/3d/COMPANY_INTERIOR_ASSETS.md)
 * and an entry here. The building itself (name, place, facade) stays in the world's own registry.
 */
export interface CompanyInterior {
  /** Stable id; also the id of the building and of its entrance in the location registry. */
  id: string;
  archetype: ArchetypeId;
  layout: InteriorLayout;
  /** The rooms. Furniture and moving parts come from the shared office kit. */
  model: AssetId;
  /** Baked light of the rooms, path under /public. */
  lightmap: { path: string; pathLow: string; scale: number };
}

export const COMPANY_INTERIORS: readonly CompanyInterior[] = [
  {
    id: "company-hq",
    archetype: "enterprise",
    layout: companyHq as unknown as InteriorLayout,
    model: "companyHqInterior",
    lightmap: { path: "assets/3d/interiors/company-hq.lightmap.webp", pathLow: "assets/3d/interiors/company-hq.lightmap-low.webp", scale: 3.72 },
  },
];

/** Loaded within the first distance of the building's middle, released beyond the second, metres. */
export const STREAM_IN = 42;
export const STREAM_OUT = 58;

export const companyInterior = (id: string): CompanyInterior | undefined => COMPANY_INTERIORS.find((c) => c.id === id);
