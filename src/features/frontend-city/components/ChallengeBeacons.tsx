import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type InstancedMesh, type Object3D } from "three";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { bakeGeometry } from "@/three/materials/mergedSurface";
import { useDisposables } from "@/three/utils/useDisposables";
import { useCatalogStore } from "../catalogStore";
import { CONSOLE } from "../config/layout";
import { buildFrontendCity } from "../model";
import { openLesson } from "../selectionStore";
import { BEACON_COLORS, beaconColor, beaconsOf } from "../visuals";

const CAPACITY = 37 * 3;
const CRYSTAL_Y = CONSOLE.height + 0.14;
const LOCK_Y = CRYSTAL_Y + 0.5;
const RING_Y = CONSOLE.height + 0.075;

/** A beacon part's geometry in metres: the optimised file keeps quantised positions and scales them in the node. */
function geometryOf(scene: Object3D, name: string): BufferGeometry {
  scene.updateMatrixWorld(true);
  const node = scene.getObjectByName(name);
  if (!(node instanceof Mesh)) throw new Error(`frontend-city.glb: ${name} is missing`);
  return bakeGeometry(node);
}

interface ChallengeBeaconsProps {
  /** Spin and bob (explore mode with motion allowed). */
  animate: boolean;
  /** Clicks open the lesson panel (explore mode only: the panel lives there). */
  interactive: boolean;
}

/**
 * The challenge objects: a crystal per challenge on its building's console, coloured by the
 * state the server returned. Locked ones carry a padlock, completed ones a green ring.
 * Three instanced draw calls for every challenge in the city; nothing here changes progress.
 */
export function ChallengeBeacons({ animate, interactive }: ChallengeBeaconsProps) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.frontendCity));
  const catalog = useCatalogStore((s) => s.catalog);
  const beacons = useMemo(() => beaconsOf(buildFrontendCity(catalog)), [catalog]);
  const invalidate = useThree((s) => s.invalidate);
  const crystalsRef = useRef<InstancedMesh>(null);
  const locksRef = useRef<InstancedMesh>(null);
  const ringsRef = useRef<InstancedMesh>(null);
  const { crystalMaterial, lockMaterial, ringMaterial } = useDisposables(() => ({
    crystalMaterial: new MeshBasicMaterial({ toneMapped: false }),
    lockMaterial: new MeshStandardMaterial({ color: "#c9d2e3", metalness: 0.8, roughness: 0.35 }),
    ringMaterial: new MeshBasicMaterial({ color: BEACON_COLORS.completed, toneMapped: false }),
  }));
  const geometries = useMemo(
    () => ({ crystal: geometryOf(scene, "FE_Crystal"), lock: geometryOf(scene, "FE_Lock"), ring: geometryOf(scene, "FE_Ring") }),
    [scene],
  );
  useEffect(
    () => () => {
      for (const geometry of Object.values(geometries)) geometry.dispose();
    },
    [geometries],
  );
  // A pointer cursor must not outlive the beacons.
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  const locked = useMemo(() => beacons.filter((b) => b.state === "LOCKED"), [beacons]);
  const completed = useMemo(() => beacons.filter((b) => b.state === "COMPLETED"), [beacons]);

  useLayoutEffect(() => {
    const m = new Matrix4();
    const color = new Color();
    const crystals = crystalsRef.current;
    if (crystals) {
      beacons.forEach((b, i) => {
        crystals.setMatrixAt(i, m.makeTranslation(b.x, CRYSTAL_Y, b.z));
        crystals.setColorAt(i, color.set(beaconColor(b)));
      });
      crystals.count = beacons.length;
      crystals.instanceMatrix.needsUpdate = true;
      if (crystals.instanceColor) crystals.instanceColor.needsUpdate = true;
      crystals.computeBoundingSphere();
    }
    const locks = locksRef.current;
    if (locks) {
      locked.forEach((b, i) => locks.setMatrixAt(i, m.makeTranslation(b.x, LOCK_Y, b.z)));
      locks.count = locked.length;
      locks.instanceMatrix.needsUpdate = true;
      locks.computeBoundingSphere();
    }
    const rings = ringsRef.current;
    if (rings) {
      completed.forEach((b, i) => rings.setMatrixAt(i, m.makeTranslation(b.x, RING_Y, b.z)));
      rings.count = completed.length;
      rings.instanceMatrix.needsUpdate = true;
      rings.computeBoundingSphere();
    }
    invalidate();
  }, [beacons, locked, completed, invalidate]);

  const scratch = useMemo(() => ({ m: new Matrix4(), q: new Quaternion(), p: new Vector3(), s: new Vector3(1, 1, 1), up: new Vector3(0, 1, 0) }), []);
  useFrame(({ clock, camera }) => {
    const crystals = crystalsRef.current;
    if (!animate || !crystals || beacons.length === 0) return;
    const t = clock.elapsedTime;
    const { m, q, p, s, up } = scratch;
    beacons.forEach((b, i) => {
      // Only nearby crystals move: no one sees the far ones turn.
      if ((b.x - camera.position.x) ** 2 + (b.z - camera.position.z) ** 2 > 60 * 60) return;
      const spin = b.state === "LOCKED" ? 0 : t * (b.state === "COMPLETED" ? 0.5 : 1.1) + i;
      const bob = b.state === "AVAILABLE" ? Math.sin(t * 2.2 + i) * 0.05 : 0;
      p.set(b.x, CRYSTAL_Y + bob, b.z);
      crystals.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(up, spin), s));
    });
    crystals.instanceMatrix.needsUpdate = true;
  });

  const onClick = (event: ThreeEvent<MouseEvent>) => {
    // A drag to turn the camera is not a click.
    if (!interactive || event.delta > 6 || event.instanceId === undefined) return;
    const beacon = beacons[event.instanceId];
    if (!beacon) return;
    event.stopPropagation();
    openLesson(beacon.lesson, beacon.code);
  };
  const setCursor = (cursor: string) => () => {
    if (interactive) document.body.style.cursor = cursor;
  };

  return (
    <group name="challenge-beacons">
      <instancedMesh
        ref={crystalsRef}
        args={[geometries.crystal, crystalMaterial, CAPACITY]}
        name="challenge-crystals"
        onClick={onClick}
        onPointerOver={setCursor("pointer")}
        onPointerOut={setCursor("")}
      />
      <instancedMesh ref={locksRef} args={[geometries.lock, lockMaterial, CAPACITY]} name="challenge-locks" castShadow={false} />
      <instancedMesh ref={ringsRef} args={[geometries.ring, ringMaterial, CAPACITY]} name="challenge-rings" />
    </group>
  );
}
