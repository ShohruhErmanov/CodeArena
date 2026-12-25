import { BoxGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { QUALITY_PROFILES } from "@/features/world/config/quality";
import { farVersion, loadSimplifier } from "@/three/geometry/farVersion";
import { FarCar, type Simplify } from "./farCar";

/** What the worker does in the app. */
const simplify: Simplify = async (geometry, options) => farVersion(geometry, (await loadSimplifier())!, options);

/** A toy car: a dense painted body and four wheels of another material, two of them in groups as the rig puts them. */
function toyCar() {
  const paint = new MeshStandardMaterial({ name: "paint" });
  const tyre = new MeshStandardMaterial({ name: "tyre" });
  const root = new Group();
  const body = new Mesh(new SphereGeometry(1, 64, 32).scale(2, 0.6, 1), paint);
  body.position.y = 0.8;
  root.add(body);
  for (const [x, z] of [[-1.3, -0.8], [1.3, -0.8], [-1.3, 0.8], [1.3, 0.8]] as const) {
    const steer = new Group();
    steer.position.set(x, 0.35, z);
    steer.add(new Mesh(new BoxGeometry(0.2, 0.7, 0.7), tyre));
    root.add(steer);
  }
  root.position.set(40, 0, -10);
  root.rotation.y = 0.7;
  return { root, body };
}

describe("far car", () => {
  it("is one simpler mesh per material, in the car's own frame", async () => {
    const { root, body } = toyCar();
    const far = await FarCar.make(root, simplify);
    expect(far.group.children.map((m) => m.name).sort()).toEqual(["far-paint", "far-tyre"]);
    expect(far.triangles()).toBeLessThan((body.geometry.index!.count / 3) * 0.6);
    const tyres = far.group.children.find((m) => m.name === "far-tyre") as Mesh;
    tyres.geometry.computeBoundingBox();
    // The wheels stand where they stood, relative to the car, not to the world.
    expect(tyres.geometry.boundingBox!.min.x).toBeCloseTo(-1.4, 5);
    expect(tyres.geometry.boundingBox!.max.y).toBeCloseTo(0.7, 5);
    expect(far.group.parent).toBe(root);
  });

  it("shows only when the car is parked and far, and gives the detailed parts back", async () => {
    const { root, body } = toyCar();
    const far = await FarCar.make(root, simplify);
    const reach = QUALITY_PROFILES.low.carDetailReach;
    const near = new Vector3(40, 1.6, -10 + reach - 2);
    const away = new Vector3(40, 1.6, -10 + reach + 2);

    far.update(near, reach, false);
    expect([far.group.visible, body.visible]).toEqual([false, true]);
    far.update(away, reach, false);
    expect([far.group.visible, body.visible]).toEqual([true, false]);
    far.update(away, reach, true); // someone gets in: the moving parts are needed
    expect([far.group.visible, body.visible]).toEqual([false, true]);
    far.update(away, QUALITY_PROFILES.high.carDetailReach, false);
    expect(far.group.visible).toBe(false);

    far.update(away, reach, false);
    far.dispose();
    expect([far.group.parent, body.visible]).toEqual([null, true]);
  });

  it("are used on every tier, further out the better the tier", () => {
    expect(Number.isFinite(QUALITY_PROFILES.low.carDetailReach)).toBe(true);
    expect(QUALITY_PROFILES.medium.carDetailReach).toBeGreaterThan(QUALITY_PROFILES.low.carDetailReach);
    expect(QUALITY_PROFILES.high.carDetailReach).toBeGreaterThan(QUALITY_PROFILES.medium.carDetailReach);
    expect(Number.isFinite(QUALITY_PROFILES.high.carDetailReach)).toBe(true);
  });
});
