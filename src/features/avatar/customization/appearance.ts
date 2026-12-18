import type { AvatarAppearance, AvatarMaterialSlot, Outfit, OutfitId, SkinToneId } from "../types/avatar";
import { AVATAR_MATERIAL_NAMES } from "../types/avatar";
import { DEFAULT_DETAILS, hairColorHex, type HairColorId } from "./wardrobe";

export const OUTFITS: Record<OutfitId, Outfit> = {
  midnight: {
    id: "midnight",
    label: "Midnight",
    colors: { hoodie: "#26365c", pants: "#1b2130", accent: "#3d8bff" },
  },
  terminal: {
    id: "terminal",
    label: "Terminal",
    colors: { hoodie: "#1f2a24", pants: "#161b1f", accent: "#4ade9b" },
  },
  violet: {
    id: "violet",
    label: "Violet",
    colors: { hoodie: "#3a2a66", pants: "#1b1f2e", accent: "#a78bfa" },
  },
  graphite: {
    id: "graphite",
    label: "Graphite",
    colors: { hoodie: "#3a3f4a", pants: "#20242c", accent: "#f5a524" },
  },
};

export const OUTFIT_ORDER: readonly OutfitId[] = ["midnight", "terminal", "violet", "graphite"];

export const SKIN_TONES: Record<SkinToneId, string> = {
  tone1: "#f1c9a5",
  tone2: "#d9a07a",
  tone3: "#b67b55",
  tone4: "#8d5a3b",
  tone5: "#5e3a26",
};

export const SKIN_TONE_ORDER: readonly SkinToneId[] = ["tone1", "tone2", "tone3", "tone4", "tone5"];

export const DEFAULT_APPEARANCE: AvatarAppearance = { outfit: "midnight", skinTone: "tone2" };

/** Material name → colour for an appearance. The accent drives emissive too. */
export function resolveAppearanceColors(appearance: AvatarAppearance, hairColor: HairColorId = DEFAULT_DETAILS.hairColor): Map<string, string> {
  const outfit = OUTFITS[appearance.outfit] ?? OUTFITS.midnight;
  const colors = new Map<string, string>();
  for (const [slot, color] of Object.entries(outfit.colors) as Array<[AvatarMaterialSlot, string]>) {
    colors.set(AVATAR_MATERIAL_NAMES[slot], color);
  }
  colors.set(AVATAR_MATERIAL_NAMES.skin, SKIN_TONES[appearance.skinTone] ?? SKIN_TONES.tone2);
  colors.set(AVATAR_MATERIAL_NAMES.hair, hairColorHex(hairColor));
  return colors;
}

/** Guards persisted data: unknown ids from older versions fall back to defaults. */
export function sanitizeAppearance(value: Partial<AvatarAppearance> | undefined): AvatarAppearance {
  return {
    outfit: value?.outfit && value.outfit in OUTFITS ? value.outfit : DEFAULT_APPEARANCE.outfit,
    skinTone: value?.skinTone && value.skinTone in SKIN_TONES ? value.skinTone : DEFAULT_APPEARANCE.skinTone,
  };
}
