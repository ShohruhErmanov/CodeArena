import { InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Material, type Object3D } from "three";
import type { Placement } from "../types";

const UP = new Vector3(0, 1, 0);

export function placementMatrix(p: Placement): Matrix4 {
  const scale = p.scale ?? 1;
  return new Matrix4().compose(new Vector3(p.x, p.y ?? 0, p.z), new Quaternion().setFromAxisAngle(UP, ((p.rot ?? 0) * Math.PI) / 180), new Vector3(scale, scale, scale));
}

/** Too small for a shadow anyone would miss. */
const SHADOWLESS = new Set(["keyboard", "mouse", "cup", "wall-clock", "picture-frame", "industrial-lamp", "globe-lamp", "pendant"]);

/**
 * The furniture as instanced meshes, one per mesh of each piece: a chair is stored and drawn once however many stand in
 * the room. Geometry and materials belong to the loaded file; `glow` replaces the material of the lamp bulbs.
 */
export function furnish(scene: Object3D, placements: readonly Placement[], glow: Material, shadows: boolean): { meshes: InstancedMesh[]; dispose: () => void } {
  scene.updateMatrixWorld(true);
  const byPiece = new Map<string, Placement[]>();
  for (const p of placements) byPiece.set(p.piece, [...(byPiece.get(p.piece) ?? []), p]);
  const meshes: InstancedMesh[] = [];
  for (const [piece, places] of byPiece) {
    const node = scene.getObjectByName(piece);
    if (!node) throw new Error(`office file: missing piece ${piece}`);
    node.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const source = child.material as Material;
      const mesh = new InstancedMesh(child.geometry, source.name === "OF_Glow" ? glow : source, places.length);
      mesh.name = `office-${piece}`;
      places.forEach((p, i) => mesh.setMatrixAt(i, placementMatrix(p).multiply(child.matrixWorld)));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = shadows && !SHADOWLESS.has(piece);
      mesh.receiveShadow = shadows;
      mesh.computeBoundingSphere();
      meshes.push(mesh);
    });
  }
  return {
    meshes,
    dispose: () => {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.dispose();
      }
    },
  };
}
