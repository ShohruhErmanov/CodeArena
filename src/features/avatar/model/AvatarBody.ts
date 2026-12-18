import { BufferAttribute, BufferGeometry, Matrix4, Skeleton, SkinnedMesh, Vector3, type Group, type MeshStandardMaterial, type Object3D } from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

function skinnedMeshes(root: Object3D): SkinnedMesh[] {
  const found: SkinnedMesh[] = [];
  root.traverse((object) => {
    if ((object as SkinnedMesh).isSkinnedMesh) found.push(object as SkinnedMesh);
  });
  return found;
}

const point = new Vector3();

/**
 * Copies meshes that share a skeleton into one geometry. Each GLB mesh has its own position
 * quantisation, which the exporter hides in that mesh's inverse bind matrices, so positions are
 * first brought back to metres in the bind space of the target skeleton, and joints are matched by name.
 * UVs are left out: the avatar has no textures.
 */
export function mergeSkinned(meshes: readonly SkinnedMesh[], skeleton: Skeleton): BufferGeometry {
  let vertices = 0;
  let indices = 0;
  for (const { geometry } of meshes) {
    vertices += geometry.attributes.position!.count;
    indices += geometry.index!.count;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const color = new Uint8Array(vertices * 4).fill(255);
  const skinIndex = new Uint8Array(vertices * 4);
  const skinWeight = new Float32Array(vertices * 4);
  const index = new Uint32Array(indices);
  const jointOf = new Map(skeleton.bones.map((bone, i) => [bone.name, i]));

  let v = 0;
  let n = 0;
  for (const mesh of meshes) {
    const { geometry } = mesh;
    const source = geometry.attributes;
    const joints = mesh.skeleton.bones.map((bone) => {
      const joint = jointOf.get(bone.name);
      if (joint === undefined) throw new Error(`The avatar has no joint named ${bone.name}`);
      return joint;
    });
    const toBind = new Matrix4()
      .copy(skeleton.boneInverses[joints[0]!]!)
      .invert()
      .multiply(mesh.skeleton.boneInverses[0]!)
      .multiply(mesh.bindMatrix);
    const count = source.position!.count;
    for (let i = 0; i < count; i += 1) {
      point.fromBufferAttribute(source.position!, i).applyMatrix4(toBind).toArray(position, (v + i) * 3);
      point.fromBufferAttribute(source.normal!, i).normalize().toArray(normal, (v + i) * 3);
      for (let c = 0; c < 4; c += 1) {
        const at = (v + i) * 4 + c;
        if (source.color && c < source.color.itemSize) color[at] = Math.round(source.color.getComponent(i, c) * 255);
        skinIndex[at] = joints[source.skinIndex!.getComponent(i, c)]!;
        skinWeight[at] = source.skinWeight!.getComponent(i, c);
      }
    }
    const from = geometry.index!;
    for (let i = 0; i < from.count; i += 1) index[n + i] = from.getX(i) + v;
    v += count;
    n += from.count;
  }

  const merged = new BufferGeometry();
  merged.setAttribute("position", new BufferAttribute(position, 3));
  merged.setAttribute("normal", new BufferAttribute(normal, 3));
  merged.setAttribute("color", new BufferAttribute(color, 4, true));
  merged.setAttribute("skinIndex", new BufferAttribute(skinIndex, 4));
  merged.setAttribute("skinWeight", new BufferAttribute(skinWeight, 4));
  merged.setIndex(new BufferAttribute(index, 1));
  return merged;
}

/**
 * One avatar on screen: its own skeleton, its own material copies, and one mesh per material
 * whatever it is wearing, so a change of clothes does not change the number of draw calls.
 */
export class AvatarBody {
  readonly root: Group;
  /** By GLB material name (CA_Avatar_*). */
  readonly materials: ReadonlyMap<string, MeshStandardMaterial>;
  private readonly skeleton: Skeleton;
  private readonly worn = new Map<string, SkinnedMesh>();
  private look = "";

  constructor(
    base: Object3D,
    private readonly castShadow: boolean,
  ) {
    this.root = cloneSkinned(base) as Group;
    const meshes = skinnedMeshes(this.root);
    if (!meshes[0]) throw new Error("The avatar file has no skinned mesh");
    // The file stands in its rest pose, so a skeleton made from its bones has bind matrices in plain metres.
    this.root.updateMatrixWorld(true);
    this.skeleton = new Skeleton(meshes[0].skeleton.bones);
    const materials = new Map<string, MeshStandardMaterial>();
    for (const mesh of meshes) {
      const source = mesh.material as MeshStandardMaterial;
      if (!materials.has(source.name)) materials.set(source.name, source.clone());
      mesh.removeFromParent();
    }
    this.materials = materials;
  }

  /** Puts on exactly these modules, taken from the given GLB scenes (which are left as they are). */
  dress(modules: readonly string[], sources: readonly Object3D[]): void {
    const look = modules.join();
    if (look === this.look) return;
    const bySlot = new Map<string, SkinnedMesh[]>();
    for (const module of modules) {
      const node = sources.map((scene) => scene.getObjectByName(module)).find(Boolean);
      if (!node) throw new Error(`No avatar module named ${module}`);
      for (const mesh of skinnedMeshes(node)) {
        const slot = (mesh.material as MeshStandardMaterial).name;
        bySlot.set(slot, [...(bySlot.get(slot) ?? []), mesh]);
      }
    }
    const next = [...bySlot].map(([slot, meshes]) => [slot, mergeSkinned(meshes, this.skeleton)] as const);
    this.undress();
    for (const [slot, geometry] of next) {
      const material = this.materials.get(slot);
      if (!material) throw new Error(`No avatar material named ${slot}`);
      const mesh = new SkinnedMesh(geometry, material);
      mesh.name = slot;
      mesh.castShadow = this.castShadow;
      mesh.frustumCulled = false; // skinned bounds are bind-pose only; poses can leave them
      this.root.add(mesh);
      mesh.bind(this.skeleton, new Matrix4());
      this.worn.set(slot, mesh);
    }
    this.look = look;
  }

  recolor(colors: ReadonlyMap<string, string>, glowing: string): void {
    for (const [name, hex] of colors) {
      const material = this.materials.get(name);
      if (!material) continue;
      material.color.set(hex);
      if (name === glowing) material.emissive.set(hex);
    }
  }

  private undress(): void {
    for (const mesh of this.worn.values()) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    this.worn.clear();
    this.look = "";
  }

  /** Releases this avatar's GPU resources. It can be dressed again afterwards (StrictMode remounts). */
  dispose(): void {
    this.undress();
    this.skeleton.dispose();
    for (const material of this.materials.values()) material.dispose();
  }
}
