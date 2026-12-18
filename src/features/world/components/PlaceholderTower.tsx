import { MeshStandardMaterial } from "three";
import { palette } from "@/three/materials/palette";
import { useDisposables } from "@/three/utils/useDisposables";

/**
 * Stand-in for the Developer Tower with the same footprint and height (≈60 m),
 * so camera framing and the plaza layout stay correct if the model files fail.
 */
export function PlaceholderTower() {
  const materials = useDisposables(() => ({
    body: new MeshStandardMaterial({
      color: palette.metal,
      metalness: 0.85,
      roughness: 0.3,
    }),
    accent: new MeshStandardMaterial({
      color: palette.electricBlue,
      emissive: palette.electricBlue,
      emissiveIntensity: 1.2,
      toneMapped: false,
    }),
  }));

  return (
    <group name="developer-tower-placeholder">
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
