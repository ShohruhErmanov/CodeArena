import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Group, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Object3D } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { farVersionInWorker } from "@/three/geometry/farVersion";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { EXTERNAL_ASSETS_BY_ID, externalAssetUrl } from "@/three/loaders/externalAssets";
import { assetUrl, MODEL_ASSETS, type OwnedCarAssetId } from "@/three/loaders/assetRegistry";
import type { QualityProfile } from "@/features/world/config/quality";
import { nightShare } from "@/three/lighting/lightingConfig";
import { addLamplight } from "@/three/materials/climateMaterial";
import { addLacquer } from "@/three/materials/lacquer";
import { useDistrictStore } from "@/features/world/store/districtStore";
import type { Vec3 } from "../config/vehicles";
import { paintModel } from "../paint";
import { LampSet } from "../lights/lampSet";
import { isOwnedId } from "../ownedId";
import { getVehicleRuntimes, SWAY_PIVOT, type VehicleRuntime } from "../runtime";
import { FarCar } from "../farCar";
import { ORDER } from "../physics/vehiclePhysics";
import { doorEase } from "../state/vehicleMachine";
import { useVehicleStore } from "../store";

interface Rigged {
  root: Group;
  /** Turns and moves on the springs; `sprung` inside it carries the body in the car frame. */
  body: Group;
  sprung: Group;
  door: Group | null;
  steering: Group | null;
  wheels: Array<{ steer: Group; spin: Group; index: number; rest: number }>;
}

/**
 * Moves a model node under a new group that sits at the part's real pivot (from the registry rig). The GLB's
 * own node transforms carry meshopt's dequantisation, so a node cannot simply be rotated in place.
 */
function mountAt(node: Object3D | undefined, parent: Group, pivot: Vec3): Group | null {
  if (!node) return null;
  const group = new Group();
  group.position.set(pivot[0], pivot[1], pivot[2]);
  parent.add(group);
  node.position.sub(group.position);
  group.add(node);
  return group;
}

function rig(runtime: VehicleRuntime, scene: Object3D, castShadow: boolean): Rigged {
  const { spec } = runtime;
  const model = scene.clone(true);
  model.traverse((o) => {
    if (o instanceof Mesh) {
      o.castShadow = castShadow;
      o.receiveShadow = true;
    }
  });
  const root = new Group();
  root.name = `vehicle-${spec.code}`;
  const sway = new Group();
  sway.position.set(SWAY_PIVOT[0], SWAY_PIVOT[1], SWAY_PIVOT[2]);
  const body = new Group();
  body.position.set(-SWAY_PIVOT[0], -SWAY_PIVOT[1], -SWAY_PIVOT[2]);
  sway.add(body);
  root.add(sway);

  const nodes = new Map<string, Object3D>();
  for (const child of [...model.children]) nodes.set(child.name, child);
  const take = (name: string | null) => (name ? nodes.get(name) : undefined);

  const door = mountAt(take(spec.door.node), body, spec.door.pivot);
  const steering = mountAt(take(spec.steering.node), body, spec.steering.pivot);
  const wheels = (Object.entries(spec.wheels) as Array<[keyof typeof spec.wheels, { node: string; pivot: Vec3 }]>).flatMap(([key, w]) => {
    const steer = mountAt(take(w.node), root, w.pivot);
    if (!steer) return [];
    const spin = new Group();
    const node = steer.children[0]!;
    steer.add(spin);
    spin.add(node);
    return [{ steer, spin, index: ORDER.indexOf(key), rest: w.pivot[1] }];
  });
  // Whatever is left (the body and any part the rig did not name) rides on the sprung body.
  for (const child of [...model.children]) body.add(child);
  return { root, body: sway, sprung: body, door, steering, wheels };
}

const axis = new Vector3();
const turn = new Quaternion();

/** Lacquered sheet metal, or a picture that holds it among other things. */
const BODYWORK = /^(CA_Car_paint|body_|Material_0$)/;
function polish(root: Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    for (const material of [object.material].flat()) {
      if (!(material instanceof MeshStandardMaterial)) continue;
      addLamplight(material);
      if (BODYWORK.test(material.name)) addLacquer(material);
    }
  });
}

/** Puts the model where the car is: root, body sway, wheel steer and spin, door and steering wheel. */
function poseModel(parts: Rigged, runtime: VehicleRuntime): void {
  const { view: state, spec, door } = runtime;
  parts.root.position.set(state.x, state.y, state.z);
  parts.root.rotation.set(state.incline, state.yaw, state.bank, "YXZ");
  parts.body.position.y = SWAY_PIVOT[1] + state.heave;
  parts.body.rotation.set(state.pitch, 0, state.roll);
  for (const w of parts.wheels) {
    // Every wheel turns as fast as the road, the brake or the engine makes it, and stands on its own piece of ground.
    w.steer.position.y = w.rest + state.lifts[w.index]!;
    w.steer.rotation.set(0, w.index < 2 ? state.steer : 0, 0);
    w.spin.rotation.set(state.spins[w.index]!, 0, 0);
  }
  parts.door?.rotation.set(0, spec.door.openAngle * doorEase(door), 0);
  if (parts.steering) {
    axis.set(spec.steering.axis[0], spec.steering.axis[1], spec.steering.axis[2]).normalize();
    parts.steering.quaternion.copy(turn.setFromAxisAngle(axis, state.steer * spec.profile.steering.ratio));
  }
}

function Vehicle({ runtime, url, castShadow, reach }: { runtime: VehicleRuntime; url: string; castShadow: boolean; reach: number }) {
  const { scene } = useManagedGLTF(url);
  const parts = useMemo(() => rig(runtime, scene, castShadow), [runtime, scene, castShadow]);
  const paint = useVehicleStore((s) => s.paints[runtime.id] ?? null);
  const holder = useRef<Group>(null);
  const farRef = useRef<FarCar | null>(null);
  const lampsRef = useRef<LampSet | null>(null);

  // Before the far version is made, so it shares the lamps' own materials and shines with them. The lamps copy the
  // painted materials, so both are put on together and taken off in reverse.
  useLayoutEffect(() => {
    const unpaint = paintModel(parts.root, paint, runtime.spec.assetId);
    const lamps = new LampSet(parts.root, parts.sprung, runtime.spec);
    lampsRef.current = lamps;
    polish(parts.root);
    return () => {
      lampsRef.current = null;
      lamps.dispose();
      unpaint();
    };
  }, [parts, runtime, paint]);

  useLayoutEffect(() => {
    const host = holder.current;
    if (!host) return;
    host.add(parts.root);
    return () => {
      host.remove(parts.root);
    };
  }, [parts]);

  // Only a tier with a finite reach draws far cars. A worker makes them; until then, or without it, the car is drawn in full.
  const hasFar = Number.isFinite(reach);
  useEffect(() => {
    if (!hasFar) return;
    let left = false;
    FarCar.make(parts.root, farVersionInWorker).then(
      (far) => {
        if (left) far.dispose();
        else farRef.current = far;
      },
      (error: unknown) => console.warn("A far version of a car could not be made", error),
    );
    return () => {
      left = true;
      farRef.current?.dispose();
      farRef.current = null;
    };
  }, [parts, hasFar, paint]);

  useFrame(({ camera }) => {
    poseModel(parts, runtime);
    const store = useVehicleStore.getState();
    const mine = store.vehicleId === runtime.id;
    lampsRef.current?.show(runtime.lamps, nightShare(), mine && store.camera === "cockpit");
    farRef.current?.update(camera.position, reach, mine);
  });

  return <group ref={holder} />;
}

function modelUrl({ spec }: VehicleRuntime, variant: "full" | "lite"): string | null {
  const own = MODEL_ASSETS[spec.assetId as OwnedCarAssetId];
  if (own) return assetUrl(own);
  const asset = EXTERNAL_ASSETS_BY_ID.get(spec.assetId);
  return asset?.path ? externalAssetUrl(asset, undefined, variant) : null;
}

/** The player's own cars are loaded from here on, and let go a little further out, metres. */
const OWNED_LOAD = 170;
const OWNED_DROP = 210;

/** Which of the player's own cars are near enough to be loaded; looked at twice a second. */
function useOwnedNear(): ReadonlySet<string> {
  const [near, setNear] = useState<ReadonlySet<string>>(() => new Set());
  const clock = useRef(Infinity);
  useFrame(({ camera }, delta) => {
    clock.current += delta;
    if (clock.current < 0.5) return;
    clock.current = 0;
    const next = getVehicleRuntimes().filter((v) => isOwnedId(v.id) && Math.hypot(v.state.x - camera.position.x, v.state.z - camera.position.z) < (near.has(v.id) ? OWNED_DROP : OWNED_LOAD));
    if (next.length !== near.size || next.some((v) => !near.has(v.id))) setNear(new Set(next.map((v) => v.id)));
  });
  return near;
}

/**
 * The drivable cars. High draws the full models, Low and Medium their lite copies (same parts); a parked
 * car beyond `carDetailReach` is drawn as one simplified mesh per material. A car streams with the district it stands in,
 * and is always drawn, in full, while someone is in it. The player's own cars may stand anywhere: they stream by distance.
 */
export function Vehicles({ profile }: { profile: QualityProfile }) {
  const runtimes = getVehicleRuntimes();
  const loaded = useDistrictStore((s) => s.loaded);
  const districts = useVehicleStore((s) => s.districts);
  const active = useVehicleStore((s) => s.vehicleId);
  useVehicleStore((s) => s.fleet); // the list above changes in place
  const near = useOwnedNear();
  const variant = profile.tier === "high" ? "full" : "lite";
  const castShadow = profile.shadows && profile.tier === "high";

  return (
    <group name="vehicles">
      {runtimes.map((runtime) => {
        const district = districts[runtime.id];
        const visible = runtime.id === active || (isOwnedId(runtime.id) ? near.has(runtime.id) : district === null || district === undefined || loaded.has(district));
        if (!visible) return null;
        const url = modelUrl(runtime, variant);
        if (!url) return null;
        return (
          <ErrorBoundary key={`${runtime.id}:${url}`} fallback={null}>
            <Suspense fallback={null}>
              <Vehicle runtime={runtime} url={url} castShadow={castShadow} reach={profile.carDetailReach} />
            </Suspense>
          </ErrorBoundary>
        );
      })}
    </group>
  );
}
