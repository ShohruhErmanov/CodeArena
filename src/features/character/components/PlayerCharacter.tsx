import { Suspense, useCallback, type RefObject } from "react";
import type { Group } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { AvatarDetail } from "@/features/avatar/assets";
import { DeveloperAvatar } from "@/features/avatar/components/DeveloperAvatar";
import { PlaceholderAvatar } from "@/features/avatar/components/PlaceholderAvatar";
import { describeAssetError } from "@/three/loaders/assetRegistry";
import { useWorldStore } from "@/features/world/store/worldStore";
import type { CharacterRuntime } from "../runtime";

interface PlayerCharacterProps {
  runtime: CharacterRuntime;
  /** Scene node the simulation moves every frame (position + heading). */
  nodeRef: RefObject<Group | null>;
  detail: AvatarDetail;
  castShadow: boolean;
  animate: boolean;
  reducedMotion: boolean;
}

/** The player's scene node: the rigged avatar, or a same-size placeholder while loading or after a failure. */
export function PlayerCharacter({ runtime, nodeRef, detail, castShadow, animate, reducedMotion }: PlayerCharacterProps) {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const onLoaded = useCallback(() => setAssetState("developerAvatar", { status: "loaded" }), [setAssetState]);
  const onError = useCallback(
    (error: Error) => setAssetState("developerAvatar", { status: "error", message: describeAssetError(error) }),
    [setAssetState],
  );
  const c = runtime.character;

  return (
    <group ref={nodeRef} name="player" position={[c.x, c.y, c.z]} rotation-y={c.yaw}>
      <ErrorBoundary fallback={<PlaceholderAvatar variant="fallback" />} onError={onError}>
        <Suspense fallback={<PlaceholderAvatar variant="loading" />}>
          <DeveloperAvatar runtime={runtime} detail={detail} castShadow={castShadow} animate={animate} reducedMotion={reducedMotion} onLoaded={onLoaded} />
        </Suspense>
      </ErrorBoundary>
    </group>
  );
}
