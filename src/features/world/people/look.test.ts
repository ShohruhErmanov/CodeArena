import { describe, expect, it } from "vitest";
import { createRandom } from "../../../three/utils/random";
import type { Season } from "../climate/season";
import { createLook } from "./look";

const crowd = (season: Season) => {
  const random = createRandom(7);
  return Array.from({ length: 400 }, () => createLook(random, season));
};
const share = (looks: ReturnType<typeof crowd>, test: (look: ReturnType<typeof createLook>) => boolean) => looks.filter(test).length / looks.length;

describe("what people wear", () => {
  it("covers arms and legs in winter, with a beanie for many but not all", () => {
    const winter = crowd("winter");
    expect(share(winter, (l) => l.arms === undefined || l.legs === undefined)).toBe(0);
    expect(share(winter, (l) => l.hat !== undefined)).toBeGreaterThan(0.3);
    expect(share(winter, (l) => l.hat !== undefined)).toBeLessThan(0.9);
    expect(share(winter, (l) => /Summer|Beach/.test(l.model))).toBe(0);
  });

  it("takes sleeves and hats off in summer", () => {
    const summer = crowd("summer");
    expect(share(summer, (l) => l.hat !== undefined || l.arms !== undefined || l.legs !== undefined)).toBe(0);
    expect(share(summer, (l) => /Summer/.test(l.model))).toBeGreaterThan(0.02);
  });

  it("is in between in spring and autumn, without winter hats", () => {
    const covered = (["spring", "autumn"] as const).map((s) => share(crowd(s), (l) => l.arms !== undefined));
    expect(covered[0]).toBeGreaterThan(0.2);
    expect(covered[0]).toBeLessThan(covered[1]!);
    expect(share([...crowd("spring"), ...crowd("autumn")], (l) => l.hat !== undefined)).toBe(0);
  });
});
