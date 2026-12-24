import { Vector4 } from "three";
import { describe, expect, it } from "vitest";
import { COMPANY_INTERIORS } from "@/features/company-interiors/data/companies";
import { getBuilding } from "../../config/buildings";
import { coverRooms } from "./openRooms";

const covers = (box: Vector4, x: number, z: number) => x > box.x && x < box.y && z > box.z && z < box.w;

describe("rain and snow at the buildings with open rooms", () => {
  it.each(COMPANY_INTERIORS.map((c) => c.id))("keeps the rooms of %s dry, and not the street in front", (id) => {
    const { center: [x, z], size: [, d] } = getBuilding(id);
    const box = new Vector4();
    coverRooms(box, id);
    expect(covers(box, x, z)).toBe(true);
    expect(covers(box, x, z + d / 2 + 2)).toBe(false);
  });

  it("covers nothing while no rooms are loaded", () => {
    const box = new Vector4(-9, 9, -9, 9);
    coverRooms(box, null);
    expect(covers(box, 0, 0)).toBe(false);
  });
});
