import { useLayoutEffect, useRef } from "react";
import { BoxGeometry, Color, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type InstancedMesh } from "three";
import { useDisposables } from "@/three/utils/useDisposables";
import { LESSON_PLOTS } from "../config/layout";
import { PROXY_COLORS } from "../visuals";

/**
 * The FRONTEND buildings as plain blocks: one draw call, no file. Shown until the detailed kit
 * has loaded (it streams in only near the area) and whenever that file is missing.
 */
export function FrontendProxy() {
  const meshRef = useRef<InstancedMesh>(null);
  const { geometry, material } = useDisposables(() => {
    const box = new BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    return { geometry: box, material: new MeshStandardMaterial({ roughness: 0.7, metalness: 0.05 }) };
  });
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const m = new Matrix4();
    const q = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const color = new Color();
    LESSON_PLOTS.forEach((p, i) => {
      m.compose(new Vector3(p.x, 0, p.z), q.setFromAxisAngle(up, p.yaw), new Vector3(p.width, p.height, p.depth));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.set(PROXY_COLORS[p.neighborhood]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return <instancedMesh ref={meshRef} args={[geometry, material, LESSON_PLOTS.length]} name="frontend-proxy" receiveShadow />;
}
