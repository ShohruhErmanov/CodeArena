import type { Material, Object3D, Texture } from "three";

function isTexture(value: unknown): value is Texture {
  return typeof value === "object" && value !== null && (value as Texture).isTexture === true;
}

function disposeMaterial(material: Material, seen: Set<unknown>): number {
  let count = 0;
  if (seen.has(material)) return count;
  seen.add(material);
  // Textures hang off arbitrary material slots (map, normalMap, emissiveMap, envMap, ...).
  for (const value of Object.values(material)) {
    if (isTexture(value) && !seen.has(value)) {
      seen.add(value);
      value.dispose();
      count += 1;
    }
  }
  material.dispose();
  return count + 1;
}

/**
 * Releases the GPU resources (geometries, materials, textures) owned by a tree.
 * Fiber never disposes `<primitive>` objects or loader caches, so anything loaded
 * through useGLTF must be released explicitly once no component uses it.
 * Shared resources are disposed once. Returns the number of resources released.
 */
export function disposeObject3D(root: Object3D): number {
  const seen = new Set<unknown>();
  let released = 0;
  root.traverse((object) => {
    const mesh = object as Partial<{ geometry: { dispose: () => void }; material: Material | Material[] }>;
    if (mesh.geometry && !seen.has(mesh.geometry)) {
      seen.add(mesh.geometry);
      mesh.geometry.dispose();
      released += 1;
    }
    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) released += disposeMaterial(material, seen);
    }
  });
  return released;
}
