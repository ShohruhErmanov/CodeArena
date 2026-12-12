import { MeshStandardMaterial } from "three";
import { palette } from "@/three/materials/palette";
import { useDisposables } from "@/three/utils/useDisposables";

interface PlaceholderTowerProps {
  /** "loading": dim wireframe silhouette; "fallback": solid stand-in when the GLB failed. */
  variant: "loading" | "fallback";
}

/**
 * Stand-in for the Developer Tower with the same footprint and height (≈60 m),
 * so camera framing and the plaza layout stay correct whatever happens to the GLB.
 */
export function PlaceholderTower({ variant }: PlaceholderTowerProps) {
  const materials = useDisposables(() => ({
    body: new MeshStandardMaterial({
      color: palette.metal,
      metalness: 0.85,
      roughness: 0.3,
      wireframe: variant === "loading",
      transparent: variant === "loading",
      opacity: variant === "loading" ? 0.35 : 1,
    }),
    accent: new MeshStandardMaterial({
      color: palette.electricBlue,
      emissive: palette.electricBlue,
      emissiveIntensity: variant === "loading" ? 0.4 : 1.2,
      toneMapped: false,
    }),
  }));

  return (
    <group name={`developer-tower-placeholder-${variant}`}>
      <mesh position={[0, 3, 0]} material={materials.body} castShadow receiveShadow>
        <boxGeometry args={[18, 6, 18]} />
      </mesh>
      <mesh position={[0, 28, 0]} material={materials.body} castShadow>
        <boxGeometry args={[11, 44, 11]} />
      </mesh>
      <mesh position={[0, 52, 0]} material={materials.body} castShadow>
        <boxGeometry args={[8, 4, 8]} />
      </mesh>
      <mesh position={[0, 57, 0]} material={materials.accent}>
        <cylinderGeometry args={[0.25, 0.25, 6, 8]} />
      </mesh>
    </group>
  );
}
