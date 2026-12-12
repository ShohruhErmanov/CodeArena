import { create } from "zustand";
import { persist } from "zustand/middleware";
import { preferenceStorage } from "@/lib/storage";
import { clampDistance } from "./followCamera";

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
      followDistance: 6.5,
      sensitivity: 1,
      setMode: (mode) => set({ mode }),
      setFollowDistance: (distance) => set({ followDistance: clampDistance(distance) }),
      setSensitivity: (value) => set({ sensitivity: Math.min(2, Math.max(0.4, value)) }),
    }),
    {
      name: "codearena.camera",
      version: 1,
      storage: preferenceStorage,
      // The mode is session state: every visit starts in explore mode.
      partialize: (s) => ({ followDistance: s.followDistance, sensitivity: s.sensitivity }),
    },
  ),
);
