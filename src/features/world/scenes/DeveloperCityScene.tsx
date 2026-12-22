import { Stars } from "@react-three/drei";
import { useMemo, useRef, type RefObject } from "react";
import type { DirectionalLight, Group } from "three";
import { SceneLighting } from "@/three/lighting/SceneLighting";
import { useCityLight } from "@/three/lighting/lightingConfig";
import { ShadowFollow } from "@/three/lighting/ShadowFollow";
import { FollowLight } from "@/three/lighting/FollowLight";
import { lighting } from "@/three/lighting/atmosphere";
import { RendererStatsProbe } from "@/three/components/RendererStatsProbe";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { ContactShadow } from "@/features/character/components/ContactShadow";
import { CharacterSystem } from "@/features/character/components/CharacterSystem";
import { PlayerCharacter } from "@/features/character/components/PlayerCharacter";
import { ThirdPersonCamera } from "@/features/character/components/ThirdPersonCamera";
import { getCharacterRuntime } from "@/features/character/runtimeStore";
import type { QualityProfile } from "../config/quality";
import { buildCollisionWorld } from "../config/worldLayout";
import { useWorldStore } from "../store/worldStore";
import { AdaptiveQuality } from "../systems/AdaptiveQuality";
import { CameraRig } from "../systems/CameraRig";
import { DistrictStreaming } from "../systems/DistrictStreaming";
import { SceneReadySignal } from "../systems/SceneReadySignal";
import { BackendDistrict } from "../backend/BackendDistrict";
import { Birds } from "../birds/Birds";
import { People } from "../people/People";
import { CityBuildings, CityStreets, StreetFurniture } from "../components/CityKit";
import { DeveloperTower } from "../components/DeveloperTower";
import { Ground } from "../components/Ground";
import { SkyDome } from "../components/SkyDome";
import { DistrictLabels } from "../districts/DistrictLabels";
import { DistrictSettings } from "../districts/DistrictSettings";
import { Landmarks } from "../districts/Landmarks";
import { FrontendCity } from "@/features/frontend-city/components/FrontendCity";
import { ExternalPlacements } from "../components/ExternalPlacements";
import { Vehicles } from "@/features/vehicles/components/Vehicles";
import { VehicleSystem } from "@/features/vehicles/components/VehicleSystem";
import { VehicleCamera } from "@/features/vehicles/components/VehicleCamera";
import { useVehicleStore } from "@/features/vehicles/store";
import { CompanyInteriors, InteriorSystem } from "@/features/company-interiors/components/InteriorScene";

interface DeveloperCitySceneProps {
  profile: QualityProfile;
  reducedMotion: boolean;
  keyboardScopeRef: RefObject<HTMLElement | null>;
}

/** Tour-mode shadow frustum: the whole built city, so no shadow ends in the middle of a lawn. */
const TOUR_SHADOW_EXTENT = 140;
/** Explore-mode shadow frustum: tight around the player for sharp shadows anywhere. */
const EXPLORE_SHADOW_EXTENT = 38;
/** Tour mode streams around the orbit target, not the avatar. */
const NO_FOCUS = { current: null };

/**
 * The Developer City. Two camera modes share one world:
 * - explore: avatar + fixed-step controller + third-person camera (continuous frames),
 * - tour: the Phase 1 orbit camera with location stops (frames on demand).
 */
export function DeveloperCityScene({ profile, reducedMotion, keyboardScopeRef }: DeveloperCitySceneProps) {
  const light = useCityLight((s) => s.mode);
  const atmosphere = lighting[light];
  const setStats = useWorldStore((s) => s.setStats);
  const automatic = useWorldStore((s) => s.qualitySetting === "auto");
  const mode = useCameraStore((s) => s.mode);
  const world = useMemo(() => buildCollisionWorld(profile.cityBlockCount), [profile.cityBlockCount]);
  const runtime = getCharacterRuntime(world);
  const playerRef = useRef<Group>(null);
  const keyLightRef = useRef<DirectionalLight>(null);
  const exploring = mode === "explore";
  const seated = useVehicleStore((s) => s.phase === "seated");
  // On Low it is the only shadow under the avatar; elsewhere it just darkens the contact point.
  const contactOpacity = profile.shadows ? 0.35 : 0.6;

  return (
    <>
      <color attach="background" args={[atmosphere.fog.color]} />
      <fog attach="fog" args={[atmosphere.fog.color, atmosphere.fog.near, atmosphere.fog.far]} />
      <SkyDome key={`dome-${light}`} mode={light} />
      {light === "night" && <Stars radius={320} depth={60} count={profile.starCount} factor={3} saturation={0} fade speed={0} />}

      <SceneLighting
        key={light}
        mode={light}
        keyLightRef={keyLightRef}
        shadows={profile.shadows}
        shadowMapSize={profile.shadowMapSize}
        shadowExtent={TOUR_SHADOW_EXTENT}
        environmentResolution={profile.environmentResolution}
      />

      <Ground detail={profile.surfaceDetail} />
      <CityStreets profile={profile} />
      <CityBuildings profile={profile} />
      <StreetFurniture profile={profile} followRef={exploring ? playerRef : null} />
      <DistrictSettings profile={profile} />
      <Landmarks profile={profile} />
      <BackendDistrict profile={profile} />
      <DeveloperTower />
      <FrontendCity
        profile={profile}
        focusRef={exploring ? playerRef : NO_FOCUS}
        reach={exploring ? profile.streamReach : Infinity}
        exploring={exploring}
        reducedMotion={reducedMotion}
      />
      <ExternalPlacements profile={profile} />
      <Vehicles profile={profile} />
      <CompanyInteriors profile={profile} runtime={runtime} reducedMotion={reducedMotion} />
      <DistrictLabels />

      <PlayerCharacter
        runtime={runtime}
        nodeRef={playerRef}
        detail={profile.avatarDetail}
        castShadow={profile.shadows && exploring}
        animate={exploring}
        reducedMotion={reducedMotion}
      />

      {exploring ? (
        <>
          <VehicleSystem runtime={runtime} world={world} nodeRef={playerRef} />
          <InteriorSystem runtime={runtime} nodeRef={playerRef} />
          <CharacterSystem runtime={runtime} world={world} nodeRef={playerRef} />
          <ContactShadow world={world} targetRef={playerRef} opacity={contactOpacity} />
          {seated ? (
            <VehicleCamera world={world} reducedMotion={reducedMotion} />
          ) : (
            <ThirdPersonCamera runtime={runtime} world={world} targetRef={playerRef} reducedMotion={reducedMotion} />
          )}
          <FollowLight targetRef={playerRef} />
          {!reducedMotion && <Birds count={profile.birdCount} />}
          {!reducedMotion && <People profile={profile} runtime={runtime} world={world} playerRef={playerRef} />}
          {automatic && <AdaptiveQuality />}
          {profile.shadows && (
            <ShadowFollow
              lightRef={keyLightRef}
              targetRef={playerRef}
              offset={atmosphere.key.offset}
              extent={EXPLORE_SHADOW_EXTENT}
              restoreExtent={TOUR_SHADOW_EXTENT}
            />
          )}
        </>
      ) : (
        <>
          <ContactShadow world={world} targetRef={playerRef} opacity={contactOpacity} />
          <CameraRig reducedMotion={reducedMotion} keyboardScopeRef={keyboardScopeRef} />
        </>
      )}

      <DistrictStreaming focusRef={exploring ? playerRef : { current: null }} reach={exploring ? profile.streamReach : Infinity} />
      <RendererStatsProbe onSample={setStats} />
      <SceneReadySignal />
    </>
  );
}
