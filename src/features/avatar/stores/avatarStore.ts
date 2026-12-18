import { create } from "zustand";
import { persist } from "zustand/middleware";
import { preferenceStorage } from "@/lib/storage";
import { DEFAULT_APPEARANCE, sanitizeAppearance } from "../customization/appearance";
import { DEFAULT_DETAILS, sanitizeDetails, type AvatarDetails } from "../customization/wardrobe";
import type { AvatarAppearance, OutfitId, SkinToneId } from "../types/avatar";

interface AvatarState {
  /** What the server profile stores too. */
  appearance: AvatarAppearance;
  /** Hair, clothes and accessories: kept on this device only. */
  details: AvatarDetails;
  setOutfit: (outfit: OutfitId) => void;
  setSkinTone: (skinTone: SkinToneId) => void;
  setDetails: (change: Partial<AvatarDetails>) => void;
}

/** Avatar customisation: a cosmetic preference, so it is persisted locally. */
export const useAvatarStore = create<AvatarState>()(
  persist(
    (set) => ({
      appearance: DEFAULT_APPEARANCE,
      details: DEFAULT_DETAILS,
      setOutfit: (outfit) => set((s) => ({ appearance: { ...s.appearance, outfit } })),
      setSkinTone: (skinTone) => set((s) => ({ appearance: { ...s.appearance, skinTone } })),
      setDetails: (change) => set((s) => ({ details: sanitizeDetails({ ...s.details, ...change }) })),
    }),
    {
      name: "codearena.avatar",
      version: 1,
      storage: preferenceStorage,
      partialize: (s) => ({ appearance: s.appearance, details: s.details }),
      merge: (persisted, current) => ({
        ...current,
        appearance: sanitizeAppearance((persisted as Partial<AvatarState> | undefined)?.appearance),
        details: sanitizeDetails((persisted as Partial<AvatarState> | undefined)?.details),
      }),
    },
  ),
);
