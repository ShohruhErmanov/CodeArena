// Relative imports only: the asset tests (tsconfig.node.json, no "@/" alias) read this module too.
import registry from "./external-assets.json";

/**
 * Third-party models (Sketchfab), recorded by sketchfab-mcp and scripts/assets/process-external.mjs.
 * Unlike MODEL_ASSETS (CodeArena's own, script-made models), these keep their authors' materials and
 * textures, and every one carries the source and licence the credits page shows.
 */
export type ExternalCategory = "furniture" | "interior" | "environment" | "vegetation" | "technology" | "props" | "buildings" | "characters" | "vehicles";
export type ExternalStatus = "downloaded" | "optimized" | "integrated";

export interface ExternalAsset {
  id: string;
  name: string;
  category: ExternalCategory;
  path: string | null;
  source: {
    platform: "sketchfab";
    uid: string;
    url: string;
    title: string;
    author: { username: string; displayName: string; profileUrl: string };
    license: { slug: string; label: string; url: string | null; requirements: string | null };
    retrievedAt: string;
  };
  attribution: string;
  modified: boolean;
  original: { file: string; bytes: number; format: "glb"; triangles: number | null; textures: { count: number | null; maxResolution: number | null } };
  optimized: null | {
    bytes: number;
    triangles: number;
    materials: number;
    primitives: number;
    textures: Array<{ width: number | null; height: number | null; format: string }>;
    size: { width: number; depth: number; height: number };
    decimated: number | null;
  };
  /** A simplified copy for the Low and Medium tiers, next to the main file as <id>-lite.glb; null when none. */
  lite?: null | {
    path: string;
    bytes: number;
    triangles: number;
    ratio: number;
    textures: Array<{ width: number | null; height: number | null; format: string }>;
  };
  /**
   * Drivable cars: parts separated by scripts/blender/prepare_vehicle.py from the original's rig.json. Pivots,
   * axes and probes are three.js metres in the model's own frame (front +Z, origin at the bottom centre).
   */
  rig?: null | {
    parts: Record<string, { node: string; pivot: number[]; triangles: number; radius?: number; width?: number; axis?: number[]; diameter?: number; min?: number[]; max?: number[] }>;
    probes: Record<string, { z: number; hit: string } | null>;
  };
  status: ExternalStatus;
  usedIn: string[];
  /** The project owner accepted this one licence outside the policy; see sketchfab-mcp/src/registry.ts. */
  licenseException?: { slug: string; reason: string; approvedBy: string; approvedAt: string };
}

/** Licences the pipeline accepts (sketchfab-mcp/src/config.ts); anything else in the file is an error. */
export const ACCEPTED_LICENSES: readonly string[] = ["cc0", "by", "by-sa"];

export const EXTERNAL_ASSETS: readonly ExternalAsset[] = registry.assets as ExternalAsset[];
export const EXTERNAL_ASSETS_BY_ID: ReadonlyMap<string, ExternalAsset> = new Map(EXTERNAL_ASSETS.map((a) => [a.id, a]));

/** Problems with one entry; empty when it may be shipped. */
export function validateExternalAsset(asset: ExternalAsset): string[] {
  const problems: string[] = [];
  if (!/^[a-z0-9-]{3,60}$/.test(asset.id)) problems.push("id must be kebab-case");
  if (!/^[a-f0-9]{32}$/.test(asset.source.uid)) problems.push("source.uid is not a Sketchfab uid");
  if (!asset.source.url.startsWith("https://sketchfab.com/")) problems.push("source.url must be a sketchfab.com link");
  if (!asset.source.author.username || !asset.source.author.displayName || !asset.source.author.profileUrl) problems.push("the author is incomplete");
  const exception = asset.licenseException;
  const excepted = !!exception && exception.slug === asset.source.license.slug && !!exception.reason && !!exception.approvedBy && !Number.isNaN(Date.parse(exception.approvedAt));
  if (!ACCEPTED_LICENSES.includes(asset.source.license.slug) && !excepted) problems.push(`licence ${asset.source.license.slug} is not accepted`);
  if (asset.source.license.slug !== "cc0" && !asset.attribution.includes(asset.source.author.displayName)) problems.push("the attribution does not credit the author");
  if (asset.status !== "downloaded") {
    if (!asset.path || !asset.path.startsWith(`assets/3d/external/${asset.category}/`)) problems.push("an optimised asset needs its path under assets/3d/external/<category>/");
    if (!asset.optimized) problems.push("an optimised asset needs its numbers");
  }
  if (asset.lite && (!asset.path || asset.lite.path !== asset.path.replace(/\.glb$/, "-lite.glb"))) problems.push("a lite copy must sit next to the main file as <id>-lite.glb");
  if (asset.status === "integrated" && asset.usedIn.length === 0) problems.push("an integrated asset must say where it is used");
  return problems;
}

export function externalAssetUrl(asset: ExternalAsset, baseUrl: string = import.meta.env.BASE_URL, variant: "full" | "lite" = "full"): string {
  if (!asset.path) throw new Error(`${asset.id} has not been optimised yet`);
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${base}${variant === "lite" && asset.lite ? asset.lite.path : asset.path}`;
}

/** What the app ships, for the credits page: downloaded-but-unused files need no credit. */
export function shippedExternalAssets(assets: readonly ExternalAsset[] = EXTERNAL_ASSETS): ExternalAsset[] {
  return assets.filter((a) => a.status === "integrated").sort((a, b) => a.name.localeCompare(b.name));
}
