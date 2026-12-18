import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";

/** "lite" has the same modules, joints and clips with about a third of the triangles. */
export type AvatarDetail = "full" | "lite";

export const AVATAR_URLS: Record<AvatarDetail, { avatar: string; wardrobe: string }> = {
  full: { avatar: assetUrl(MODEL_ASSETS.developerAvatar), wardrobe: assetUrl(MODEL_ASSETS.avatarWardrobe) },
  lite: { avatar: assetUrl(MODEL_ASSETS.developerAvatarLite), wardrobe: assetUrl(MODEL_ASSETS.avatarWardrobeLite) },
};
