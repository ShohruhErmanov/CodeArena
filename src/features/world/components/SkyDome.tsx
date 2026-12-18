import { createSkyMaterial } from "@/three/lighting/atmosphere";
import { useDisposables } from "@/three/utils/useDisposables";

/** Blue-hour gradient sky: one draw call, no textures, no per-frame work. */
export function SkyDome() {
  const { material } = useDisposables(() => ({ material: createSkyMaterial() }));
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[450, 32, 16]} />
    </mesh>
  );
}
