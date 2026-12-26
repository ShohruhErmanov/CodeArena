/** States of the animation machine and their clips (glTF animation names); the walk and the run have a slower clip each (animations/gaits.ts). */
export const AVATAR_CLIPS = ["Idle", "Walk", "Run", "Jump", "Land"] as const;
export type AvatarClip = (typeof AVATAR_CLIPS)[number];

/** Materials the app may recolour; names match the GLB (CA_Avatar_*). */
export type AvatarMaterialSlot = "hoodie" | "pants" | "accent" | "hair" | "skin" | "shoes" | "gear";

export const AVATAR_MATERIAL_NAMES: Record<AvatarMaterialSlot, string> = {
  hoodie: "CA_Avatar_Hoodie",
  pants: "CA_Avatar_Pants",
  accent: "CA_Avatar_Accent",
  hair: "CA_Avatar_Hair",
  skin: "CA_Avatar_Skin",
  shoes: "CA_Avatar_Shoes",
  gear: "CA_Avatar_Gear",
};

export type OutfitId = "midnight" | "terminal" | "violet" | "graphite";

export interface Outfit {
  id: OutfitId;
  label: string;
  /** Colours applied over the GLB defaults; slots left out keep the authored colour. */
  colors: Partial<Record<AvatarMaterialSlot, string>>;
}

export interface AvatarAppearance {
  outfit: OutfitId;
  skinTone: SkinToneId;
}

export type SkinToneId = "tone1" | "tone2" | "tone3" | "tone4" | "tone5";
