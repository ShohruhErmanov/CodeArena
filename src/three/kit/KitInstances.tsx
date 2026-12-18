import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Vector3, type Group } from "three";
import { useManagedGLTF } from "../loaders/useManagedGLTF";
import type { SurfaceDetail } from "../materials/materialLibrary";
import { useMaterialLibrary } from "../materials/useMaterialLibrary";
import { buildKitBatches, type KitBatches, type KitDrawOptions, type KitPlacement } from "./kitBatches";

interface KitInstancesProps {
  name: string;
  url: string;
  /** Keep `placements` and `draw` referentially stable: a new value rebuilds the batches. */
  placements: readonly KitPlacement[];
  draw: KitDrawOptions;
  detail: SurfaceDetail;
  onLoaded?: () => void;
}

/** How far the camera moves before distant details are sorted out again, metres. */
const DETAIL_STEP = 3;

/** Draws placed pieces of a kit GLB in one draw call per material. Needs <Suspense> and an error boundary above it. */
export function KitInstances({ name, url, placements, draw, detail, onLoaded }: KitInstancesProps) {
  const { scene } = useManagedGLTF(url);
  const library = useMaterialLibrary(detail);
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  const batchesRef = useRef<KitBatches>(null);
  const sortedAt = useRef(new Vector3(Infinity, 0, 0));

  useLayoutEffect(() => {
    const batches = buildKitBatches(scene, placements, library, draw);
    batchesRef.current = batches;
    sortedAt.current.setX(Infinity);
    groupRef.current?.add(...batches.meshes);
    invalidate();
    onLoaded?.();
    return () => {
      batchesRef.current = null;
      batches.dispose();
    };
  }, [scene, placements, library, draw, invalidate, onLoaded]);

  useFrame(({ camera }) => {
    if (sortedAt.current.distanceToSquared(camera.position) < DETAIL_STEP * DETAIL_STEP) return;
    sortedAt.current.copy(camera.position);
    batchesRef.current?.updateDetail(camera.position);
  });

  return <group ref={groupRef} name={name} />;
}
