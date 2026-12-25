import { describe, expect, it } from "vitest";
import { stepSectors, type Sector } from "./sectors";

const sector = (id: string, x: number): Sector => ({ id, minX: x, maxX: x + 10, minZ: 0, maxZ: 10, buildings: [], props: [] });
const sectors = [sector("far", 300), sector("near", 0), sector("middle", 100), sector("behind", -500)];

describe("squares of the open world", () => {
  it("come one at a time, the nearest first, and go at once", () => {
    const wanted = new Set(["far", "near", "middle"]);
    let loaded: ReadonlySet<string> = new Set(["behind"]);
    const seen: string[][] = [];
    while (loaded !== wanted) {
      loaded = stepSectors(sectors, loaded, wanted, 5, 5);
      seen.push([...loaded]);
    }
    expect(seen).toEqual([["near"], ["near", "middle"], ["far", "near", "middle"]]);
  });

  it("needs no extra step when nothing comes", () => {
    const wanted = new Set(["near"]);
    expect(stepSectors(sectors, new Set(["near", "far"]), wanted, 0, 0)).toBe(wanted);
  });
});
