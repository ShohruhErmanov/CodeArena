import { useFrame } from "@react-three/fiber";
import { useEffect, type RefObject } from "react";
import type { DirectionalLight, Object3D } from "three";

interface ShadowFollowProps {
  lightRef: RefObject<DirectionalLight | null>;
  /** The object the shadow area should stay centred on (the player). */
  targetRef: RefObject<Object3D | null>;
  /** Light offset from the target; keeps the sun direction constant. */
  offset: readonly [number, number, number];
  /** Half-size of the shadow camera, metres. Smaller = sharper shadows. */
  extent: number;
  /** Extent and centre to restore on unmount (the static tour-mode setup). */
  restoreExtent: number;
}

/**
 * Keeps a tight shadow frustum centred on the player so shadows stay sharp
 * anywhere in the city. The centre snaps to whole shadow-map texels, which
 * stops shadow edges from shimmering while the player moves.
 */
export function ShadowFollow({ lightRef, targetRef, offset, extent, restoreExtent }: ShadowFollowProps) {
  useEffect(
    () => () => {
      const light = lightRef.current;
      if (!light) return;
      const cam = light.shadow.camera;
      cam.left = -restoreExtent;
      cam.right = restoreExtent;
      cam.top = restoreExtent;
      cam.bottom = -restoreExtent;
      cam.updateProjectionMatrix();
      light.position.set(...offset);
      light.target.position.set(0, 0, 0);
      light.target.updateMatrixWorld();
    },
    [lightRef, offset, restoreExtent],
  );

  useFrame(() => {
    const light = lightRef.current;
    const target = targetRef.current;
    if (!light || !target) return;
    const shadowCamera = light.shadow.camera;
    if (shadowCamera.right !== extent) {
      shadowCamera.left = -extent;
      shadowCamera.right = extent;
      shadowCamera.top = extent;
      shadowCamera.bottom = -extent;
      shadowCamera.updateProjectionMatrix();
    }
    const texel = (extent * 2) / Math.max(1, light.shadow.mapSize.x);
    const x = Math.round(target.position.x / texel) * texel;
    const z = Math.round(target.position.z / texel) * texel;
    light.position.set(x + offset[0], offset[1], z + offset[2]);
    light.target.position.set(x, 0, z);
    light.target.updateMatrixWorld();
  });
  return null;
}
