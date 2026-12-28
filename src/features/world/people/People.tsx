import { useFrame } from "@react-three/fiber";
import { Suspense, use, useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { Vector3, type Camera, type Group } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { shovePlayer, type CharacterRuntime } from "@/features/character/runtime";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { assetUrl, describeAssetError, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { SeeThrough } from "@/three/materials/seeThrough";
import type { QualityProfile } from "../config/quality";
import { visualGroundHeight } from "../config/worldLayout";
import { createStrollers, endStroll, isOut, loadLanes, stepStrollers, type Strollers } from "./strollers";
import { useWorldStore } from "../store/worldStore";
import { useCalendar } from "../climate/calendarStore";
import { loadRoutes } from "./places";
import { createCrowd, stepCrowd, type Crowd, type Viewer } from "./crowd";
import { streetCars } from "./streetCars";
import { inPassage } from "@/features/company-interiors/systems/interiorState";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { onScooter } from "@/features/scooter/runtime";
import { driver } from "@/features/vehicles/runtime";
import { PeopleBatch } from "./peopleBatch";
import { presentPeople } from "./present";
import { getTraffic } from "@/features/traffic/runtime";

const SEED = 20261221;

interface PeopleProps {
  profile: QualityProfile;
  runtime: CharacterRuntime;
  world: CollisionWorld;
  /** The avatar's scene node: nobody may hide it from the camera. */
  playerRef: RefObject<Group | null>;
}

/** The city is peopled around the player, and changes out of sight of the camera. */
function viewerOf(runtime: CharacterRuntime, camera: Camera | null, look: Vector3): Viewer {
  const { x, z, vx, vz } = runtime.character;
  if (camera) camera.getWorldDirection(look);
  else look.set(-Math.sin(runtime.cameraYaw), 0, -Math.cos(runtime.cameraYaw));
  const length = Math.hypot(look.x, look.z) || 1;
  return { x, z, vx, vz, lookX: look.x / length, lookZ: look.z / length, riding: driver.machine.phase !== "onFoot" || onScooter() };
}

function WalkingPeople({ profile, runtime, world, playerRef }: PeopleProps) {
  const { scene, animations } = useManagedGLTF(assetUrl(MODEL_ASSETS.cityPeople));
  use(loadRoutes());
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const groupRef = useRef<Group>(null);
  const streetsRef = useRef<{ crowd: Crowd; strollers: Strollers; batch: PeopleBatch; seeThrough: SeeThrough; look: Vector3 } | null>(null);
  const { peopleCount, peopleDetailReach, shadows } = profile;
  // Everybody dresses for the new season on its first day.
  const season = useCalendar((s) => s.season);

  useLayoutEffect(() => {
    const look = new Vector3();
    const crowd = createCrowd(peopleCount, SEED, viewerOf(runtime, null, look), season);
    const seeThrough = new SeeThrough();
    const batch = new PeopleBatch(scene, animations, crowd.people, {
      castShadow: shadows,
      detailReach: peopleDetailReach,
      contactOpacity: shadows ? 0.35 : 0.6,
      moves: true,
      groundAt: (x, z) => visualGroundHeight(world, x, z),
      prepareMaterial: seeThrough.apply,
    });
    groupRef.current?.add(batch.mesh, batch.contact);
    streetsRef.current = { crowd, strollers: createStrollers(), batch, seeThrough, look };
    presentPeople.list = crowd.people;
    setAssetState("cityPeople", { status: "loaded" });
    return () => {
      presentPeople.list = [];
      streetsRef.current = null;
      batch.dispose();
    };
  }, [scene, animations, peopleCount, peopleDetailReach, shadows, runtime, world, season, setAssetState]);

  useEffect(() => void loadLanes(), []);

  useFrame(({ camera }, delta) => {
    const streets = streetsRef.current;
    // Nobody sees the street from inside an office: its windows show a picture.
    if (!streets || useInteriorStore.getState().insideId) return;
    const viewer = viewerOf(runtime, camera, streets.look);
    const rules = getTraffic()?.rules ?? null;
    if (isOut(streets.strollers, viewer)) stepStrollers(streets.crowd, streets.strollers, viewer, delta, rules, streetCars(viewer));
    else {
      endStroll(streets.crowd, streets.strollers);
      stepCrowd(streets.crowd, viewer, delta, streetCars(viewer), rules);
    }
    if (viewer.riding || inPassage()) Object.assign(streets.crowd.recoil, { vx: 0, vz: 0, x: 0, z: 0 });
    else shovePlayer(runtime, streets.crowd.recoil, world);
    streets.batch.update(streets.crowd.people, camera.position, delta);
    streets.seeThrough.update(camera, playerRef.current?.position ?? null);
  });

  return <group ref={groupRef} name="people" />;
}

/**
 * Pedestrians. Mount them only while frames run continuously: on demand they would freeze in mid-step. They make way
 * for the player and for cars, and can be bumped into; the rules are in crowd.ts, danger.ts and contact.ts. Without their file the streets are simply empty.
 */
export function People(props: PeopleProps) {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const onError = useCallback(
    (error: Error) => setAssetState("cityPeople", { status: "error", message: describeAssetError(error) }),
    [setAssetState],
  );
  return (
    <ErrorBoundary fallback={null} onError={onError}>
      <Suspense fallback={null}>
        <WalkingPeople {...props} />
      </Suspense>
    </ErrorBoundary>
  );
}
