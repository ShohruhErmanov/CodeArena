import { Environment, Lightformer } from "@react-three/drei";
import type { Ref } from "react";
import type { DirectionalLight } from "three";
import { palette } from "../materials/palette";
import { KEY_LIGHT_OFFSET } from "./lightingConfig";

interface SceneLightingProps {
  /** Lets ShadowFollow move the shadow frustum with the player. */
  keyLightRef?: Ref<DirectionalLight>;
  shadows: boolean;
  shadowMapSize: number;
  environmentResolution: number;
}

/**
 * Night-time key light plus image-based reflections.
 *
 * - Hemisphere + low ambient fill keep unlit faces readable (navy sky, charcoal ground).
 * - One shadow-casting directional "moon" light. Its shadow camera is fitted to the
 *   central district only (±70 m), which keeps texel density high at small map sizes.
 * - The environment is baked once from Lightformer cards (no HDR download): electric
 *   blue and violet strips give glass and metal something to reflect.
 */
export function SceneLighting({ keyLightRef, shadows, shadowMapSize, environmentResolution }: SceneLightingProps) {
  return (
    <>
      <hemisphereLight args={["#2a3a66", palette.ground, 2.4]} />
      <ambientLight intensity={0.28} color={palette.moonlight} />
      <directionalLight
        ref={keyLightRef}
        position={[...KEY_LIGHT_OFFSET]}
        intensity={2.1}
        color={palette.moonlight}
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize || 512, shadowMapSize || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-near={10}
        shadow-camera-far={200}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />
      {/* Two accent fills at the plaza; no shadows, short range. */}
      <pointLight position={[14, 6, 14]} color={palette.electricBlue} intensity={60} distance={40} decay={2} />
      <pointLight position={[-14, 6, -10]} color={palette.violet} intensity={45} distance={36} decay={2} />

      <Environment resolution={environmentResolution} frames={1} environmentIntensity={1.0}>
        <color attach="background" args={[palette.navy]} />
        <Lightformer form="rect" intensity={3} color={palette.electricBlue} position={[0, 6, -14]} scale={[22, 2.5, 1]} />
        <Lightformer form="rect" intensity={2.2} color={palette.violet} position={[-14, 4, 8]} rotation-y={Math.PI / 2} scale={[18, 2, 1]} />
        <Lightformer form="rect" intensity={1.4} color={palette.moonlight} position={[10, 12, 10]} rotation-y={-Math.PI / 4} scale={[10, 10, 1]} />
        <Lightformer form="circle" intensity={0.8} color={palette.electricBlueSoft} position={[0, 18, 0]} rotation-x={Math.PI / 2} scale={8} />
      </Environment>
    </>
  );
}
