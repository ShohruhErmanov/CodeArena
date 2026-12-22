import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import type { AnimationClip, Group } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useWorldStore } from "@/features/world/store/worldStore";
import { describeAssetError } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { AVATAR_URLS, PLAYER_LOOK, type AvatarDetail } from "../assets";
import { WardrobeSource } from "../components/WardrobeSource";
import { resolveAppearanceColors } from "../customization/appearance";
import { modulesFor, needsWardrobe } from "../customization/wardrobe";
import { useAvatarStore } from "../stores/avatarStore";
import { AVATAR_MATERIAL_NAMES } from "../types/avatar";
import { AvatarBody } from "./AvatarBody";

interface DressedAvatar {
  body: AvatarBody;
  clips: AnimationClip[];
  /** Render this inside the same Canvas: it loads the wardrobe file while the look needs it. */
  wardrobe: ReactNode;
}

/**
 * An avatar wearing what the visitor chose. Suspends while the avatar file loads. Wardrobe items
 * arrive later without hiding the avatar: until then, or if their file fails, the default is worn.
 */
export function useDressedAvatar(detail: AvatarDetail, castShadow: boolean): DressedAvatar {
  const gltf = useManagedGLTF(AVATAR_URLS[detail].avatar);
  const appearance = useAvatarStore((s) => s.appearance);
  const details = useAvatarStore((s) => s.details);
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const invalidate = useThree((s) => s.invalidate);
  const [wardrobe, setWardrobe] = useState<Group | null>(null);
  const body = useMemo(() => new AvatarBody(gltf.scene, castShadow), [gltf.scene, castShadow]);

  useEffect(() => () => body.dispose(), [body]);
  useLayoutEffect(() => {
    if (!PLAYER_LOOK.customizable) body.dress(PLAYER_LOOK.modules, [gltf.scene]);
    else body.dress(modulesFor(details, wardrobe !== null), wardrobe ? [gltf.scene, wardrobe] : [gltf.scene]);
    invalidate();
  }, [body, details, wardrobe, gltf.scene, invalidate]);
  useLayoutEffect(() => {
    if (!PLAYER_LOOK.customizable) return; // a textured character keeps its own colours
    body.recolor(resolveAppearanceColors(appearance, details.hairColor), AVATAR_MATERIAL_NAMES.accent);
    invalidate();
  }, [body, appearance, details.hairColor, invalidate]);

  const onError = useCallback(
    (error: Error) => setAssetState("avatarWardrobe", { status: "error", message: describeAssetError(error) }),
    [setAssetState],
  );
  return {
    body,
    clips: gltf.animations,
    wardrobe: PLAYER_LOOK.customizable && needsWardrobe(details) && (
      <ErrorBoundary fallback={null} onError={onError}>
        <Suspense fallback={null}>
          <WardrobeSource url={AVATAR_URLS[detail].wardrobe} onScene={setWardrobe} />
        </Suspense>
      </ErrorBoundary>
    ),
  };
}
