import { create } from "zustand";
import { persist } from "zustand/middleware";
import { preferenceStorage } from "@/lib/storage";
import { clampDistance } from "./followCamera";
import { ZOOM } from "./zoom";

/**
 * explore: third-person camera following the avatar (continuous rendering).
 * tour:    Phase 1 orbit camera with location stops (on-demand rendering).
 */
export type CameraMode = "explore" | "tour";

interface CameraState {
  mode: CameraMode;
  /** Preferred follow distance (metres); persisted. */
  followDistance: number;
  /** Mouse/touch orbit sensitivity multiplier; persisted. */
  sensitivity: number;
  setMode: (mode: CameraMode) => void;
  setFollowDistance: (distance: number) => void;
  setSensitivity: (value: number) => void;
}

export const useCameraStore = create<CameraState>()(
  persist(
    (set) => ({
      mode: "explore",
      followDistance: ZOOM.start,
      sensitivity: 1,
      setMode: (mode) => set({ mode }),
      setFollowDistance: (distance) => set({ followDistance: clampDistance(distance) }),
      setSensitivity: (value) => set({ sensitivity: Math.min(2, Math.max(0.4, value)) }),
    }),
    {
      name: "codearena.camera",
      version: 2,
      storage: preferenceStorage,
      // Version 1 kept distances of another range, mostly its own far default: only the sensitivity still means the same.
      migrate: (old) => {
        const sensitivity = (old as Partial<CameraState> | undefined)?.sensitivity;
        return { followDistance: ZOOM.start, sensitivity: typeof sensitivity === "number" ? sensitivity : 1 };
      },
      // The mode is session state: every visit starts in explore mode.
      partialize: (s) => ({ followDistance: s.followDistance, sensitivity: s.sensitivity }),
    },
  ),
);
