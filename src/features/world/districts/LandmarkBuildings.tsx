import { MeshBasicMaterial, MeshStandardMaterial } from "three";
import { palette } from "@/three/materials/palette";
import { useDisposables } from "@/three/utils/useDisposables";
import { BUILDINGS, type Building } from "../config/buildings";
import { DISTRICTS } from "../config/districts";

type Materials = ReturnType<typeof createMaterials>;

function createMaterials() {
  return {
    shell: new MeshStandardMaterial({ color: palette.charcoalLight, metalness: 0.55, roughness: 0.45 }),
    glass: new MeshStandardMaterial({ color: "#1c4580", metalness: 0.45, roughness: 0.1 }),
    blue: new MeshBasicMaterial({ color: palette.electricBlue, toneMapped: false }),
    violet: new MeshBasicMaterial({ color: palette.violet, toneMapped: false }),
  };
}

/**
 * Placeholder landmarks for districts that are not built yet. Each has the
 * registry footprint (so collision and interaction are exact), a recognisable
 * silhouette and an accent band. All landmarks share four materials.
 */
function Landmark({ building, m }: { building: Building; m: Materials }) {
  const [x, z] = building.center;
  const [w, d] = building.size;
  const h = building.height;
  const accent = DISTRICTS[building.districtId].accent === "violet" ? m.violet : m.blue;
  if (building.source.kind !== "procedural") return null;

  switch (building.source.shape) {
    case "arena":
      return (
        <group position={[x, 0, z]} name={building.id}>
          <mesh position={[0, h / 2, 0]} material={m.shell} castShadow receiveShadow>
            <cylinderGeometry args={[w / 2 - 1, w / 2, h, 32]} />
          </mesh>
          <mesh position={[0, h - 1.5, 0]} material={accent}>
            <cylinderGeometry args={[w / 2 - 0.85, w / 2 - 0.85, 0.6, 32, 1, true]} />
          </mesh>
          <mesh position={[0, h + 0.3, 0]} material={m.glass}>
            <cylinderGeometry args={[w / 2 - 3, w / 2 - 1, 0.6, 32]} />
          </mesh>
        </group>
      );
    case "academy":
      return (
        <group position={[x, 0, z]} name={building.id}>
          <mesh position={[0, h * 0.35, 0]} material={m.shell} castShadow receiveShadow>
            <boxGeometry args={[w, h * 0.7, d]} />
          </mesh>
          <mesh position={[0, h * 0.85, 0]} material={m.glass} castShadow>
            <boxGeometry args={[w * 0.7, h * 0.3, d * 0.7]} />
          </mesh>
          <mesh position={[0, h * 0.7, d / 2 + 0.05]} material={accent}>
            <boxGeometry args={[w * 0.9, 0.4, 0.1]} />
          </mesh>
        </group>
      );
    case "hq":
      return (
        <group position={[x, 0, z]} name={building.id}>
          <mesh position={[0, h / 2, 0]} material={m.glass} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
          </mesh>
          {[0.25, 0.5, 0.75].map((f) => (
            <mesh key={f} position={[0, h * f, 0]} material={m.shell}>
              <boxGeometry args={[w + 0.3, 0.4, d + 0.3]} />
            </mesh>
          ))}
          <mesh position={[0, h + 0.3, 0]} material={accent}>
            <boxGeometry args={[w * 0.8, 0.6, d * 0.8]} />
          </mesh>
        </group>
      );
    case "pavilion":
      return (
        <group position={[x, 0, z]} name={building.id}>
          <mesh position={[0, h - 0.5, 0]} material={m.shell} castShadow receiveShadow>
            <boxGeometry args={[w, 1, d]} />
          </mesh>
          {[-1, 1].flatMap((sx) =>
            [-1, 1].map((sz) => (
              <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.5), (h - 1) / 2, sz * (d / 2 - 0.5)]} material={m.shell} castShadow>
                <boxGeometry args={[0.6, h - 1, 0.6]} />
              </mesh>
            )),
          )}
          <mesh position={[0, 1.2, 0]} material={m.glass} receiveShadow>
            <boxGeometry args={[w - 3, 2.4, d - 3]} />
          </mesh>
          <mesh position={[0, h - 1.05, 0]} material={accent}>
            <boxGeometry args={[w + 0.1, 0.12, d + 0.1]} />
          </mesh>
        </group>
      );
  }
}

export function LandmarkBuildings() {
  const materials = useDisposables(createMaterials);
  return (
    <group name="placeholder-landmarks">
      {BUILDINGS.filter((b) => b.source.kind === "procedural").map((b) => (
        <Landmark key={b.id} building={b} m={materials} />
      ))}
    </group>
  );
}
