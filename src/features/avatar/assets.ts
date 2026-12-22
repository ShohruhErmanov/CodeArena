import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";

/** "lite" has the same modules, joints and clips with about a third of the triangles. */
export type AvatarDetail = "full" | "lite";

export const AVATAR_URLS: Record<AvatarDetail, { avatar: string; wardrobe: string }> = {
  full: { avatar: assetUrl(MODEL_ASSETS.playerAvatar), wardrobe: assetUrl(MODEL_ASSETS.avatarWardrobe) },
  lite: { avatar: assetUrl(MODEL_ASSETS.playerAvatarLite), wardrobe: assetUrl(MODEL_ASSETS.avatarWardrobeLite) },
};

/**
 * The character the player wears. Since 2026-12-21 it is "3D person" (a Ready Player Me avatar on Sketchfab, CC BY 4.0):
 * one module ("Person") with its own textures, so the v3 wardrobe and recolouring do not apply to it. The v3 files
 * stay in the registry and their tests; switching back means pointing AVATAR_URLS at them and setting customizable.
 */
export const PLAYER_LOOK = {
  modules: ["Person"] as readonly string[],
  customizable: false,
  /** Measured on the rig (scripts/blender/person_avatar.py): hips above the feet, head centre, head top. */
  hipsHeight: 1.019,
  headHeight: 1.7,
  headTop: 1.857,
} as const;
