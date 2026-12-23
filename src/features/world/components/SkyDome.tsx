import { Stars } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Color, Fog, type Points, type Scene, type ShaderMaterial } from "three";
import { createSkyMaterial, driftClouds, paintSky, type LightRig } from "@/three/lighting/atmosphere";
import { currentLighting } from "@/three/lighting/lightingConfig";
import { useDisposables } from "@/three/utils/useDisposables";
import { climate } from "../climate/climateState";

function paint(scene: Scene, material: ShaderMaterial, stars: Points | null, rig: LightRig, starCount: number): void {
  paintSky(material, rig);
  if (scene.background instanceof Color) scene.background.set(rig.fog.color);
  if (scene.fog instanceof Fog) {
    scene.fog.color.set(rig.fog.color);
    scene.fog.near = rig.fog.near;
    scene.fog.far = rig.fog.far;
  }
  // Stars come out, and go, one by one.
  stars?.geometry.setDrawRange(0, rig.stars === 1 ? Infinity : Math.floor(starCount * rig.stars));
}

interface SkyDomeProps {
  /** Night, or a dawn or dusk that has some of it. */
  starry: boolean;
  starCount: number;
}

/** Drift of the clouds per second for every m/s of wind: slow enough to be seen only when one looks up. */
const DRIFT = 0.0022;

/** Gradient sky with haze and clouds: one draw call, no textures; repainted only while the hour or the weather changes. */
export function SkyDome({ starry, starCount }: SkyDomeProps) {
  const { material } = useDisposables(() => ({ material: createSkyMaterial(currentLighting()) }));
  const stars = useRef<Points>(null);
  const painted = useRef<LightRig>(null);
  useFrame(({ scene }, delta) => {
    const rig = currentLighting();
    if (rig.clouds > 0) driftClouds(material, climate.windX * delta * DRIFT, climate.windZ * delta * DRIFT);
    if (painted.current === rig) return;
    painted.current = rig;
    paint(scene, material, stars.current, rig, starCount);
  });
  return (
    <>
      <mesh material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[450, 32, 16]} />
      </mesh>
      {starry && <Stars ref={stars} radius={320} depth={60} count={starCount} factor={3} saturation={0} fade speed={0} />}
    </>
  );
}
