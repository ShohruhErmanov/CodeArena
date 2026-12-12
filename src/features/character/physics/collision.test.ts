import { describe, expect, it } from "vitest";
import { boxCollider, groundHeightAt, raycastColliders, resolveCircle, type CollisionWorld } from "./collision";

const world: CollisionWorld = {
  colliders: [
    boxCollider("box", [0, 0], [4, 4], 10),
    { kind: "cylinder", id: "round", x: 20, z: 0, radius: 3, height: 8 },
  ],
  walkables: [{ x: 0, z: 30, radius: 5, height: 0.3 }],
  bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
};

describe("resolveCircle", () => {
  it("pushes a circle out of a box face", () => {
    const r = resolveCircle(world, 2.2, 0, 0.5, 0, 0.4);
    expect(r.collided).toBe(true);
    expect(r.x).toBeCloseTo(2.5);
  });

  it("leaves a circle that only touches nothing untouched", () => {
    const r = resolveCircle(world, 10, 10, 0.5, 0, 0.4);
    expect(r).toEqual({ x: 10, z: 10, collided: false });
  });

  it("pushes a circle out of a cylinder", () => {
    const r = resolveCircle(world, 17.8, 0, 0.5, 0, 0.4);
    expect(Math.hypot(r.x - 20, r.z)).toBeCloseTo(3.5);
  });

  it("ejects a centre that ended up inside a box through the nearest face", () => {
    const r = resolveCircle(world, 1.9, 0.2, 0.5, 0, 0.4);
    expect(r.x).toBeCloseTo(2.5);
  });
});

describe("groundHeightAt", () => {
  it("returns the deck height on a walkable disc and 0 elsewhere", () => {
    expect(groundHeightAt(world, 0, 30)).toBe(0.3);
    expect(groundHeightAt(world, 0, 40)).toBe(0);
  });
});

describe("raycastColliders", () => {
  it("finds the near face of a box", () => {
    expect(raycastColliders(world, [-10, 1, 0], [1, 0, 0], 50)).toBeCloseTo(8);
  });

  it("passes over a box shorter than the ray", () => {
    expect(raycastColliders(world, [-10, 12, 0], [1, 0, 0], 50)).toBe(50);
  });

  it("hits a cylinder side", () => {
    expect(raycastColliders(world, [30, 1, 0], [-1, 0, 0], 50)).toBeCloseTo(7);
  });
});
