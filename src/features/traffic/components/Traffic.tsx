import { useFrame, useThree } from "@react-three/fiber";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Vector3, type Group } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { CollisionWorld } from "@/features/character/physics/collision";
import type { CharacterRuntime } from "@/features/character/runtime";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import type { QualityProfile } from "@/features/world/config/quality";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { useWorldStore } from "@/features/world/store/worldStore";
import { nightShare } from "@/three/lighting/lightingConfig";
import { assetUrl, describeAssetError, MODEL_ASSETS, type AssetId } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { loadRoadNetwork } from "../network/network";
import { CarBatch } from "../render/carBatch";
import { CarViews } from "../render/carViews";
import { DriverBatch } from "../render/drivers";
import { SignalBatch } from "../render/signalBatch";
import { getTraffic, startTraffic, type Traffic as TrafficRuntime } from "../runtime";
import { DENSITY, useTrafficDensity } from "../store";
import { TrafficAudio } from "./TrafficAudio";

interface TrafficProps {
  profile: QualityProfile;
  runtime: CharacterRuntime;
  world: CollisionWorld;
  /** The player walks or drives in the city and frames run continuously. Otherwise the streets are empty, with their lights. */
  live: boolean;
}

const DebugView = lazy(() => import("../debug/TrafficDebug"));
/** The debug view is part of development, or asked for in the address like the other debug tools. */
const mayDebug = import.meta.env.DEV || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"));
const isAway = () => useInteriorStore.getState().insideId !== null;

/** Steps the traffic before the player's car and the cameras move. */
function TrafficSystem({ traffic, runtime, profile, live }: { traffic: TrafficRuntime; runtime: CharacterRuntime; profile: QualityProfile; live: boolean }) {
  const density = useTrafficDensity((s) => s.density);
  const look = useRef(new Vector3());
  useEffect(() => {
    const { share, interval } = DENSITY[density];
    traffic.setAmount(live ? Math.round(profile.trafficCount * share) : 0, interval);
  }, [traffic, density, live, profile.trafficCount]);
  useFrame(({ camera }, delta) => {
    if (isAway()) return;
    camera.getWorldDirection(look.current);
    const length = Math.hypot(look.current.x, look.current.z) || 1;
    traffic.advance(delta, runtime.character, { dirX: look.current.x / length, dirZ: look.current.z / length });
  }, -2);
  return null;
}

function Signals({ traffic, profile, world }: { traffic: TrafficRuntime; profile: QualityProfile; world: CollisionWorld }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.trafficSignals));
  const group = useRef<Group>(null);
  const batch = useRef<SignalBatch>(null);
  const invalidate = useThree((s) => s.invalidate);
  const { signalReach, shadows } = profile;
  useLayoutEffect(() => {
    const made = new SignalBatch(scene, traffic.posts, traffic.simulation.signals, (x, z) => visualGroundHeight(world, x, z), signalReach, shadows);
    group.current?.add(...made.objects);
    batch.current = made;
    invalidate();
    return () => {
      batch.current = null;
      made.dispose();
    };
  }, [scene, traffic, world, signalReach, shadows, invalidate]);
  useFrame(({ camera }) => {
    if (!isAway()) batch.current?.update(camera.position);
  });
  return <group ref={group} name="traffic-signals" />;
}

function Cars({ traffic, profile, world }: { traffic: TrafficRuntime; profile: QualityProfile; world: CollisionWorld }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.trafficCars));
  const people = useManagedGLTF(assetUrl(MODEL_ASSETS.cityPeople));
  const group = useRef<Group>(null);
  const drawn = useRef<{ cars: CarBatch; drivers: DriverBatch; views: CarViews } | null>(null);
  const { shadows, trafficDetailReach, trafficCount } = profile;
  // Enough for the highest density, so that changing it needs no new buffers.
  const capacity = Math.ceil(trafficCount * DENSITY.high.share) + 2;
  useLayoutEffect(() => {
    const cars = new CarBatch(scene, capacity, { castShadow: shadows, contactOpacity: shadows ? 0.5 : 0.75 });
    const drivers = new DriverBatch(people.scene, people.animations, shadows);
    const views = new CarViews(capacity, trafficDetailReach, (x, z) => visualGroundHeight(world, x, z) + 0.02);
    group.current?.add(...cars.objects, drivers.object);
    drawn.current = { cars, drivers, views };
    return () => {
      drawn.current = null;
      cars.dispose();
      drivers.dispose();
    };
  }, [scene, people, world, shadows, trafficDetailReach, capacity]);
  useFrame(({ camera }, delta) => {
    if (!drawn.current || isAway()) return;
    const { cars, drivers, views } = drawn.current;
    const night = nightShare();
    const list = views.collect(traffic.simulation, traffic.alpha, camera.position, night);
    cars.update(list, night);
    drivers.update(views, camera.position, delta);
  });
  return <group ref={group} name="traffic" />;
}

/**
 * The traffic of the city: lights and signs at its junctions, and the cars that drive by them. The road network is worked
 * out in small slices after the page has started. Without the model files the lights still work, unseen.
 */
export function Traffic(props: TrafficProps) {
  const [traffic, setTraffic] = useState(getTraffic);
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const failed = useCallback((id: AssetId) => (error: Error) => setAssetState(id, { status: "error", message: describeAssetError(error) }), [setAssetState]);
  useEffect(() => {
    if (traffic) return;
    let left = false;
    loadRoadNetwork().then(
      (network) => {
        if (!left) setTraffic(startTraffic(network));
      },
      (error: unknown) => console.error("The road network could not be built", error),
    );
    return () => {
      left = true;
    };
  }, [traffic]);
  if (!traffic) return null;
  return (
    <>
      <TrafficSystem traffic={traffic} runtime={props.runtime} profile={props.profile} live={props.live} />
      <ErrorBoundary fallback={null} onError={failed("trafficSignals")}>
        <Suspense fallback={null}>
          <Signals traffic={traffic} profile={props.profile} world={props.world} />
        </Suspense>
      </ErrorBoundary>
      {props.live && (
        <ErrorBoundary fallback={null} onError={failed("trafficCars")}>
          <Suspense fallback={null}>
            <Cars traffic={traffic} profile={props.profile} world={props.world} />
            <TrafficAudio traffic={traffic} runtime={props.runtime} tier={props.profile.tier} />
          </Suspense>
        </ErrorBoundary>
      )}
      {mayDebug && (
        <Suspense fallback={null}>
          <DebugView traffic={traffic} />
        </Suspense>
      )}
    </>
  );
}
