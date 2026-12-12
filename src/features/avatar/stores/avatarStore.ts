import { create } from "zustand";
import { persist } from "zustand/middleware";
import { preferenceStorage } from "@/lib/storage";
import { DEFAULT_APPEARANCE, sanitizeAppearance } from "../customization/appearance";
import type { AvatarAppearance, OutfitId, SkinToneId } from "../types/avatar";

interface AvatarState {
  appearance: AvatarAppearance;
  setOutfit: (outfit: OutfitId) => void;
  setSkinTone: (skinTone: SkinToneId) => void;
}

/** Avatar customisation: a cosmetic preference, so it is persisted locally. */
export const useAvatarStore = create<AvatarState>()(
  persist(
    (set) => ({
      appearance: DEFAULT_APPEARANCE,
      setOutfit: (outfit) => set((s) => ({ appearance: { ...s.appearance, outfit } })),
      setSkinTone: (skinTone) => set((s) => ({ appearance: { ...s.appearance, skinTone } })),
    }),
    {
      name: "codearena.avatar",
      version: 1,
      storage: preferenceStorage,
      partialize: (s) => ({ appearance: s.appearance }),
      merge: (persisted, current) => ({
        ...current,
        appearance: sanitizeAppearance((persisted as Partial<AvatarState> | undefined)?.appearance),
      }),
    },
  ),
);
