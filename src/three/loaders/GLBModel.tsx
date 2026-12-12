import { useEffect, useMemo } from "react";
import type { ThreeElements } from "@react-three/fiber";
import type { Mesh, Object3D } from "three";
import { useManagedGLTF } from "./useManagedGLTF";

export type GLBModelProps = Omit<ThreeElements["group"], "ref" | "children"> & {
  url: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Called once the model is mounted in the scene. */
  onLoaded?: (root: Object3D) => void;
};

/**
 * Renders a GLB as a cloned subtree. Cloning shares geometry and materials with
 * the cached original (no extra GPU memory) while letting the same asset appear
 * more than once. Must sit under <Suspense> and an error boundary.
 */
export function GLBModel({ url, castShadow = true, receiveShadow = true, onLoaded, ...groupProps }: GLBModelProps) {
  const { scene } = useManagedGLTF(url);

  const root = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      const mesh = object as Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
      }
    });
    return clone;
  }, [scene, castShadow, receiveShadow]);

  useEffect(() => {
    onLoaded?.(root);
  }, [root, onLoaded]);

  return (
    <group {...groupProps}>
      <primitive object={root} />
    </group>
  );
}
