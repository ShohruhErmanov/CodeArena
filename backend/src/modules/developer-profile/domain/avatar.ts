/**
 * Avatar configuration accepted by the API. Mirrors the frontend's outfit and
 * skin-tone ids (src/features/avatar/customization/appearance.ts). Cosmetic only:
 * avatar data never affects progression or scores.
 */
export const OUTFIT_IDS = ["midnight", "terminal", "violet", "graphite"] as const;
export const SKIN_TONE_IDS = ["tone1", "tone2", "tone3", "tone4", "tone5"] as const;

export type OutfitId = (typeof OUTFIT_IDS)[number];
export type SkinToneId = (typeof SKIN_TONE_IDS)[number];

export interface AvatarConfig {
  outfit: OutfitId;
  skinTone: SkinToneId;
}

export const DEFAULT_AVATAR: AvatarConfig = { outfit: "midnight", skinTone: "tone2" };

/** Reads stored JSON defensively: unknown or legacy values fall back to defaults. */
export function readAvatar(raw: unknown): AvatarConfig {
  const value = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    outfit: OUTFIT_IDS.includes(value.outfit as OutfitId) ? (value.outfit as OutfitId) : DEFAULT_AVATAR.outfit,
    skinTone: SKIN_TONE_IDS.includes(value.skinTone as SkinToneId) ? (value.skinTone as SkinToneId) : DEFAULT_AVATAR.skinTone,
  };
}
