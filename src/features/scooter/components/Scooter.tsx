import { useFrame } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import { Group, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Object3D } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { QualityProfile } from "@/features/world/config/quality";
import { EXTERNAL_ASSETS_BY_ID, externalAssetUrl } from "@/three/loaders/externalAssets";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { addLamplight } from "@/three/materials/climateMaterial";
import { MODEL, STAND_ANGLE } from "../config/scooter";
import { scooter } from "../runtime";
import { scooterMatrix } from "../systems/scooterLoop";

const ASSET = EXTERNAL_ASSETS_BY_ID.get(MODEL.assetId);
/** Farther away it is not drawn, metres. */
const SIGHT = 90;

interface Parts {
  root: Group;
  steer: Group;
  front: Group;
  rear: Group;
  stand: Group;
}

/** Puts every moving part under a group at the point it turns about; the front wheel goes round with the handlebar. */
function rig(scene: Object3D, castShadow: boolean): Parts {
  const model = scene.clone(true);
  model.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.castShadow = castShadow;
    o.receiveShadow = true;
    if (o.material instanceof MeshStandardMaterial) addLamplight(o.material);
  });
  const root = new Group();
  root.name = "scooter";
  root.matrixAutoUpdate = false;
  const part = (name: keyof typeof MODEL.pivots, parent: Object3D, origin = new Vector3()) => {
    const group = new Group();
    const pivot = new Vector3(...MODEL.pivots[name]);
    group.position.copy(pivot).sub(origin);
    const node = model.getObjectByName(name);
    if (node) group.add(node);
    node?.position.sub(pivot);
    parent.add(group);
    return group;
  };
  part("Body", root);
  const steer = part("Steer", root);
  return { root, steer, front: part("Wheel_Front", steer, steer.position), rear: part("Wheel_Rear", root), stand: part("Stand", root) };
}

const axis = new Vector3(...MODEL.steerAxis).normalize();
const turn = new Quaternion();

function pose({ root, steer, front, rear, stand }: Parts): void {
  scooterMatrix(root.matrix);
  root.matrixWorldNeedsUpdate = true;
  steer.quaternion.copy(turn.setFromAxisAngle(axis, scooter.ride.steer));
  front.rotation.x = rear.rotation.x = scooter.spin;
  stand.rotation.x = STAND_ANGLE * scooter.stand;
}

function Model({ url, castShadow }: { url: string; castShadow: boolean }) {
  const { scene } = useManagedGLTF(url);
  const parts = useMemo(() => rig(scene, castShadow), [scene, castShadow]);
  const holder = useRef<Group>(null);

  useLayoutEffect(() => {
    const host = holder.current;
    host?.add(parts.root);
    return () => void host?.remove(parts.root);
  }, [parts]);

  useFrame(({ camera }) => {
    if (holder.current) holder.current.visible = Math.hypot(camera.position.x - scooter.ride.x, camera.position.z - scooter.ride.z) < SIGHT;
    pose(parts);
  });

  return <group ref={holder} dispose={null} />;
}

/** The electric scooter in the city, parked or ridden. The city goes on without it when its file does not load. */
export function Scooter({ profile }: { profile: QualityProfile }) {
  if (!ASSET) return null;
  return (
    <ErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <Model url={externalAssetUrl(ASSET, undefined, profile.tier === "high" ? "full" : "lite")} castShadow={profile.shadows} />
      </Suspense>
    </ErrorBoundary>
  );
}
