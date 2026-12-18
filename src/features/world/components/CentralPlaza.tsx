import { createLibraryMaterial } from "@/three/materials/materialLibrary";
import { useDisposables } from "@/three/utils/useDisposables";
import { AVENUE, STREET_HEIGHTS } from "../config/streets";
import { PLAZA_DECK_HEIGHT, PLAZA_RADIUS } from "../config/worldLayout";

const LENGTH = AVENUE.end - PLAZA_RADIUS + 1;

/**
 * Stand-in for city-streets.glb: plaza disc and four avenues at their real sizes, built in code.
 * Shown only when the model fails to load, so movement and wayfinding still make sense.
 */
export function CentralPlaza() {
  const materials = useDisposables(() => ({
    deck: createLibraryMaterial("CA_Paving", null),
    avenue: createLibraryMaterial("CA_Asphalt", null),
  }));
  return (
    <group name="plaza-fallback">
      <mesh position={[0, PLAZA_DECK_HEIGHT / 2, 0]} receiveShadow material={materials.deck}>
        <cylinderGeometry args={[PLAZA_RADIUS, PLAZA_RADIUS + 0.6, PLAZA_DECK_HEIGHT, 64]} />
      </mesh>
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle) => (
        <group key={angle} rotation-y={angle}>
          <mesh position={[0, STREET_HEIGHTS.road / 2, PLAZA_RADIUS - 1 + LENGTH / 2]} receiveShadow material={materials.avenue}>
            <boxGeometry args={[AVENUE.road * 2, STREET_HEIGHTS.road, LENGTH]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
