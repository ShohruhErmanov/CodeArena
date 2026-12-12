import { Stars } from "@react-three/drei";
import { useEffect, type RefObject } from "react";
import { SceneLighting } from "@/three/lighting/SceneLighting";
import { palette } from "@/three/materials/palette";
import { RendererStatsProbe } from "@/three/components/RendererStatsProbe";
import type { QualityProfile } from "../config/quality";
import { useWorldStore } from "../store/worldStore";
import { CameraRig } from "../systems/CameraRig";
import { CentralPlaza } from "../components/CentralPlaza";
import { CityBlocks } from "../components/CityBlocks";
import { DeveloperTower } from "../components/DeveloperTower";
import { Ground } from "../components/Ground";
import { SkyDome } from "../components/SkyDome";

interface DeveloperCitySceneProps {
  profile: QualityProfile;
  reducedMotion: boolean;
  keyboardScopeRef: RefObject<HTMLElement | null>;
}

/** Marks the scene as mounted once its first commit has landed inside the Canvas. */
function SceneReadySignal() {
  const setSceneReady = useWorldStore((s) => s.setSceneReady);
  useEffect(() => {
    setSceneReady(true);
    return () => setSceneReady(false);
  }, [setSceneReady]);
  return null;
}

/** Phase 1 world: the central district of the Developer City. */
export function DeveloperCityScene({ profile, reducedMotion, keyboardScopeRef }: DeveloperCitySceneProps) {
  const setStats = useWorldStore((s) => s.setStats);

  return (
    <>
      <color attach="background" args={[palette.void]} />
      <fog attach="fog" args={[palette.navy, 110, 360]} />
      <SkyDome />
      <Stars radius={320} depth={60} count={profile.starCount} factor={3} saturation={0} fade speed={0} />

      <SceneLighting
        shadows={profile.shadows}
        shadowMapSize={profile.shadowMapSize}
        environmentResolution={profile.environmentResolution}
      />

      <Ground />
      <CentralPlaza />
      <CityBlocks count={profile.cityBlockCount} castShadow={profile.shadows} />
      <DeveloperTower />

      <CameraRig reducedMotion={reducedMotion} keyboardScopeRef={keyboardScopeRef} />
      <RendererStatsProbe onSample={setStats} />
      <SceneReadySignal />
    </>
  );
}
