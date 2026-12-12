import { MeshStandardMaterial } from "three";
import { palette } from "@/three/materials/palette";
import { useDisposables } from "@/three/utils/useDisposables";

const PLAZA_RADIUS = 24;
const AVENUE_LENGTH = 110;
const AVENUE_WIDTH = 8;

/**
 * Plaza disc around the tower, an emissive guide ring and four avenues that act as
 * navigation references. Materials are created once and shared between meshes.
 */
export function CentralPlaza() {
  const materials = useDisposables(() => ({
    deck: new MeshStandardMaterial({ color: palette.charcoalLight, roughness: 0.55, metalness: 0.35 }),
    avenue: new MeshStandardMaterial({ color: palette.charcoal, roughness: 0.8, metalness: 0.1 }),
    guide: new MeshStandardMaterial({
      color: palette.electricBlue,
      emissive: palette.electricBlue,
      emissiveIntensity: 1.6,
      roughness: 0.4,
      toneMapped: false,
    }),
    laneLight: new MeshStandardMaterial({
      color: palette.violet,
      emissive: palette.violet,
      emissiveIntensity: 1.1,
      toneMapped: false,
    }),
  }));

  const avenues = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];

  return (
    <group>
      <mesh position={[0, 0.15, 0]} receiveShadow material={materials.deck}>
        <cylinderGeometry args={[PLAZA_RADIUS, PLAZA_RADIUS + 0.6, 0.3, 64]} />
      </mesh>
      <mesh position={[0, 0.31, 0]} rotation-x={-Math.PI / 2} material={materials.guide}>
        <ringGeometry args={[PLAZA_RADIUS - 1.4, PLAZA_RADIUS - 1.0, 96]} />
      </mesh>
      {avenues.map((angle) => (
        <group key={angle} rotation-y={angle}>
          <mesh
            position={[0, 0.06, PLAZA_RADIUS + AVENUE_LENGTH / 2 - 1]}
            receiveShadow
            material={materials.avenue}
          >
            <boxGeometry args={[AVENUE_WIDTH, 0.12, AVENUE_LENGTH]} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * (AVENUE_WIDTH / 2 - 0.3), 0.13, PLAZA_RADIUS + AVENUE_LENGTH / 2 - 1]}
              material={materials.laneLight}
            >
              <boxGeometry args={[0.15, 0.04, AVENUE_LENGTH]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
