import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Object3D, PointLight } from "three";
import { palette } from "../materials/palette";

interface FollowLightProps {
  targetRef: RefObject<Object3D | null>;
}

/**
 * A soft, short-range light that travels with the player (above and behind the
 * camera side) so the avatar reads clearly in shaded streets at dusk.
 * Linear falloff: with the physical one, a branch right above the player would flare up.
 * No shadows; its 9 m range keeps the per-pixel cost local.
 */
export function FollowLight({ targetRef }: FollowLightProps) {
  const light = useRef<PointLight>(null);
  useFrame(() => {
    const target = targetRef.current;
    if (!target || !light.current) return;
    light.current.position.set(target.position.x, target.position.y + 3.2, target.position.z);
  });
  return <pointLight ref={light} color={palette.moonlight} intensity={2} distance={9} decay={1} />;
}
