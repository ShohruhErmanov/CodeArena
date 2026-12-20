import { createSkyMaterial, type LightMode } from "@/three/lighting/atmosphere";
import { useDisposables } from "@/three/utils/useDisposables";

/** Gradient sky: one draw call, no textures, no per-frame work. */
export function SkyDome({ mode }: { mode: LightMode }) {
  const { material } = useDisposables(() => ({ material: createSkyMaterial(mode) }));
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[450, 32, 16]} />
    </mesh>
  );
}
