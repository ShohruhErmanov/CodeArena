export type AssetId = "developerTower" | "developerAvatar" | "techDistrict";

export interface ModelAsset {
  id: AssetId;
  label: string;
  /** Path under /public, without the base URL. */
  path: string;
  /** Upper bound checked by tests/assets: keeps the asset budget honest. */
  maxBytes: number;
  maxTriangles: number;
}

/** Single source of truth for 3D assets the app is allowed to load. */
export const MODEL_ASSETS: Record<AssetId, ModelAsset> = {
  developerTower: {
    id: "developerTower",
    label: "Developer Tower",
    path: "assets/3d/buildings/developer-tower.glb",
    maxBytes: 1_500_000,
    maxTriangles: 60_000,
  },
  developerAvatar: {
    id: "developerAvatar",
    label: "Developer avatar",
    path: "assets/3d/characters/developer-avatar.glb",
    maxBytes: 600_000,
    maxTriangles: 15_000,
  },
  techDistrict: {
    id: "techDistrict",
    label: "Tech District buildings",
    path: "assets/3d/districts/tech-district.glb",
    maxBytes: 1_200_000,
    maxTriangles: 30_000,
  },
};

/** Short, user-facing reason for a failed asset load (no stack traces in the UI). */
export function describeAssetError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/404|not found/i.test(message)) return "file not found";
  if (/fetch|network|Failed to load/i.test(message)) return "network error";
  if (/JSON|Unexpected|glTF|magic|version/i.test(message)) return "file is not a valid glTF model";
  return message.length > 80 ? `${message.slice(0, 77)}...` : message || "unknown error";
}

export function assetUrl(asset: ModelAsset, baseUrl: string = import.meta.env.BASE_URL): string {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${base}${asset.path}`;
}
