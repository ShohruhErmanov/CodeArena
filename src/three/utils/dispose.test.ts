import { describe, expect, it, vi } from "vitest";
import { BoxGeometry, DataTexture, Group, Mesh, MeshStandardMaterial } from "three";
import { disposeObject3D } from "./dispose";

describe("disposeObject3D", () => {
  it("disposes geometries, materials and their textures across the tree", () => {
    const geometry = new BoxGeometry();
    const texture = new DataTexture(new Uint8Array(4), 1, 1);
    const material = new MeshStandardMaterial({ map: texture });
    const root = new Group();
    const child = new Group();
    child.add(new Mesh(geometry, material));
    root.add(child);

    const spies = [vi.spyOn(geometry, "dispose"), vi.spyOn(material, "dispose"), vi.spyOn(texture, "dispose")];
    expect(disposeObject3D(root)).toBe(3);
    for (const spy of spies) expect(spy).toHaveBeenCalledOnce();
  });

  it("disposes shared resources only once", () => {
    const geometry = new BoxGeometry();
    const material = new MeshStandardMaterial();
    const root = new Group();
    root.add(new Mesh(geometry, material), new Mesh(geometry, material));
    const geometrySpy = vi.spyOn(geometry, "dispose");
    const materialSpy = vi.spyOn(material, "dispose");

    expect(disposeObject3D(root)).toBe(2);
    expect(geometrySpy).toHaveBeenCalledOnce();
    expect(materialSpy).toHaveBeenCalledOnce();
  });

  it("handles multi-material meshes", () => {
    const materials = [new MeshStandardMaterial(), new MeshStandardMaterial()];
    const root = new Mesh(new BoxGeometry(), materials);
    expect(disposeObject3D(root)).toBe(3);
  });
});
