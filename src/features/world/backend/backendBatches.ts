import { BufferAttribute, BufferGeometry, Color, Matrix3, Matrix4, Mesh, Quaternion, Vector3, type Material, type Object3D } from "three";
import { scaleOf, type Accent, type BackendPiece, type BackendPlacement } from "../config/backendDistrict";

/** The three shared materials of backend-district.glb (scripts/assets/build-backend-district.mjs). */
export type BackendSurface = "BK_Body" | "BK_Glass" | "BK_Glow";
export type BackendMaterials = Record<BackendSurface, Material>;
const SURFACES: readonly BackendSurface[] = ["BK_Body", "BK_Glass", "BK_Glow"];

/** Window tint and trim light per accent, and the warm bulbs of the lamps: baked into the vertex colours. */
const GLASS: Record<Accent, Color> = { node: new Color("#3e8a4c"), express: new Color("#9a4f78"), blue: new Color("#46658a") };
const GLOW: Record<Accent | "lamp", Color> = {
  node: new Color("#7fd65a").multiplyScalar(1.6),
  express: new Color("#ff9ecb").multiplyScalar(1.3),
  blue: new Color("#3d8bff").multiplyScalar(1.4),
  lamp: new Color("#ffe1ad").multiplyScalar(1.5),
};

function tintOf(surface: BackendSurface, placement: BackendPlacement): Color | null {
  if (surface === "BK_Glass") return GLASS[placement.accent ?? "blue"];
  if (surface === "BK_Glow") return placement.piece === "streetlight-double" ? GLOW.lamp : GLOW[placement.accent ?? "blue"];
  return placement.tint ? new Color(placement.tint) : null;
}

const isSurface = (name: string): name is BackendSurface => (SURFACES as readonly string[]).includes(name);

interface Part {
  geometry: BufferGeometry;
  /** From the mesh to its piece's origin, including the dequantisation transform on the piece node. */
  local: Matrix4;
  surface: BackendSurface;
}

/** The meshes of one piece in the file, with the shared surface each one uses. */
function partsOf(scene: Object3D, piece: BackendPiece): Part[] {
  const node = scene.getObjectByName(piece);
  if (!node) throw new Error(`backend-district.glb: missing piece ${piece}`);
  node.updateWorldMatrix(true, true);
  // Measured from the piece's parent: the piece node itself carries the dequantisation transform meshopt adds.
  const toPiece = (node.parent?.matrixWorld.clone() ?? new Matrix4()).invert();
  const parts: Part[] = [];
  node.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const name = Array.isArray(object.material) ? "" : (object.material as Material).name;
    if (!isSurface(name)) throw new Error(`backend-district.glb: ${piece} uses unknown material "${name}"`);
    parts.push({ geometry: object.geometry as BufferGeometry, local: toPiece.clone().multiply(object.matrixWorld), surface: name });
  });
  return parts;
}

const UP = new Vector3(0, 1, 0);

/** World matrix of a placement: standing on its base, turned in quarter turns, scaled to its height. */
export function matrixOf(placement: BackendPlacement, target = new Matrix4()): Matrix4 {
  const s = scaleOf(placement);
  return target.compose(
    new Vector3(placement.x, placement.y ?? 0, placement.z),
    new Quaternion().setFromAxisAngle(UP, ((placement.quarterTurns ?? 0) * Math.PI) / 2),
    new Vector3(s, s, s),
  );
}

/** Growing float buffers for one surface's merged geometry. */
class Builder {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly color: number[] = [];
  readonly index: number[] = [];

  add(part: Part, world: Matrix4, tint: Color | null): void {
    const { geometry } = part;
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const color = geometry.getAttribute("color");
    const normalMatrix = new Matrix3().getNormalMatrix(world);
    const base = this.position.length / 3;
    const v = new Vector3();
    for (let i = 0; i < position.count; i += 1) {
      v.fromBufferAttribute(position, i).applyMatrix4(world);
      this.position.push(v.x, v.y, v.z);
      if (normal) v.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize();
      else v.set(0, 1, 0);
      this.normal.push(v.x, v.y, v.z);
      // Only the body carries colours of its own; there the tint is multiplied in, elsewhere it is the colour.
      const [r, g, b] = color ? [color.getX(i), color.getY(i), color.getZ(i)] : [1, 1, 1];
      this.color.push(r * (tint?.r ?? 1), g * (tint?.g ?? 1), b * (tint?.b ?? 1));
    }
    const index = geometry.getIndex();
    if (index) for (let i = 0; i < index.count; i += 1) this.index.push(base + index.getX(i));
    else for (let i = 0; i < position.count; i += 1) this.index.push(base + i);
  }

  build(): BufferGeometry | null {
    if (this.index.length === 0) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.position), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(this.normal), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.color), 3));
    geometry.setIndex(new BufferAttribute(new Uint32Array(this.index), 1));
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return geometry;
  }
}

export interface BackendBatches {
  meshes: Mesh[];
  dispose: () => void;
}

/**
 * Everything placed, merged into one mesh per surface: the layout never moves, so a group of buildings or of
 * furniture costs three draw calls however many pieces it has. Windows and lights carry their tint as vertex colour.
 */
export function buildBackendBatches(scene: Object3D, placements: readonly BackendPlacement[], materials: BackendMaterials, name: string): BackendBatches {
  const builders = new Map(SURFACES.map((surface) => [surface, new Builder()]));
  const parts = new Map<BackendPiece, Part[]>();
  const world = new Matrix4();
  const placed = new Matrix4();
  for (const placement of placements) {
    if (!parts.has(placement.piece)) parts.set(placement.piece, partsOf(scene, placement.piece));
    matrixOf(placement, placed);
    for (const part of parts.get(placement.piece)!) builders.get(part.surface)!.add(part, world.multiplyMatrices(placed, part.local), tintOf(part.surface, placement));
  }
  const meshes: Mesh[] = [];
  for (const surface of SURFACES) {
    const geometry = builders.get(surface)!.build();
    if (!geometry) continue;
    const mesh = new Mesh(geometry, materials[surface]);
    mesh.name = `${name}-${surface}`;
    mesh.receiveShadow = surface === "BK_Body";
    mesh.matrixAutoUpdate = false;
    meshes.push(mesh);
  }
  return {
    meshes,
    dispose: () => {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
    },
  };
}
