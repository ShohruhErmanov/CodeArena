import { BoxGeometry, SphereGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { describe, expect, it } from "vitest";
import { QUALITY_PROFILES } from "@/features/world/config/quality";
import { farVersion, isFar, loadSimplifier } from "@/three/geometry/farVersion";

const simplifier = async () => {
  const loaded = await loadSimplifier();
  if (!loaded) throw new Error("the simplifier did not load");
  return loaded;
};

describe("far furniture", () => {
  it("keeps the surface with far fewer triangles and every attribute", async () => {
    const dense = new SphereGeometry(0.4, 48, 32);
    const far = farVersion(dense, await simplifier());
    if (typeof far === "string") throw new Error(`expected a simpler sphere, got ${far}`);
    expect(far.index!.count).toBeLessThan(dense.index!.count * 0.5);
    expect(Object.keys(far.attributes).sort()).toEqual(Object.keys(dense.attributes).sort());
    expect(far.getAttribute("position").count).toBeLessThan(dense.getAttribute("position").count);
    far.computeBoundingSphere();
    expect(far.boundingSphere!.radius).toBeCloseTo(0.4, 1);
    expect(Math.max(...far.index!.array)).toBeLessThan(far.getAttribute("position").count);
  });

  it("leaves out parts smaller than the error, keeps simple ones as they are", async () => {
    const s = await simplifier();
    expect(farVersion(new SphereGeometry(0.005, 8, 6), s)).toBe("none");
    expect(farVersion(new BoxGeometry(1, 0.7, 0.5), s)).toBe("same");
    // A big box with a tiny screw: the screw goes.
    const desk = mergeGeometries([new BoxGeometry(1.2, 0.04, 0.6), new SphereGeometry(0.004, 12, 8).translate(0.3, 0.03, 0)])!;
    const far = farVersion(desk, s);
    if (typeof far === "string") throw new Error(`expected the screw to go, got ${far}`);
    expect(far.index!.count).toBe(new BoxGeometry(1.2, 0.04, 0.6).index!.count);
  });

  it("switches at the profile's reach, with slack, and never on High", () => {
    const { low, medium, high } = QUALITY_PROFILES;
    expect(low.furnitureDetailReach).toBeLessThan(medium.furnitureDetailReach);
    expect(isFar(false, 100 ** 2, high.furnitureDetailReach)).toBe(false);
    expect(isFar(false, 5.9 ** 2, 6)).toBe(false);
    expect(isFar(false, 6.1 ** 2, 6)).toBe(true);
    expect(isFar(true, 5.8 ** 2, 6)).toBe(true);
    expect(isFar(true, 5.4 ** 2, 6)).toBe(false);
  });
});
