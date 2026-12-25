import { Color, Mesh, MeshStandardMaterial, type Material, type Object3D } from "three";
import { PAINTS, type Paint } from "./paints";

/** The body colour of every car the dealerships sell (scripts/assets/build-owned-cars.mjs). */
const PAINT_MATERIAL = "CA_Car_paint";

/**
 * Gives a car of its own another colour and returns the way back. The model's file is shared by all who draw it, so the
 * paint is copied, never changed.
 */
export function paintModel(model: Object3D, paint: string | null): () => void {
  const hex = paint && paint in PAINTS ? PAINTS[paint as Paint] : null;
  if (!hex) return () => undefined;
  const color = new Color(hex);
  const copies = new Map<Material, Material>();
  const before: [Mesh, Mesh["material"]][] = [];
  const painted = (material: Material): Material => {
    if (material.name !== PAINT_MATERIAL || !(material instanceof MeshStandardMaterial)) return material;
    let copy = copies.get(material);
    if (!copy) {
      const next = material.clone();
      next.color.copy(color);
      // The colour it was sold in is in its vertices.
      next.vertexColors = false;
      copies.set(material, (copy = next));
    }
    return copy;
  };
  model.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const { material } = o as Mesh;
    const next = Array.isArray(material) ? material.map(painted) : painted(material);
    before.push([o, material]);
    o.material = next;
  });
  return () => {
    for (const [mesh, material] of before) mesh.material = material;
    for (const copy of copies.values()) copy.dispose();
  };
}
