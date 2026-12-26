import { create } from "zustand";
import type { LocationId } from "../config/locations";
import { AUTO_START, type AutoQuality } from "../config/adaptiveQuality";
import type { QualitySetting, QualityTier } from "../config/quality";
import type { AssetId } from "@/three/loaders/assetRegistry";

export type ViewMode = "3d" | "2d";
export type RendererStatus = "checking" | "ready" | "unsupported" | "error" | "context-lost";

export interface RendererStats {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

export type AssetState = { status: "loading" } | { status: "loaded" } | { status: "error"; message: string };

interface WorldState {
  activeLocation: LocationId;
  /** Incremented on every navigation request so re-selecting the same stop re-frames the camera. */
  navigationNonce: number;
  viewMode: ViewMode;
  qualitySetting: QualitySetting;
  /** What the measured frame rate did to Auto. */
  auto: AutoQuality;
  resolvedTier: QualityTier;
  rendererStatus: RendererStatus;
  rendererName: string | null;
  rendererError: string | null;
  sceneReady: boolean;
  /** Shaders are being compiled in the background and what needs them is not drawn yet. */
  compiling: boolean;
  /** The loading screen has gone: the player sees the city. */
  cityOpen: boolean;
  assets: Partial<Record<AssetId, AssetState>>;
  stats: RendererStats | null;
  infoPanelOpen: boolean;

  goTo: (location: LocationId) => void;
  setViewMode: (mode: ViewMode) => void;
  setQualitySetting: (setting: QualitySetting) => void;
  setAuto: (auto: AutoQuality) => void;
  setResolvedTier: (tier: QualityTier) => void;
  setRenderer: (status: RendererStatus, details?: { name?: string | null; error?: string | null }) => void;
  setSceneReady: (ready: boolean) => void;
  setCompiling: (compiling: boolean) => void;
  setAssetState: (id: AssetId, state: AssetState) => void;
  setStats: (stats: RendererStats) => void;
  setInfoPanelOpen: (open: boolean) => void;
}

export const useWorldStore = create<WorldState>()((set) => ({
  activeLocation: "overview",
  navigationNonce: 0,
  viewMode: "3d",
  qualitySetting: "auto",
  auto: AUTO_START,
  resolvedTier: "medium",
  rendererStatus: "checking",
  rendererName: null,
  rendererError: null,
  sceneReady: false,
  compiling: true,
  cityOpen: false,
  assets: {},
  stats: null,
  // Collapsed by default so the city stays visible.
  infoPanelOpen: false,

  goTo: (location) => set((s) => ({ activeLocation: location, navigationNonce: s.navigationNonce + 1 })),
  setViewMode: (viewMode) => set({ viewMode }),
  setQualitySetting: (qualitySetting) => set({ qualitySetting, auto: AUTO_START }),
  setAuto: (auto) => set({ auto }),
  setResolvedTier: (resolvedTier) => set({ resolvedTier }),
  setRenderer: (rendererStatus, details) =>
    set((s) => ({
      rendererStatus,
      rendererName: details?.name !== undefined ? details.name : s.rendererName,
      rendererError: details?.error !== undefined ? details.error : null,
      // Losing the renderer drops the scene; a restored or new context loads it again.
      sceneReady: rendererStatus === "ready" ? s.sceneReady : false,
    })),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  setCompiling: (compiling) => set((s) => (s.compiling === compiling ? s : { compiling })),
  setAssetState: (id, state) => set((s) => ({ assets: { ...s.assets, [id]: state } })),
  setStats: (stats) =>
    set((s) => {
      const prev = s.stats;
      const unchanged =
        prev &&
        prev.drawCalls === stats.drawCalls &&
        prev.triangles === stats.triangles &&
        prev.geometries === stats.geometries &&
        prev.textures === stats.textures;
      return unchanged ? s : { stats };
    }),
  setInfoPanelOpen: (infoPanelOpen) => set({ infoPanelOpen }),
}));

/** True when the 3D view cannot be shown, whatever the user picked. */
export function isRendererUnavailable(status: RendererStatus): boolean {
  return status === "unsupported" || status === "error";
}
