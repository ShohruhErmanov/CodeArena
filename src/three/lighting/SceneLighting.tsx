import { Environment } from "@react-three/drei";
import type { Ref } from "react";
import type { DirectionalLight } from "three";
import { useContextRestores } from "../utils/useContextRestores";
import { useDisposables } from "../utils/useDisposables";
import { atmosphere, createSkyMaterial } from "./atmosphere";
import { KEY_LIGHT_OFFSET } from "./lightingConfig";
import { installShadowFade } from "./shadowFade";

installShadowFade();

interface SceneLightingProps {
  /** Lets ShadowFollow move the shadow frustum with the player. */
  keyLightRef?: Ref<DirectionalLight>;
  shadows: boolean;
  shadowMapSize: number;
  /** Half-size of the area with shadows, metres. Explore mode tightens it around the player. */
  shadowExtent: number;
  environmentResolution: number;
}

/**
 * Blue-hour light: one warm shadow-casting key plus the sky itself.
 *
 * - The gradient sky is baked once into an environment map (no HDR download). It supplies
 *   all ambient light and every reflection, so no separate fill lights are needed.
 * - Shadows fade out towards the edge of their area. Explore mode tightens it around the player,
 *   which keeps texel density high at small map sizes.
 */
export function SceneLighting({ keyLightRef, shadows, shadowMapSize, shadowExtent, environmentResolution }: SceneLightingProps) {
  const { sky } = useDisposables(() => ({ sky: createSkyMaterial() }));
  const restores = useContextRestores();
  return (
    <>
      <directionalLight
        ref={keyLightRef}
        position={[...KEY_LIGHT_OFFSET]}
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
