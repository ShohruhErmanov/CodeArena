export type AssetId = "developerTower";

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
};

export function assetUrl(asset: ModelAsset, baseUrl: string = import.meta.env.BASE_URL): string {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${base}${asset.path}`;
}
