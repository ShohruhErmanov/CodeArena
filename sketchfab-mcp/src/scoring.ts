import type { SketchfabModel } from "./api.js";
import { checkEligibility, type Eligibility } from "./license.js";
import type { PermissibleLicense } from "./config.js";

/** Budget for one placed asset; defaults suit a prop seen at walking distance in the city. */
export interface AssetBudget {
  /** Triangles that already look good; more is accepted up to `maxFaces`, scored lower. */
  idealFaces: number;
  maxFaces: number;
  /** GLB archive size in bytes. */
  maxBytes: number;
  maxTextureResolution: number;
  maxTextures: number;
}

export const BUDGETS = {
  prop: { idealFaces: 3_000, maxFaces: 25_000, maxBytes: 8_000_000, maxTextureResolution: 2048, maxTextures: 6 },
  furniture: { idealFaces: 5_000, maxFaces: 40_000, maxBytes: 12_000_000, maxTextureResolution: 2048, maxTextures: 8 },
  vegetation: { idealFaces: 4_000, maxFaces: 30_000, maxBytes: 10_000_000, maxTextureResolution: 2048, maxTextures: 6 },
  building: { idealFaces: 15_000, maxFaces: 120_000, maxBytes: 30_000_000, maxTextureResolution: 4096, maxTextures: 16 },
} as const satisfies Record<string, AssetBudget>;
export type BudgetName = keyof typeof BUDGETS;

/** Weights from the brief; the licence is a gate, not a weight. */
export const WEIGHTS = { relevance: 0.3, geometry: 0.2, textures: 0.15, size: 0.2, reusability: 0.15 } as const;

export interface ScoredCandidate {
  uid: string;
  name: string;
  url: string;
  author: string;
  license: string | null;
  eligibility: Eligibility;
  /** 0–100 when eligible; null when the gate rejected it. */
  score: number | null;
  parts: Record<keyof typeof WEIGHTS, number>;
  notes: string[];
  faces: number;
  glbBytes: number | null;
  textures: { count: number | null; maxResolution: number | null };
}

const words = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

/**
 * How well the model matches the best of the request's phrases: the share of that phrase's words found
 * in the name (full weight) or in tags, categories and description (half weight).
 */
export function relevance(model: SketchfabModel, terms: string[]): number {
  const name = new Set(words(model.name));
  const meta = new Set([...model.tags.flatMap((t) => words(t.name)), ...model.categories.flatMap((c) => words(c.name)), ...words(model.description ?? "").slice(0, 60)]);
  const match = (w: string) => (name.has(w) || name.has(`${w}s`) || name.has(w.replace(/s$/, "")) ? 1 : meta.has(w) || meta.has(`${w}s`) ? 0.5 : 0);
  let best = 0;
  for (const phrase of terms) {
    const wanted = [...new Set(words(phrase))];
    if (wanted.length > 0) best = Math.max(best, wanted.reduce((sum, w) => sum + match(w), 0) / wanted.length);
  }
  return best;
}

/** 1 at or below the ideal count, falling linearly to 0 at the maximum; tiny meshes (< 50 triangles) score low. */
export function geometryScore(faces: number, budget: AssetBudget): number {
  if (faces < 50) return 0.2;
  if (faces <= budget.idealFaces) return 1;
  if (faces >= budget.maxFaces) return 0;
  return 1 - (faces - budget.idealFaces) / (budget.maxFaces - budget.idealFaces);
}

export function textureScore(model: SketchfabModel, budget: AssetBudget): number {
  const archive = model.archives?.glb ?? model.archives?.gltf;
  const count = archive?.textureCount ?? model.textureCount ?? null;
  const res = archive?.textureMaxResolution ?? null;
  let score = 0.6;
  if (count !== null && count > 0) score += 0.2; // textured
  if (model.pbrType && model.pbrType !== "false") score += 0.1;
  if (count !== null && count > budget.maxTextures) score -= 0.4;
  if (res !== null && res > budget.maxTextureResolution) score -= 0.3;
  if ((model.materialCount ?? 0) > 8) score -= 0.2;
  return Math.max(0, Math.min(1, score));
}

export function sizeScore(bytes: number | null, budget: AssetBudget): number {
  if (bytes === null) return 0.3;
  if (bytes <= budget.maxBytes / 4) return 1;
  if (bytes >= budget.maxBytes) return 0;
  return 1 - (bytes - budget.maxBytes / 4) / ((budget.maxBytes * 3) / 4);
}

/** Single, static, centred-looking objects reuse best; scenes, rigs and animations less so. */
export function reusabilityScore(model: SketchfabModel): number {
  let score = 1;
  if ((model.animationCount ?? 0) > 0) score -= 0.3;
  const name = model.name.toLowerCase();
  if (/\b(scene|room|pack|collection|set|kit|environment|diorama)\b/.test(name)) score -= 0.35;
  if (/\b(rigged|character)\b/.test(name)) score -= 0.25;
  return Math.max(0, score);
}

export function scoreCandidate(model: SketchfabModel, terms: string[], budget: AssetBudget, allowed: readonly PermissibleLicense[]): ScoredCandidate {
  const eligibility = checkEligibility(model, allowed);
  const archive = model.archives?.glb ?? model.archives?.gltf ?? null;
  const faces = archive?.faceCount ?? model.faceCount;
  const parts = {
    relevance: relevance(model, terms),
    geometry: geometryScore(faces, budget),
    textures: textureScore(model, budget),
    size: sizeScore(archive?.size ?? null, budget),
    reusability: reusabilityScore(model),
  };
  const notes: string[] = [];
  if (parts.relevance < 0.34) notes.push("weak match to the request");
  if (faces > budget.maxFaces) notes.push(`${faces.toLocaleString("en")} triangles is over the ${budget.maxFaces.toLocaleString("en")} limit`);
  if (archive?.size && archive.size > budget.maxBytes) notes.push(`${(archive.size / 1e6).toFixed(1)} MB download is over the ${(budget.maxBytes / 1e6).toFixed(0)} MB limit`);
  if ((archive?.textureMaxResolution ?? 0) > budget.maxTextureResolution) notes.push(`textures up to ${archive?.textureMaxResolution}px need downscaling`);
  const weighted = (Object.keys(WEIGHTS) as Array<keyof typeof WEIGHTS>).reduce((sum, k) => sum + WEIGHTS[k] * parts[k], 0);
  return {
    uid: model.uid,
    name: model.name,
    url: model.viewerUrl,
    author: model.user.username,
    license: eligibility.licenseSlug,
    eligibility,
    score: eligibility.eligible ? Math.round(weighted * 100) : null,
    parts,
    notes,
    faces,
    glbBytes: archive?.size ?? null,
    textures: { count: archive?.textureCount ?? null, maxResolution: archive?.textureMaxResolution ?? null },
  };
}

/** Eligible candidates, best first; the rejected ones follow with their reasons. A score below 45 is not selected. */
export function rank(candidates: ScoredCandidate[], minimum = 45): { selected: ScoredCandidate[]; rejected: ScoredCandidate[] } {
  const eligible = candidates.filter((c) => c.score !== null).sort((a, b) => b.score! - a.score!);
  return {
    selected: eligible.filter((c) => c.score! >= minimum),
    rejected: [...eligible.filter((c) => c.score! < minimum), ...candidates.filter((c) => c.score === null)],
  };
}
