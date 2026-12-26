import { BufferAttribute, BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute } from "three";
import { describe, expect, it } from "vitest";
import { floatsOf, ownIndex } from "./attributes";

const slowly = (a: BufferAttribute | InterleavedBufferAttribute, size: number) =>
  Float32Array.from({ length: a.count * size }, (_, i) => (i % size < a.itemSize ? a.getComponent(Math.floor(i / size), i % size) : 0));

describe("reading attributes in one go", () => {
  const numbers = [-32768, 32767, 0, 1200, -7, 9000, 31, -31];
  it.each([
    ["normalised shorts", new BufferAttribute(Int16Array.from(numbers), 4, true)],
    ["plain shorts", new BufferAttribute(Int16Array.from(numbers), 2)],
    ["normalised bytes", new BufferAttribute(Uint8Array.from([0, 255, 128, 3]), 2, true)],
    ["floats", new BufferAttribute(Float32Array.from([0.1, -2.5, 1e6, 4]), 2)],
    ["interleaved shorts", new InterleavedBufferAttribute(new InterleavedBuffer(Int16Array.from(numbers), 4), 3, 1, true)],
  ])("answers what three.js answers: %s", (_, attribute) => {
    for (const size of [2, 3]) expect(floatsOf(attribute, size)).toEqual(slowly(attribute, size));
  });

  it("copies the corners, or counts them where the file has none", () => {
    const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
    expect([...ownIndex(geometry).array]).toEqual([0, 1, 2]);
    geometry.setIndex([2, 1, 0]);
    const own = ownIndex(geometry);
    expect([...own.array]).toEqual([2, 1, 0]);
    expect(own.array).not.toBe(geometry.index!.array);
  });
});
