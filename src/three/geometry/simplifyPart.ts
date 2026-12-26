/** The simplifier on plain arrays, without three.js, so that a worker can run it. */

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

/** One mesh: `position` and `normal`, and whatever else its vertices carry, as plain floats. */
export interface PlainPart {
  index: Uint32Array;
  attributes: Record<string, { values: Float32Array; size: number }>;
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
 * The same surface with fewer triangles, its vertices compacted. "same" when simplifying would not save enough, "none"
 * when the whole part is smaller than the error and may simply not be drawn.
 */
export function simplifyPart({ index, attributes }: PlainPart, simplifier: Simplifier, { error = LOD_ERROR, normalWeight = NORMAL_WEIGHT, uvWeight = 0 }: FarOptions = {}): PlainPart | "same" | "none" {
  const positions = attributes.position!.values;
  const normals = attributes.normal!.values;
  const uv = uvWeight > 0 ? attributes.uv?.values : undefined;
  const stride = uv ? 5 : 3;
  const count = positions.length / 3;
  let compared = normals;
  if (uv) {
    compared = new Float32Array(count * stride);
    for (let i = 0; i < count; i += 1) {
      for (let k = 0; k < 3; k += 1) compared[i * stride + k] = normals[i * 3 + k]!;
      for (let k = 0; k < 2; k += 1) compared[i * stride + 3 + k] = uv[i * 2 + k]!;
    }
  }
  const weights = [normalWeight, normalWeight, normalWeight, ...(uv ? [uvWeight, uvWeight] : [])];
  const [kept] = simplifier.simplifyWithAttributes(index, positions, 3, compared, stride, weights, null, 0, error, ["ErrorAbsolute", "Prune", "Permissive"]);
  if (kept.length === 0) return "none";
  if (kept.length > index.length * WORTH) return "same";
  const [remap, unique] = simplifier.compactMesh(kept);
  const far: PlainPart = { index: kept, attributes: {} };
  for (const [name, { values, size }] of Object.entries(attributes)) {
    const compact = new Float32Array(unique * size);
    for (let i = 0; i < remap.length; i += 1) {
      const to = remap[i]!;
      if (to === 0xffffffff) continue; // a vertex no triangle uses any more
      for (let k = 0; k < size; k += 1) compact[to * size + k] = values[i * size + k]!;
    }
    far.attributes[name] = { values: compact, size };
  }
  return far;
}
