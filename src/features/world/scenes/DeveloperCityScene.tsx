import { Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import type { DirectionalLight, Group } from "three";
import { SceneLighting } from "@/three/lighting/SceneLighting";
import { KEY_LIGHT_OFFSET } from "@/three/lighting/lightingConfig";
import { ShadowFollow } from "@/three/lighting/ShadowFollow";
import { FollowLight } from "@/three/lighting/FollowLight";
import { palette } from "@/three/materials/palette";
import { RendererStatsProbe } from "@/three/components/RendererStatsProbe";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { CharacterSystem } from "@/features/character/components/CharacterSystem";
import { PlayerCharacter } from "@/features/character/components/PlayerCharacter";
import { ThirdPersonCamera } from "@/features/character/components/ThirdPersonCamera";
import { getCharacterRuntime } from "@/features/character/runtimeStore";
import type { QualityProfile } from "../config/quality";
import { buildCollisionWorld } from "../config/worldLayout";
import { useDistrictStore } from "../store/districtStore";
import { useWorldStore } from "../store/worldStore";
import { CameraRig } from "../systems/CameraRig";
import { DistrictStreaming } from "../systems/DistrictStreaming";
import { CentralPlaza } from "../components/CentralPlaza";
import { CityBlocks } from "../components/CityBlocks";
import { DeveloperTower } from "../components/DeveloperTower";
import { Ground } from "../components/Ground";
import { SkyDome } from "../components/SkyDome";
import { DistrictLabels } from "../districts/DistrictLabels";
import { LandmarkBuildings } from "../districts/LandmarkBuildings";
import { TechDistrict } from "../districts/TechDistrict";

interface DeveloperCitySceneProps {
  profile: QualityProfile;
  reducedMotion: boolean;
  keyboardScopeRef: RefObject<HTMLElement | null>;
}

/** Tour-mode shadow frustum (Phase 1): the central district around the origin. */
const TOUR_SHADOW_EXTENT = 70;
/** Explore-mode shadow frustum: tight around the player for sharp shadows anywhere. */
const EXPLORE_SHADOW_EXTENT = 38;

/** Marks the scene as mounted once its first commit has landed inside the Canvas. */
function SceneReadySignal() {
  const setSceneReady = useWorldStore((s) => s.setSceneReady);
  useEffect(() => {
    setSceneReady(true);
    return () => setSceneReady(false);
  }, [setSceneReady]);
  return null;
}

/**
 * The Developer City. Two camera modes share one world:
 * - explore: avatar + fixed-step controller + third-person camera (continuous frames),
 * - tour: the Phase 1 orbit camera with location stops (frames on demand).
 */
export function DeveloperCityScene({ profile, reducedMotion, keyboardScopeRef }: DeveloperCitySceneProps) {
  const setStats = useWorldStore((s) => s.setStats);
  const mode = useCameraStore((s) => s.mode);
  const techLoaded = useDistrictStore((s) => s.loaded.has("tech"));
  const world = useMemo(() => buildCollisionWorld(profile.cityBlockCount), [profile.cityBlockCount]);
  const runtime = getCharacterRuntime(world);
  const playerRef = useRef<Group>(null);
  const keyLightRef = useRef<DirectionalLight>(null);
  const exploring = mode === "explore";

  return (
    <>
      <color attach="background" args={[palette.void]} />
      <fog attach="fog" args={[palette.navy, 110, 360]} />
      <SkyDome />
      <Stars radius={320} depth={60} count={profile.starCount} factor={3} saturation={0} fade speed={0} />

      <SceneLighting
        keyLightRef={keyLightRef}
        shadows={profile.shadows}
        shadowMapSize={profile.shadowMapSize}
        environmentResolution={profile.environmentResolution}
      />

      <Ground />
      <CentralPlaza />
      <CityBlocks count={profile.cityBlockCount} castShadow={profile.shadows} />
      <DeveloperTower />
      {techLoaded && <TechDistrict />}
      <LandmarkBuildings />
      <DistrictLabels />

      <PlayerCharacter runtime={runtime} nodeRef={playerRef} castShadow={profile.shadows} animate={exploring} />

      {exploring ? (
        <>
          <CharacterSystem runtime={runtime} world={world} nodeRef={playerRef} />
          <ThirdPersonCamera runtime={runtime} world={world} targetRef={playerRef} reducedMotion={reducedMotion} />
          <FollowLight targetRef={playerRef} />
          {profile.shadows && (
            <ShadowFollow
              lightRef={keyLightRef}
              targetRef={playerRef}
              offset={KEY_LIGHT_OFFSET}
              extent={EXPLORE_SHADOW_EXTENT}
              restoreExtent={TOUR_SHADOW_EXTENT}
            />
          )}
        </>
      ) : (
        <CameraRig reducedMotion={reducedMotion} keyboardScopeRef={keyboardScopeRef} />
      )}

      <DistrictStreaming focusRef={exploring ? playerRef : { current: null }} />
      <RendererStatsProbe onSample={setStats} />
      <SceneReadySignal />
    </>
  );
}
