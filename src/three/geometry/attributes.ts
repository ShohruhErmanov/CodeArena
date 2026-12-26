import { BufferAttribute, type BufferGeometry, type InterleavedBufferAttribute, type TypedArray } from "three";

const LARGEST = new Map<unknown, number>([[Float32Array, 1], [Uint32Array, 4294967295], [Uint16Array, 65535], [Uint8Array, 255], [Uint8ClampedArray, 255], [Int32Array, 2147483647], [Int16Array, 32767], [Int8Array, 127]]);

/**
 * The first `size` numbers of every vertex as plain floats, without the quantisation of a compressed file: what
 * getX() and its neighbours answer, read in one go. A city start reads millions of them. Missing ones are 0.
 */
export function floatsOf(attribute: BufferAttribute | InterleavedBufferAttribute, size: number): Float32Array<ArrayBuffer> {
  const shared = "isInterleavedBufferAttribute" in attribute ? (attribute as InterleavedBufferAttribute) : null;
  const array: TypedArray = attribute.array as TypedArray;
  const stride = shared ? shared.data.stride : attribute.itemSize;
  const first = shared ? shared.offset : 0;
  const most = attribute.normalized ? LARGEST.get(array.constructor) : 1;
  if (most === undefined) throw new Error("Unknown component type");
  const { count } = attribute;
  const read = Math.min(size, attribute.itemSize);
  const values = new Float32Array(count * size);
  for (let i = 0, from = first, to = 0; i < count; i += 1, from += stride, to += size) {
    for (let k = 0; k < read; k += 1) {
      const value = array[from + k]!;
      values[to + k] = most === 1 ? value : Math.max(value / most, -1);
    }
  }
  return values;
}

/** The corners of a geometry's triangles in an array of their own; counted up where the file has none. */
export function ownIndex({ index, attributes }: BufferGeometry): BufferAttribute {
  if (index) return new BufferAttribute(index.array.slice(), 1);
  const corners = new Uint32Array(attributes.position!.count);
  for (let i = 0; i < corners.length; i += 1) corners[i] = i;
  return new BufferAttribute(corners, 1);
}
