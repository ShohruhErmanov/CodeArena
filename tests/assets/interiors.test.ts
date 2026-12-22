import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { BatchedMesh} from "three";
import { Box3, Mesh, Texture, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { BUILDINGS } from "../../src/features/world/config/buildings";
import { COMPANY_INTERIORS } from "../../src/features/company-interiors/data/companies";
import { InteriorView } from "../../src/features/company-interiors/systems/interiorView";
import { createSession } from "../../src/features/company-interiors/systems/interiorState";
import { createStaff } from "../../src/features/company-interiors/systems/staff";
import { bakePoses } from "../../src/features/world/people/poses";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";
import { isLibraryMaterial, MaterialLibrary } from "../../src/three/materials/materialLibrary";
import { parseGlb } from "./glb";

const publicFile = (file: string) => path.resolve(import.meta.dirname, "../../public", file);
const load = (id: keyof typeof MODEL_ASSETS) => parseGlb(publicFile(MODEL_ASSETS[id].path));
const meshesOf = (root: Object3D) => {
  const found: Mesh[] = [];
  root.traverse((o) => void (o instanceof Mesh && found.push(o)));
  return found;
};
const library = () => new MaterialLibrary(null);

describe("interior models", () => {
  it("have every piece the layouts use, made of library materials with baked occlusion", async () => {
    const kit = (await load("officeKit")).scene;
    const used = new Set(COMPANY_INTERIORS.flatMap((c) => c.layout.items.map((i) => i.piece)));
    for (const piece of [...used, "entrance-leaf", "room-leaf", "lift-door", "lift-cab", "coffee-cup"]) expect(kit.getObjectByName(piece), piece).toBeDefined();
    for (const mesh of meshesOf(kit)) {
      expect(isLibraryMaterial((mesh.material as { name: string }).name), mesh.name).toBe(true);
      expect(mesh.geometry.getAttribute("color"), mesh.name).toBeDefined();
    }
  });

  it("carry a second set of coordinates for the baked light, inside the map", async () => {
    for (const company of COMPANY_INTERIORS) {
      const rooms = (await load(company.model)).scene;
      for (const mesh of meshesOf(rooms.getObjectByName("shell")!)) {
        const uv = mesh.geometry.getAttribute("uv1");
        for (let i = 0; i < uv.count; i += 1) {
          expect(uv.getX(i)).toBeGreaterThanOrEqual(-1e-3);
          expect(uv.getX(i)).toBeLessThanOrEqual(1.001);
        }
      }
      expect(statSync(publicFile(company.lightmap.path)).size).toBeLessThan(400_000);
      expect(statSync(publicFile(company.lightmap.pathLow)).size).toBeLessThan(120_000);
      expect(readFileSync(publicFile(company.lightmap.path)).toString("latin1", 8, 12)).toBe("WEBP");
    }
  });

  it("stay inside their building", async () => {
    for (const company of COMPANY_INTERIORS) {
      const box = new Box3().setFromObject((await load(company.model)).scene);
      expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThan(7.6);
      expect(box.min.y).toBeGreaterThan(0.3);
    }
  });

  it("are drawn in few batches, move their doors and let everything go", async () => {
    const kit = (await load("officeKit")).scene;
    for (const company of COMPANY_INTERIORS) {
      const session = createSession(company.id)!;
      const view = new InteriorView(session, (await load(company.model)).scene, kit, library(), { texture: new Texture(), scale: 1 });
      expect(view.group.children.length).toBeLessThanOrEqual(26);
      const center = BUILDINGS.find((b) => b.id === company.id)!.center;
      expect([view.group.position.x, view.group.position.z]).toEqual([...center]);
      view.showFloors(["lobby"]);
      session.entrance.east.amount = -1;
      view.update();
      let disposed = 0;
      const geometries = view.group.children.map((c) => (c as Mesh | BatchedMesh).geometry);
      for (const g of geometries) g.addEventListener("dispose", () => (disposed += 1));
      view.dispose();
      expect(disposed).toBe(geometries.length);
    }
  });
});

describe("virtual staff", () => {
  it("sit or stand where the layout says, in the world", () => {
    for (const company of COMPANY_INTERIORS) {
      const session = createSession(company.id)!;
      const people = createStaff(session);
      expect(people).toHaveLength(company.layout.staff.length);
      people.forEach((p, i) => {
        const spec = company.layout.staff[i]!;
        expect([p.x - session.plan.origin[0], p.z - session.plan.origin[1]]).toEqual([expect.closeTo(spec.at[0], 6), expect.closeTo(spec.at[1], 6)]);
        expect(p.seated).toBe(spec.pose === "sit");
      });
    }
  });

  it("get a seated pose only when asked for", async () => {
    const { scene, animations } = await load("cityPeople");
    const plain = bakePoses(scene, animations);
    const seated = bakePoses(scene, animations, true);
    for (const rig of Object.keys(plain.clips) as (keyof typeof plain.clips)[]) {
      expect(plain.clips[rig].Sit).toBeUndefined();
      expect(seated.clips[rig].Sit?.frames).toBeGreaterThan(30);
    }
    const data = seated.texture.image.data as unknown as Uint16Array;
    expect(data.every((v) => (v & 0x7c00) !== 0x7c00)).toBe(true); // no NaN or infinity
  });
});
