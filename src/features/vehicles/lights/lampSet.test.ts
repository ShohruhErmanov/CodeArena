import { describe, expect, it } from "vitest";
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, type Points } from "three";
import { VEHICLES } from "../config/vehicles";
import { createLevels } from "../state/lights";
import { LampSet } from "./lampSet";

function car() {
  const root = new Group();
  const sprung = new Group();
  root.add(sprung);
  const lens = new MeshStandardMaterial({ name: "lamp_tail" });
  const paint = new MeshStandardMaterial({ name: "body_palette" });
  const glass = new MeshStandardMaterial({ name: "glass_palette", transparent: true, opacity: 0.4 });
  const meshes = [lens, paint, glass].map((m) => new Mesh(new BoxGeometry(), m));
  sprung.add(...meshes);
  const lamps = new LampSet(root, sprung, VEHICLES.find((v) => v.code === "damas")!);
  return { root, lamps, lens, paint, glass, meshes, sprung, glow: (kind: string) => sprung.getObjectByName(`glow-${kind}`) as Points };
}

describe("lamps of a car", () => {
  it("lights copies of the lenses, never the materials of the shared file", () => {
    const { lamps, lens, paint, glass, meshes } = car();
    lamps.show({ ...createLevels(), brake: 1 }, 1);
    expect(meshes[0]!.material).not.toBe(lens);
    expect((meshes[0]!.material as MeshStandardMaterial).emissiveIntensity).toBeGreaterThan(1);
    expect(lens.emissive.getHex()).toBe(0);
    expect(meshes[1]!.material).not.toBe(paint);
    expect(meshes[2]!.material).toBe(glass);
  });

  it("draws a halo only while its lamps shine, and no headlight halo from the driver's seat", () => {
    const { root, lamps, glow, sprung } = car();
    lamps.show(createLevels(), 1);
    expect(["head", "tail", "brake", "reverse", "left", "right", "cabin"].filter((k) => glow(k).visible)).toEqual([]);
    expect(root.getObjectByName("headlight-beam")!.visible).toBe(false);
    expect(sprung.getObjectByName("headlight-beam")).toBeUndefined(); // it would dip into the road when the car brakes
    lamps.show({ ...createLevels(), head: 1, tail: 1 }, 1);
    expect(glow("head").visible && glow("tail").visible).toBe(true);
    lamps.show({ ...createLevels(), head: 1, tail: 1 }, 1, true);
    expect(glow("head").visible).toBe(false);
    expect(root.getObjectByName("headlight-beam")!.visible).toBe(true);
  });

  it("takes its parts away when the car leaves the scene", () => {
    const { lamps, sprung } = car();
    lamps.dispose();
    expect(sprung.children).toHaveLength(3);
  });
});
