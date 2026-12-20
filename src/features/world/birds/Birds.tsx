import { useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useLayoutEffect, useRef } from "react";
import type { Group } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { assetUrl, describeAssetError, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { useWorldStore } from "../store/worldStore";
import { BirdBatch } from "./birdBatch";
import { createFlock, stepFlock, type Flock } from "./flight";

const SEED = 20261220;

function FlyingBirds({ count }: { count: number }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.cityBird));
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const groupRef = useRef<Group>(null);
  const flightRef = useRef<{ flock: Flock; batch: BirdBatch } | null>(null);

  useLayoutEffect(() => {
    const batch = new BirdBatch(scene, count);
    const flock = createFlock(count, SEED);
    batch.update(flock.birds);
    groupRef.current?.add(batch.mesh);
    flightRef.current = { flock, batch };
    setAssetState("cityBird", { status: "loaded" });
    return () => {
      flightRef.current = null;
      batch.dispose();
    };
  }, [scene, count, setAssetState]);

  useFrame((_, delta) => {
    const flight = flightRef.current;
    if (!flight) return;
    stepFlock(flight.flock, delta);
    flight.batch.update(flight.flock.birds);
  });

  return <group ref={groupRef} name="birds" />;
}

/**
 * Birds over the city. Mount them only while frames run continuously: on demand they would hang in
 * the air between frames. Without their file the sky is simply empty.
 */
export function Birds({ count }: { count: number }) {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const onError = useCallback(
    (error: Error) => setAssetState("cityBird", { status: "error", message: describeAssetError(error) }),
    [setAssetState],
  );
  return (
    <ErrorBoundary fallback={null} onError={onError}>
      <Suspense fallback={null}>
        <FlyingBirds count={count} />
      </Suspense>
    </ErrorBoundary>
  );
}
