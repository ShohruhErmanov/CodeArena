import { BufferAttribute, BufferGeometry } from "three";

/** The part of meshoptimizer's simplifier the far versions need. */
export interface Simplifier {
  simplifyWithAttributes(
    indices: Uint32Array,
    positions: Float32Array,
    positionStride: number,
    attributes: Float32Array,
    attributeStride: number,
    weights: number[],
    lock: Uint8Array | null,
    targetIndexCount: number,
    targetError: number,
    flags?: ("ErrorAbsolute" | "Prune" | "Permissive")[],
  ): [Uint32Array, number];
  compactMesh(indices: Uint32Array): [Uint32Array, number];
}

/**
 * How far a far version may differ from the near one, metres. Small parts (screws, keys, cable ends) go, edges close by
 * are joined. Three centimetres is a few pixels at the distances the quality profiles switch at, and less as it recedes.
 */
export const LOD_ERROR = 0.03;
/** A far version that keeps more than this share of the triangles is not worth the memory: the part stays as it is. */
const WORTH = 0.8;
/**
 * How much a turned surface counts against the error. Without it the simplifier folds thin panels (screens, desk
 * dividers) into shards that face the wrong way; with it they keep their faces.
 */
const NORMAL_WEIGHT = 0.25;

export interface FarOptions {
  /** Metres; default LOD_ERROR. */
  error?: number;
  /** How much a turned surface counts; default NORMAL_WEIGHT. */
  normalWeight?: number;
  /**
   * How much a shifted texture counts against the error; 0 (the default) for surfaces without a picture, such as the
   * furniture's. A textured model (a car) needs it, or its picture smears across the seams.
   */
  uvWeight?: number;
}

let loading: Promise<Simplifier | null> | null = null;

/** Loaded the first time a far version is needed, once. Null where WebAssembly is missing: everything then stays detailed. */
export function loadSimplifier(): Promise<Simplifier | null> {
  loading ??= import("meshoptimizer/simplifier")
    .then(async ({ MeshoptSimplifier }) => {
      if (!MeshoptSimplifier.supported) return null;
      await MeshoptSimplifier.ready;
      return MeshoptSimplifier as Simplifier;
    })
    .catch(() => null);
  return loading;
}

/**
 * The far version of one part: the same surface with fewer triangles, its vertices compacted. "same" when simplifying
 * would not save enough, "none" when the whole part is smaller than the error and may simply not be drawn.
 */
export function farVersion(geometry: BufferGeometry, simplifier: Simplifier, { error = LOD_ERROR, normalWeight = NORMAL_WEIGHT, uvWeight = 0 }: FarOptions = {}): BufferGeometry | "same" | "none" {
  const index = geometry.index;
  if (!index) return "same";
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = uvWeight > 0 ? geometry.getAttribute("uv") : undefined;
  const stride = uv ? 5 : 3;
  const positions = new Float32Array(position.count * 3);
  const attributes = new Float32Array(position.count * stride);
  for (let i = 0; i < position.count; i += 1) {
    positions.set([position.getX(i), position.getY(i), position.getZ(i)], i * 3);
    attributes.set([normal.getX(i), normal.getY(i), normal.getZ(i)], i * stride);
    if (uv) attributes.set([uv.getX(i), uv.getY(i)], i * stride + 3);
  }
  const weights = [normalWeight, normalWeight, normalWeight, ...(uv ? [uvWeight, uvWeight] : [])];
  const [kept] = simplifier.simplifyWithAttributes(Uint32Array.from(index.array), positions, 3, attributes, stride, weights, null, 0, error, ["ErrorAbsolute", "Prune", "Permissive"]);
  if (kept.length === 0) return "none";
  if (kept.length > index.count * WORTH) return "same";
  const [remap, unique] = simplifier.compactMesh(kept);
  const far = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const size = attribute.itemSize;
    const values = new Float32Array(unique * size);
    for (let i = 0; i < remap.length; i += 1) {
      const to = remap[i]!;
      if (to === 0xffffffff) continue; // a vertex no triangle uses any more
      for (let k = 0; k < size; k += 1) values[to * size + k] = attribute.getComponent(i, k);
    }
    far.setAttribute(name, new BufferAttribute(values, size, attribute.normalized));
  }
  far.setIndex(new BufferAttribute(kept, 1));
  return far;
}

/** Near or far, with a little slack so that a piece on the line does not flicker as the camera sways. */
export function isFar(wasFar: boolean, distanceSq: number, reach: number): boolean {
  if (!Number.isFinite(reach)) return false;
  const edge = wasFar ? reach - 0.5 : reach;
  return distanceSq > edge * edge;
}
