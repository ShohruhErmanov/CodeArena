import { Environment } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { DirectionalLight, WebGLRenderer } from "three";
import { useContextRestores } from "../utils/useContextRestores";
import { useDisposables } from "../utils/useDisposables";
import { lighting, createSkyMaterial, skyAsLight, type LightMode, type LightRig } from "./atmosphere";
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

/** Seconds between two bakes of the environment map while the sky changes. */
const BAKE_EVERY = 2;
const daylight = () => lighting.day;

function paint(light: DirectionalLight | null, rig: LightRig): void {
  if (!light) return;
  light.color.set(rig.key.color);
  light.intensity = rig.key.intensity;
  const [x, y, z] = rig.key.offset;
  const { position } = light.target;
  light.position.set(position.x + x, position.y + y, position.z + z);
}

function setExposure(renderer: WebGLRenderer, exposure: number): void {
  renderer.toneMappingExposure = exposure;
}

/** The sky the environment map is baked from. Mounted again for every bake. */
function BakedSky({ current }: { current: () => LightRig }) {
  const { sky } = useDisposables(() => ({ sky: createSkyMaterial(skyAsLight(current())) }));
  return (
    <mesh material={sky} frustumCulled={false}>
      <sphereGeometry args={[100, 32, 16]} />
    </mesh>
  );
}

interface SceneLightingProps {
  /** Lets ShadowFollow move the shadow frustum with the player. */
  keyLightRef?: RefObject<DirectionalLight | null>;
  /** The settled look; at dawn and dusk the one that is ending. */
  mode?: LightMode;
  /** The light right now. Returns the same object for as long as nothing changes. */
  current?: () => LightRig;
  /** Dawn or dusk is under way: keep drawing, also in tour mode. */
  fading?: boolean;
  /** An office has its own exposure and ambient light: leave both alone. */
  indoors?: boolean;
  shadows: boolean;
  shadowMapSize: number;
  /** Half-size of the area with shadows, metres. Explore mode tightens it around the player. */
  shadowExtent: number;
  environmentResolution: number;
}

/**
 * One shadow-casting key plus the sky itself.
 *
 * - The gradient sky is baked (once per look, and in steps while the hour or the weather changes it) into an environment map (no HDR download). It supplies
 *   all ambient light and every reflection, so no separate fill lights are needed.
 * - Shadows fade out towards the edge of their area. Explore mode tightens it around the player,
 *   which keeps texel density high at small map sizes.
 */
export function SceneLighting({ mode = "day", current = daylight, fading = false, indoors = false, keyLightRef, shadows, shadowMapSize, shadowExtent, environmentResolution }: SceneLightingProps) {
  const atmosphere = lighting[mode];
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => expose(gl, current().exposure), [current, gl]);
  const restores = useContextRestores();
  const ownLight = useRef<DirectionalLight>(null);
  const light = keyLightRef ?? ownLight;
  const painted = useRef<LightRig>(null);
  const sinceBake = useRef(0);
  const outdated = useRef(false);
  const [bake, setBake] = useState(0);
  useEffect(() => invalidate(), [fading, mode, indoors, invalidate]);
  useFrame((_, delta) => {
    const rig = current();
    if (!indoors) setExposure(gl, rig.exposure);
    if (fading) invalidate();
    sinceBake.current += delta;
    if (painted.current !== rig) {
      // The first look is baked when it is mounted.
      outdated.current = painted.current !== null;
      painted.current = rig;
      paint(light.current, rig);
    }
    if (!outdated.current || indoors) return;
    if (sinceBake.current < BAKE_EVERY) return invalidate();
    sinceBake.current = 0;
    outdated.current = false;
    setBake((n) => n + 1);
  });
  // drei bakes again whenever it gets new children, so they only change when the sky did.
  const bakedSky = useMemo(() => <BakedSky key={`${mode}:${bake}`} current={current} />, [mode, bake, current]);
  return (
    <>
      <directionalLight
        ref={light}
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
      {/* Baked, not drawn, so a lost graphics context takes it along: the key bakes it again. */}
      <Environment key={restores} resolution={environmentResolution} frames={1}>
        {bakedSky}
      </Environment>
    </>
  );
}
