import { useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useLayoutEffect, useRef, type ReactNode } from "react";
import type { Group } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { CollisionWorld } from "@/features/character/physics/collision";
import type { CharacterRuntime } from "@/features/character/runtime";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { getVehicleRuntimes } from "@/features/vehicles/runtime";
import { assetUrl, describeAssetError, MODEL_ASSETS, type AssetId } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import type { QualityProfile } from "../config/quality";
import { presentPeople } from "../people/present";
import { useWorldStore } from "../store/worldStore";
import { BirdBatch } from "./birdBatch";
import { FAIR, readConditions } from "./conditions";
import { showFlock } from "./debug";
import { createFlock, stepFlock, thinFlock, type Flock } from "./flight";
import { createBirdWorld } from "./landings";
import { createPerchingFlock, stepPerchingFlock, type PerchingFlock, type Scene } from "./perching";
import { PerchingBatch } from "./perchingBatch";

const SEED = 20261220;

interface BirdsProps {
  profile: QualityProfile;
  runtime: CharacterRuntime;
  world: CollisionWorld;
}

/** Storks: high above everything, they circle and glide and never come down. */
function SoaringBirds({ profile: { birdCount }, runtime }: BirdsProps) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.cityBird));
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const groupRef = useRef<Group>(null);
  const flightRef = useRef<{ flock: Flock; batch: BirdBatch; conditions: typeof FAIR } | null>(null);

  useLayoutEffect(() => {
    const batch = new BirdBatch(scene, birdCount);
    const flock = createFlock(birdCount, SEED, runtime.character);
    batch.update(flock.birds);
    groupRef.current?.add(batch.mesh);
    flightRef.current = { flock, batch, conditions: { ...FAIR } };
    setAssetState("cityBird", { status: "loaded" });
    return () => {
      flightRef.current = null;
      batch.dispose();
    };
  }, [scene, birdCount, runtime, setAssetState]);

  useFrame((_, delta) => {
    const flight = flightRef.current;
    if (!flight || useInteriorStore.getState().insideId) return;
    thinFlock(flight.flock, readConditions(flight.conditions), runtime.character);
    stepFlock(flight.flock, delta, runtime.character);
    flight.batch.update(flight.flock.birds);
  });
  return <group ref={groupRef} name="birds" />;
}

/** Metres up to which a bird the size of a hand is drawn. */
const REACH: Record<QualityProfile["tier"], number> = { low: 100, medium: 160, high: 220 };

/** Pigeons, crows and gulls: they fly between trees, lawns, roofs and water, and leave when somebody comes near. */
function PerchingBirds({ profile, runtime, world }: BirdsProps) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.perchingBirds));
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const groupRef = useRef<Group>(null);
  const lifeRef = useRef<{ flock: PerchingFlock; batch: PerchingBatch; scene: Scene; cars: { x: number; z: number; speed: number }[] } | null>(null);
  const { tier, cityBlockCount, perchingBirdCount, shadows } = profile;

  useLayoutEffect(() => {
    const conditions = readConditions({ ...FAIR });
    const flock = createPerchingFlock(createBirdWorld(world, { tier, cityBlockCount }), perchingBirdCount, SEED, runtime.character, conditions);
    const batch = new PerchingBatch(scene, flock.birds.length, REACH[tier], shadows);
    const cars: { x: number; z: number; speed: number }[] = [];
    groupRef.current?.add(...batch.meshes);
    lifeRef.current = { flock, batch, cars, scene: { player: { x: 0, y: 0, z: 0, speed: 0 }, cars, people: [], conditions } };
    const hide = showFlock(flock);
    setAssetState("perchingBirds", { status: "loaded" });
    return () => {
      hide();
      lifeRef.current = null;
      batch.dispose();
    };
  }, [scene, tier, cityBlockCount, perchingBirdCount, shadows, runtime, world, setAssetState]);

  useFrame(({ camera }, delta) => {
    const life = lifeRef.current;
    // Nobody sees the streets from inside an office.
    if (!life || useInteriorStore.getState().insideId) return;
    const { x, y, z, vx, vz } = runtime.character;
    const { player, conditions } = life.scene;
    player.x = x;
    player.y = y;
    player.z = z;
    player.speed = Math.hypot(vx, vz);
    life.cars.length = 0;
    for (const { state } of getVehicleRuntimes()) if (Math.abs(state.speed) > 1) life.cars.push({ x: state.x, z: state.z, speed: Math.abs(state.speed) });
    life.scene.people = presentPeople.list;
    readConditions(conditions);
    stepPerchingFlock(life.flock, life.scene, delta);
    life.batch.update(life.flock.birds, camera.position);
  });
  return <group ref={groupRef} name="perching-birds" />;
}

/** Without its file a kind of bird is simply not there. */
function Kind({ id, children }: { id: AssetId; children: ReactNode }) {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const onError = useCallback((error: Error) => setAssetState(id, { status: "error", message: describeAssetError(error) }), [id, setAssetState]);
  return (
    <ErrorBoundary fallback={null} onError={onError}>
      <Suspense fallback={null}>{children}</Suspense>
    </ErrorBoundary>
  );
}

/** The birds of the whole world. Mount them only while frames run continuously: on demand they would hang in the air between frames. */
export function Birds(props: BirdsProps) {
  return (
    <>
      <Kind id="cityBird">
        <SoaringBirds {...props} />
      </Kind>
      <Kind id="perchingBirds">
        <PerchingBirds {...props} />
      </Kind>
    </>
  );
}
