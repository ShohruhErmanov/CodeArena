import { readFile } from "node:fs/promises";
import { inside, publish, requireSafe } from "./workspace.js";
import type { SketchfabModel } from "./api.js";

/** Same file the app reads: src/three/loaders/external-assets.json (schema in src/three/loaders/externalAssets.ts). */
export const REGISTRY_PATH = "src/three/loaders/external-assets.json";
export const CATEGORIES = ["furniture", "interior", "environment", "vegetation", "technology", "props", "buildings", "characters", "vehicles"] as const;
export type Category = (typeof CATEGORIES)[number];
export type AssetStatus = "downloaded" | "optimized" | "integrated";

export interface ExternalAssetEntry {
  id: string;
  name: string;
  category: Category;
  /** Under /public once optimised; null before. */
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
  /** Credit line shown on the credits page. */
  attribution: string;
  /** True once CodeArena changed it (optimisation counts). */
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
  status: AssetStatus;
  /** Where the app places it (component or scene names); empty until integrated. */
  usedIn: string[];
  /**
   * Set only when the project owner explicitly accepted a licence outside the pipeline's policy for this one
   * model. The licence itself is still recorded as the author published it and is shown on /credits.
   */
  licenseException?: LicenseException;
}

export interface LicenseException {
  slug: string;
  reason: string;
  approvedBy: string;
  approvedAt: string;
}

export interface Registry {
  $comment: string;
  assets: ExternalAssetEntry[];
}

export const REGISTRY_COMMENT =
  "Third-party 3D assets with their source and licence. Written by sketchfab-mcp and scripts/assets/process-external.mjs; read by src/three/loaders/externalAssets.ts and the credits page. Never remove an entry's source or attribution while its file is in use.";

const snapshots = new WeakMap<Registry, string>();

export async function readRegistry(root: string): Promise<Registry> {
  const raw = await readFile(await inside(root, REGISTRY_PATH), "utf8");
  const parsed = JSON.parse(raw) as Registry;
  requireSafe(Array.isArray(parsed.assets) && new Set(parsed.assets.map(a => a.id)).size === parsed.assets.length &&
    new Set(parsed.assets.map(a => a.source.uid)).size === parsed.assets.length, "INVALID_REGISTRY", "Invalid or duplicate asset records.");
  snapshots.set(parsed, raw);
  return parsed;
}

export function registryChange(registry: Registry) {
  const previous = snapshots.get(registry);
  requireSafe(previous, "STALE", "Read the registry before writing.");
  return { file: REGISTRY_PATH, previous, next: { ...registry, assets: [...registry.assets].sort((a,b) => a.id.localeCompare(b.id)) } };
}

export async function writeRegistry(root: string, registry: Registry) {
  await publish(root, [registryChange(registry)]);
}

/** kebab-case from the model's name plus a short uid suffix, so two "Chair"s never collide. */
export function assetId(name: string, uid: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "model"}-${uid.slice(0, 6)}`;
}

/** The licence's own credit requirement, in one line. */
export function attributionText(model: SketchfabModel): string {
  const license = model.license;
  const who = `${model.user.displayName} (${model.user.profileUrl})`;
  if (license?.slug === "cc0") return `"${model.name}" by ${who} on Sketchfab (${model.viewerUrl}), CC0 Public Domain. Optimised for real-time use by CodeArena.`;
  return `"${model.name}" by ${who} on Sketchfab (${model.viewerUrl}), licensed under ${license?.fullName ?? license?.label ?? "unknown"} (${license?.url ?? "no licence link"}). Optimised for real-time use by CodeArena.`;
}

export const findByUid = (registry: Registry, uid: string) => registry.assets.find((a) => a.source.uid === uid) ?? null;
export const findById = (registry: Registry, id: string) => registry.assets.find((a) => a.id === id) ?? null;
