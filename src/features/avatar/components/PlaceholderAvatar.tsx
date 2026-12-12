import { MeshStandardMaterial } from "three";
import { palette } from "@/three/materials/palette";
import { useDisposables } from "@/three/utils/useDisposables";

/**
 * Stand-in shown while the avatar GLB streams in or if it fails: same height and
 * footprint as the real avatar, so movement and the camera are unaffected. Static:
 * it has no skeleton, so no clips play on it.
 */
export function PlaceholderAvatar({ variant }: { variant: "loading" | "fallback" }) {
  const { body, visor } = useDisposables(() => ({
    body: new MeshStandardMaterial({
      color: palette.metal,
      roughness: 0.5,
      metalness: 0.4,
      transparent: variant === "loading",
      opacity: variant === "loading" ? 0.45 : 1,
    }),
    visor: new MeshStandardMaterial({ color: palette.electricBlue, emissive: palette.electricBlue, emissiveIntensity: 1.5, toneMapped: false }),
  }));
  return (
    <group name={`avatar-placeholder-${variant}`}>
      <mesh position={[0, 0.8, 0]} material={body} castShadow>
        <capsuleGeometry args={[0.28, 1.0, 4, 12]} />
      </mesh>
      <mesh position={[0, 1.6, 0]} material={body} castShadow>
        <sphereGeometry args={[0.17, 16, 12]} />
      </mesh>
      <mesh position={[0, 1.62, 0.14]} material={visor}>
        <boxGeometry args={[0.22, 0.06, 0.06]} />
      </mesh>
    </group>
  );
}
