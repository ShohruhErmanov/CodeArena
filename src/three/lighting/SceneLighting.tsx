import { Environment } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, type Ref } from "react";
import type { DirectionalLight, WebGLRenderer } from "three";
import { useContextRestores } from "../utils/useContextRestores";
import { useDisposables } from "../utils/useDisposables";
import { lighting, createSkyMaterial, type LightMode } from "./atmosphere";
import { installShadowFade } from "./shadowFade";

installShadowFade();

// A renderer belongs to the canvas. Restore its exposure when this lighting rig leaves.
function expose(renderer: WebGLRenderer, exposure: number) {
  const previous = renderer.toneMappingExposure;
  renderer.toneMappingExposure = exposure;
  return () => {
    renderer.toneMappingExposure = previous;
  };
}

interface SceneLightingProps {
  /** Lets ShadowFollow move the shadow frustum with the player. */
  keyLightRef?: Ref<DirectionalLight>;
  mode?: LightMode;
  shadows: boolean;
  shadowMapSize: number;
  /** Half-size of the area with shadows, metres. Explore mode tightens it around the player. */
  shadowExtent: number;
  environmentResolution: number;
}

/**
 * One shadow-casting key plus the sky itself.
 *
 * - The gradient sky is baked once into an environment map (no HDR download). It supplies
 *   all ambient light and every reflection, so no separate fill lights are needed.
 * - Shadows fade out towards the edge of their area. Explore mode tightens it around the player,
 *   which keeps texel density high at small map sizes.
 */
export function SceneLighting({ mode = "day", keyLightRef, shadows, shadowMapSize, shadowExtent, environmentResolution }: SceneLightingProps) {
  const atmosphere = lighting[mode];
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => expose(gl, atmosphere.exposure), [atmosphere, gl]);
  const { sky } = useDisposables(() => ({ sky: createSkyMaterial(mode) }));
  const restores = useContextRestores();
  return (
    <>
      <directionalLight
        ref={keyLightRef}
        position={[...atmosphere.key.offset]}
        intensity={atmosphere.key.intensity}
        color={atmosphere.key.color}
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize || 512, shadowMapSize || 512]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.04}
        shadow-camera-near={-120}
        shadow-camera-far={260}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
      />
      {/* Baked once, so a lost graphics context takes it along: the key bakes it again. */}
      <Environment key={restores} resolution={environmentResolution} frames={1}>
        <mesh material={sky} frustumCulled={false}>
          <sphereGeometry args={[100, 32, 16]} />
        </mesh>
      </Environment>
    </>
  );
}
