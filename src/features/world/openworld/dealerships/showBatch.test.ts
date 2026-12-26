import { BoxGeometry, BufferAttribute, Group, Mesh, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import { buildShow, showCars } from "./showBatch";
import type { ShowItem } from "./site";

function model() {
  const scene = new Group();
  for (const name of ["bmw-m2__paint", "bmw-m2-lite__paint", "bmw-m2__window", "bmw-m2-lite__window"]) {
    const geometry = new BoxGeometry();
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(24 * 4).fill(1), 4));
    const mesh = new Mesh(geometry, new MeshStandardMaterial());
    mesh.name = name;
    scene.add(mesh);
  }
  return scene;
}
const at = (x: number, paint: string): ShowItem => ({ piece: "bmw-m2", x, y: 0, z: 0, yaw: 0, scale: 1, paint });
const reach = { reach: 100, detail: 14 };

describe("cars on show", () => {
  const show = () => buildShow(model(), [at(0, "#ff0000"), at(50, "#0000ff")], { castShadow: false });
  const counts = (s: ReturnType<typeof show>) => [s.cars[0]!.full, s.cars[0]!.lite].map((list) => list.map((m) => (m.visible ? m.count : 0)));

  it("are drawn once each: in full near the eye, of few triangles further away", () => {
    const s = show();
    showCars(s, { x: 2, z: 0 }, 20, reach);
    expect(counts(s)).toEqual([[1, 1], [1, 1]]);
    showCars(s, { x: 25, z: 0 }, 20, reach);
    expect(counts(s)).toEqual([[0, 0], [2, 2]]);
  });
  it("keep their own paint when they change sides", () => {
    const s = show();
    showCars(s, { x: 50, z: 0 }, 20, reach);
    const [full, lite] = [s.cars[0]!.full[0]!, s.cars[0]!.lite[0]!];
    expect([full.instanceColor!.getX(0), full.instanceColor!.getZ(0)]).toEqual([0, 1]);
    expect([lite.instanceColor!.getX(0), lite.instanceColor!.getZ(0)]).toEqual([1, 0]);
  });
  it("vanish out of reach, and stay simple on the lowest tier", () => {
    const s = show();
    showCars(s, { x: 0, z: 0 }, 101, reach);
    expect(counts(s)).toEqual([[0, 0], [0, 0]]);
    showCars(s, { x: 0, z: 0 }, 5, { reach: 90, detail: 0 });
    expect(counts(s)).toEqual([[0, 0], [2, 2]]);
  });
});
