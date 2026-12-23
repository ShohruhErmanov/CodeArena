import { describe, expect, it } from "vitest";
import { LOCATIONS } from "@/features/locations/registry/locations";
import { DISTRICT_ORDER, DISTRICTS } from "../../config/districts";
import { surfaceAt } from "../../config/streets";
import { buildCollisionWorld, CITY_PROPS, cityBlocksFor, SEASONAL } from "../../config/worldLayout";
import { festiveFlakes, festiveStrings, STRING_HEIGHT } from "./festiveLights";
import { FESTIVE_FOOT, TRUNK, type Spot } from "./layout";

const arrivals = DISTRICT_ORDER.map((id) => DISTRICTS[id].navigation.entryPoint);
const strings = festiveStrings(CITY_PROPS, cityBlocksFor(Infinity), arrivals);
const flakes = festiveFlakes(CITY_PROPS);
/** What stands on the ground, with the room it takes up. */
const standing: [string, readonly Spot[], number][] = [
  ["trees", SEASONAL.trees, 1.2],
  ["bushes", SEASONAL.bushes, 0.8],
  ["snowmen", SEASONAL.snowmen, 0.6],
  ["New Year trees", SEASONAL.festiveTrees, 1.8],
  ["presents", SEASONAL.presents, 0.3],
  ["flowers", SEASONAL.flowers, 0.05],
];

describe.each(standing)("%s", (_, spots, room) => {
  it("exist, and stand on lawns: never on a road, pavement or the plaza", () => {
    expect(spots.length).toBeGreaterThan(0);
    for (const { x, z } of spots) {
      for (let k = 0; k < 8; k += 1) {
        const angle = (k * Math.PI) / 4;
        expect(surfaceAt(x + Math.sin(angle) * room, z + Math.cos(angle) * room), `${x}, ${z}`).toBeNull();
      }
    }
  });

  it("keep every entrance and arrival point free", () => {
    for (const { x, z } of spots) {
      for (const { id, point } of LOCATIONS) expect(Math.hypot(x - point[0], z - point[1]), id).toBeGreaterThan(4 + room);
      for (const point of arrivals) expect(Math.hypot(x - point[0], z - point[1])).toBeGreaterThan(3 + room);
    }
  });
});

describe("New Year lights", () => {
  it("greets a player at most arrival points with a decorated tree in sight", () => {
    const greeted = arrivals.filter(([x, z]) => SEASONAL.festiveTrees.some((t) => Math.hypot(t.x - x, t.z - z) < 36));
    expect(greeted.length).toBeGreaterThanOrEqual(DISTRICT_ORDER.length - 1);
  });

  it("hangs above every head", () => {
    expect(strings.length).toBeGreaterThan(20);
    // The model sags by a fifth of its size.
    for (const { y } of strings) expect(y - 0.9).toBeGreaterThan(2);
    expect(STRING_HEIGHT).toBeGreaterThan(3);
    expect(flakes.length).toBeGreaterThan(5);
    for (const { y } of flakes) expect(y - 0.6).toBeGreaterThan(2.5);
  });
});

describe("collision with what the seasons plant", () => {
  const ids = (newYear: boolean) => buildCollisionWorld(Infinity, newYear).colliders.map((c) => c.id);

  it("has the same solid trees all year, and the decorated ones only during the holidays", () => {
    const [usual, holidays] = [ids(false), ids(true)];
    expect(usual.filter((id) => id.startsWith("season-tree-"))).toHaveLength(SEASONAL.trees.length);
    expect(usual.some((id) => id.startsWith("new-year-tree-"))).toBe(false);
    expect(holidays.filter((id) => !usual.includes(id))).toEqual(SEASONAL.festiveTrees.map((_, i) => `new-year-tree-${i}`));
    expect([TRUNK, FESTIVE_FOOT].every((r) => r < 0.5)).toBe(true);
  });
});
