import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, Vector3, type Material, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { farVersion, isFar, type Simplifier } from "@/three/geometry/farVersion";

/**
 * Simplified harder than furniture (5 cm: a far car is 12 m away or more). The texture place counts heavily: the paint
 * comes from one baked picture, and a collapse that shifts it pulls other parts of the picture onto the body as white
 * flecks (seen on the Gentra at weight 1; gone at 30 and above).
 */
const FAR = { error: 0.05, normalWeight: 0.5, uvWeight: 30 };
const where = new Vector3();

/** Position, normal and (if any) texture place of one mesh, as plain floats, moved into `to`'s frame. */
function bake(mesh: Mesh, to: Matrix4): BufferGeometry {
  const source = mesh.geometry;
  const geometry = new BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) {
    const attribute = source.getAttribute(name);
    if (!attribute) continue;
    // getComponent undoes the quantisation of the compressed file, as the graphics card would.
    const values = new Float32Array(attribute.count * size);
    for (let i = 0; i < attribute.count; i += 1) for (let k = 0; k < size; k += 1) values[i * size + k] = attribute.getComponent(i, k);
    geometry.setAttribute(name, new BufferAttribute(values, size));
  }
  const count = geometry.getAttribute("position").count;
  geometry.setIndex(source.index ? Array.from(source.index.array) : Array.from({ length: count }, (_, i) => i));
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  return geometry.applyMatrix4(new Matrix4().multiplyMatrices(to, mesh.matrixWorld));
}

/**
 * A parked car seen from afar: the whole model as it stands, one simplified mesh per material, in the car's own frame.
 * The moving parts (door, wheels, steering wheel) are frozen into it, so it is drawn only while nobody uses the car.
 */
export class FarCar {
  readonly group = new Group();
  private readonly detailed: Object3D[];
  private far = false;

  constructor(private readonly root: Object3D, simplifier: Simplifier) {
    this.detailed = [...root.children];
    root.updateWorldMatrix(true, true);
    const toRoot = root.matrixWorld.clone().invert();
    const parts = new Map<string, { material: Material; geometries: BufferGeometry[] }>();
    root.traverse((object) => {
      if (!(object instanceof Mesh) || Array.isArray(object.material) || !object.visible) return;
      const material = object.material as Material;
      const geometry = bake(object, toRoot);
      // Meshes are joined only with others of the same material and the same attributes.
      const key = `${material.uuid}:${Object.keys(geometry.attributes).sort().join()}`;
      const entry = parts.get(key) ?? { material, geometries: [] };
      entry.geometries.push(geometry);
      parts.set(key, entry);
    });
    for (const { material, geometries } of parts.values()) {
      const merged = mergeGeometries(geometries);
      geometries.forEach((g) => g.dispose());
      if (!merged) continue;
      const far = farVersion(merged, simplifier, FAR);
      if (far === "none") {
        merged.dispose();
        continue;
      }
      if (far !== "same") merged.dispose();
      const mesh = new Mesh(far === "same" ? merged : far, material);
      mesh.name = `far-${material.name}`;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    this.group.name = "far-car";
    this.group.visible = false;
    root.add(this.group);
  }

  /** Drawn far away (beyond `reach` from the camera, metres) unless somebody is in the car or at its door. */
  update(camera: Vector3, reach: number, inUse: boolean): void {
    const far = !inUse && isFar(this.far, this.root.getWorldPosition(where).distanceToSquared(camera), reach);
    if (far === this.far) return;
    this.far = far;
    this.show(far);
  }

  /** Triangles of the far version, for the tests and the measurements. */
  triangles(): number {
    return this.group.children.reduce((total, mesh) => total + (mesh as Mesh).geometry.index!.count / 3, 0);
  }

  dispose(): void {
    this.show(false);
    this.group.removeFromParent();
    for (const mesh of this.group.children) (mesh as Mesh).geometry.dispose();
  }

  private show(far: boolean): void {
    this.group.visible = far;
    for (const part of this.detailed) part.visible = !far;
  }
}
