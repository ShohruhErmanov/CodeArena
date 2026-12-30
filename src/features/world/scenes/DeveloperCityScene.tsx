import { lazy, Suspense, useMemo, useRef, type RefObject } from "react";
import type { DirectionalLight, Group } from "three";
import { SceneLighting } from "@/three/lighting/SceneLighting";
import { currentLighting, nightShare, useCityLight } from "@/three/lighting/lightingConfig";
import { ShadowFollow } from "@/three/lighting/ShadowFollow";
import { FollowLight } from "@/three/lighting/FollowLight";
import { lighting } from "@/three/lighting/atmosphere";
import { PostEffects } from "@/three/postprocessing/PostEffects";
import { RendererStatsProbe } from "@/three/components/RendererStatsProbe";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { ContactShadow } from "@/features/character/components/ContactShadow";
import { CharacterSystem } from "@/features/character/components/CharacterSystem";
import { PlayerCharacter } from "@/features/character/components/PlayerCharacter";
import { ThirdPersonCamera } from "@/features/character/components/ThirdPersonCamera";
import { getCharacterRuntime } from "@/features/character/runtimeStore";
import type { QualityProfile } from "../config/quality";
import { buildOpenWorld } from "../config/worldLayout";
import { usePerformance } from "../debug/performanceStore";
import { useWorldStore } from "../store/worldStore";
import { AdaptiveQuality } from "../systems/AdaptiveQuality";
import { CameraRig } from "../systems/CameraRig";
import { BackgroundShaders } from "../systems/BackgroundShaders";
import { DistrictStreaming } from "../systems/DistrictStreaming";
import { SceneReadySignal } from "../systems/SceneReadySignal";
import { BackendDistrict } from "../backend/BackendDistrict";
import { hallAt } from "../openworld/dealerships/hall";
import { OpenWorld } from "../openworld/components/OpenWorld";
import { Birds } from "../birds/Birds";
import { People } from "../people/People";
import { CityBuildings, CityStreets, StreetFurniture } from "../components/CityKit";
import { DeveloperTower } from "../components/DeveloperTower";
import { Ground } from "../components/Ground";
import { SkyDome } from "../components/SkyDome";
import { useCalendar } from "../climate/calendarStore";
import { ClimateSystem } from "../climate/ClimateSystem";
import { SeasonalCity } from "../climate/seasonal/SeasonalCity";
import { Precipitation } from "../climate/sky/Precipitation";
import { DistrictLabels } from "../districts/DistrictLabels";
import { DistrictSettings } from "../districts/DistrictSettings";
import { Landmarks } from "../districts/Landmarks";
import { FrontendCity } from "@/features/frontend-city/components/FrontendCity";
import { ExternalPlacements } from "../components/ExternalPlacements";
import { Vehicles } from "@/features/vehicles/components/Vehicles";
import { Traffic } from "@/features/traffic/components/Traffic";
import { TyreEffects } from "@/features/vehicles/components/TyreEffects";
import { VehicleAudio } from "@/features/vehicles/components/VehicleAudio";
import { VehicleSystem } from "@/features/vehicles/components/VehicleSystem";
import { VehicleCamera } from "@/features/vehicles/components/VehicleCamera";
import { useVehicleStore } from "@/features/vehicles/store";
import { Scooter } from "@/features/scooter/components/Scooter";
import { ScooterSystem } from "@/features/scooter/components/ScooterSystem";
import { OwnedCars } from "@/features/garage/components/OwnedCars";
import { GuideNPC } from "@/features/career/scene/GuideNPC";
import { NameLabel } from "@/features/career/scene/NameLabel";
import { ObjectiveMarker, RoomMarker } from "@/features/career/scene/ObjectiveMarker";
import { VenueMarkers } from "@/features/economy/components/VenueMarkers";
import { RouteGuide } from "@/features/navigation/scene/RouteGuide";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ComputerCamera } from "@/features/interiors/computers/ComputerCamera";
import { computerById } from "@/features/interiors/computers/computers";
import { useComputerStore } from "@/features/interiors/computers/computerStore";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useOwnedHomes } from "@/features/interiors/ownedHomes";
import { interiorWorld } from "@/features/interiors/room";
import { Interior } from "@/features/interiors/scene/Interior";
import { InteriorDoor } from "@/features/interiors/scene/InteriorDoor";
import { CompanyInteriors, InteriorSystem } from "@/features/company-interiors/components/InteriorScene";
import { isInside } from "@/features/company-interiors/systems/interiorState";

const PerformanceProbe = lazy(() => import("../debug/PerformanceProbe"));

interface DeveloperCitySceneProps {
  profile: QualityProfile;
  reducedMotion: boolean;
  keyboardScopeRef: RefObject<HTMLElement | null>;
}

/** Tour-mode shadow frustum: the whole built city, so no shadow ends in the middle of a lawn. */
const TOUR_SHADOW_EXTENT = 140;
/** Tour mode streams around the orbit target, not the avatar. */
const NO_FOCUS = { current: null };
const sunOffset = () => currentLighting().key.offset;
/** Rooms are lit as by day at any hour: their white walls must not glow. */
const glowOutside = () => (useInteriorStore.getState().insideId ? 0 : nightShare());
const leaveBrokenRoom = () => useInteriorStore.getState().fail();

/**
 * The Developer City. Two camera modes share one world:
 * - explore: avatar + fixed-step controller + third-person camera (continuous frames),
 * - tour: the Phase 1 orbit camera with location stops (frames on demand).
 */
export function DeveloperCityScene({ profile, reducedMotion, keyboardScopeRef }: DeveloperCitySceneProps) {
  // The settled look: dawn and dusk are painted frame by frame without rendering this again.
  const light = useCityLight((s) => s.fade?.from ?? s.mode);
  const fading = useCityLight((s) => s.fade !== null);
  const atmosphere = lighting[light];
  const setStats = useWorldStore((s) => s.setStats);
  const automatic = useWorldStore((s) => s.qualitySetting === "auto");
  const mode = useCameraStore((s) => s.mode);
  const newYear = useCalendar((s) => s.newYear);
  const world = useMemo(() => buildOpenWorld(profile.cityBlockCount, newYear), [profile.cityBlockCount, newYear]);
  const runtime = getCharacterRuntime(world);
  const playerRef = useRef<Group>(null);
  const keyLightRef = useRef<DirectionalLight>(null);
  const cityRef = useRef<Group>(null);
  const exploring = mode === "explore";
  const insideId = useInteriorStore((s) => s.insideId);
  const inside = exploring ? insideId : null;
  const computerId = useComputerStore((s) => s.computerId);
  const computer = inside && computerId ? computerById(computerId) : undefined;
  // Bought furniture changes what one bumps into.
  useOwnedHomes();
  const activeWorld = inside ? interiorWorld(inside) : world;
  const measuring = usePerformance((s) => s.on);
  const seated = useVehicleStore((s) => s.phase === "seated");
  // On Low it is the only shadow under the avatar; elsewhere it just darkens the contact point.
  const contactOpacity = profile.shadows ? 0.35 : 0.6;

  return (
    <>
      <BackgroundShaders />
      {profile.post && <PostEffects quality={profile.post} night={glowOutside} />}
      <color attach="background" args={[atmosphere.fog.color]} />
      <fog attach="fog" args={[atmosphere.fog.color, atmosphere.fog.near, atmosphere.fog.far]} />
      {/* Hidden, not removed, while the player is in an office: it costs no drawing and is back at once. */}
      <group ref={cityRef} name="city" visible={inside === null}>
        <ClimateSystem still={reducedMotion} fine={profile.fineSurfaces} />
        <SkyDome starry={fading || light === "night"} starCount={profile.starCount} />

        <SceneLighting
          mode={light}
          current={currentLighting}
          fading={fading}
          indoors={inside !== null}
          keyLightRef={keyLightRef}
          shadows={profile.shadows}
          shadowMapSize={profile.shadowMapSize}
          shadowExtent={TOUR_SHADOW_EXTENT}
          environmentResolution={profile.environmentResolution}
        />

        <Ground detail={profile.surfaceDetail} />
        <OpenWorld profile={profile} followRef={exploring ? playerRef : null} />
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
        <SeasonalCity profile={profile} />
        <ExternalPlacements profile={profile} />
        <Vehicles profile={profile} />
        <Scooter profile={profile} />
        {exploring && <TyreEffects profile={profile} still={reducedMotion} />}
        <Traffic profile={profile} runtime={runtime} world={world} live={exploring && !reducedMotion} />
        <CompanyInteriors profile={profile} runtime={runtime} reducedMotion={reducedMotion} />
        <DistrictLabels />
        {exploring && <RouteGuide world={world} />}
        {exploring && <VenueMarkers world={world} />}
        {exploring && <ObjectiveMarker world={world} still={reducedMotion} />}
        {exploring && (
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <GuideNPC world={world} profile={profile} reducedMotion={reducedMotion} />
            </Suspense>
          </ErrorBoundary>
        )}
        {exploring && <FollowLight targetRef={playerRef} hallAt={hallAt} />}
        {exploring && !reducedMotion && <Precipitation tier={profile.tier} />}
        {exploring && !reducedMotion && <Birds profile={profile} runtime={runtime} world={world} />}
        {exploring && !reducedMotion && <People profile={profile} runtime={runtime} world={world} playerRef={playerRef} />}
      </group>

      <InteriorDoor runtime={runtime} city={world} inside={inside} exploring={exploring} />
      {inside && (
        <ErrorBoundary key={inside} fallback={null} onError={leaveBrokenRoom}>
          <Suspense fallback={null}>
            <Interior id={inside} light={light} profile={profile} cityRef={cityRef} playerRef={playerRef} reducedMotion={reducedMotion} />
            <RoomMarker id={inside} still={reducedMotion} />
          </Suspense>
        </ErrorBoundary>
      )}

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
          <OwnedCars world={world} />
          <NameLabel targetRef={playerRef} />
          <VehicleSystem runtime={runtime} world={world} nodeRef={playerRef} />
          <VehicleAudio />
          <InteriorSystem runtime={runtime} nodeRef={playerRef} />
          <ScooterSystem runtime={runtime} world={world} nodeRef={playerRef} />
          <CharacterSystem runtime={runtime} world={activeWorld} nodeRef={playerRef} />
          <ContactShadow world={activeWorld} targetRef={playerRef} opacity={contactOpacity} />
          {seated ? (
            <VehicleCamera world={world} reducedMotion={reducedMotion} />
          ) : computer ? (
            <ComputerCamera key={computer.id} computer={computer} runtime={runtime} world={activeWorld} targetRef={playerRef} reducedMotion={reducedMotion} />
          ) : (
            <ThirdPersonCamera runtime={runtime} world={activeWorld} targetRef={playerRef} reducedMotion={reducedMotion} />
          )}
          {automatic && <AdaptiveQuality />}
          {profile.shadows && (
            <ShadowFollow
              lightRef={keyLightRef}
              targetRef={playerRef}
              offset={sunOffset}
              extent={profile.shadowReach}
              restoreExtent={TOUR_SHADOW_EXTENT}
              still={profile.liveIndoorShadows ? undefined : isInside}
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
      {measuring && (
        <Suspense fallback={null}>
          <PerformanceProbe runtime={runtime} />
        </Suspense>
      )}
      <SceneReadySignal />
    </>
  );
}
