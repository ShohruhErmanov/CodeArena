import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { InstancedMesh, Mesh, type Group, type Material } from "three";
import { useManagedGLTF } from "../loaders/useManagedGLTF";
import { bakeGeometry } from "../materials/mergedSurface";
import { propMatrices, type PropTransform } from "./propMatrices";

interface ExternalPropsProps {
  url: string;
  /** Keep stable: a new array rebuilds the instances. */
  transforms: readonly PropTransform[];
  castShadow: boolean;
  onLoaded?: () => void;
}

/**
 * Draws every placement of one third-party model: each of its meshes becomes one InstancedMesh with the
 * file's own material, so ten chairs cost what one does. The GLB is shared through useManagedGLTF
 * (one download, released when no placement needs it); the baked geometries are ours and disposed here.
 * Needs <Suspense> and an error boundary above it.
 */
export function ExternalProps({ url, transforms, castShadow, onLoaded }: ExternalPropsProps) {
  const { scene } = useManagedGLTF(url);
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);

  useLayoutEffect(() => {
    scene.updateMatrixWorld(true);
    const matrices = propMatrices(transforms);
    const instanced: InstancedMesh[] = [];
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const mesh = new InstancedMesh(bakeGeometry(object), object.material as Material | Material[], matrices.length);
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.name = object.name;
      instanced.push(mesh);
    });
    groupRef.current?.add(...instanced);
    invalidate();
    onLoaded?.();
    return () => {
      for (const mesh of instanced) {
        mesh.removeFromParent();
        mesh.geometry.dispose(); // baked copy; the file's materials belong to useManagedGLTF
        mesh.dispose();
      }
    };
  }, [scene, transforms, castShadow, invalidate, onLoaded]);

  return <group ref={groupRef} />;
}
