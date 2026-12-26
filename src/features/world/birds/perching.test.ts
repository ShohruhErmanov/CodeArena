import { beforeAll, describe, expect, it } from "vitest";
import { collidersIn, type Collider } from "@/features/character/physics/collision";
import { buildOpenWorld } from "../config/worldLayout";
import { PERIMETER } from "../openworld/plan";
import { areaAt } from "../openworld/areas";
import { inOldCity, outside } from "../openworld/terrain";
import { FAIR, liveliness, type Conditions } from "./conditions";
import { createBirdWorld, type BirdWorld } from "./landings";
import { alarmOf, appeal, createPerchingFlock, LIFE, SPECIES, stepPerchingFlock, type PerchingBird, type PerchingFlock, type Scene } from "./perching";
import { exitsOf, placeOn, planRoute } from "./route";
import { createRandom } from "@/three/utils/random";

const collision = buildOpenWorld(96);
let world: BirdWorld;
beforeAll(() => {
  world = createBirdWorld(collision, { tier: "high", cityBlockCount: 96 });
});

const CITY = { x: 0, z: 40 };
const PARK = { x: -240, z: 80 };
const sceneAt = ({ x, z }: { x: number; z: number }, conditions: Conditions = FAIR, speed = 0): Scene => ({ player: { x, y: world.groundAt(x, z), z, speed }, cars: [], people: [], conditions });
/** A thirtieth of a second for those near the player is what a slow phone gives. */
function live(flock: PerchingFlock, scene: Scene, seconds: number, check: (time: number) => void = () => {}): void {
  for (let i = 0; i < seconds * 30; i += 1) {
    stepPerchingFlock(flock, scene, 1 / 30);
    check(i / 30);
  }
}
/** Trunks are measured at the foot and reach to the top as colliders; near its own perch a bird is among real branches (build-perches.mjs). */
const ownTree = (c: Collider, ...perches: readonly ({ x: number; z: number; kind: string } | null)[]) =>
  c.kind === "cylinder" && /tree|decor|plant|forest|prop/.test(c.id) && perches.some((p) => p && (p.kind === "branch" || p.kind === "crown") && Math.hypot(p.x - c.x, p.z - c.z) < 5);
const place = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

/** A wall, roof or trunk in which this point lies. */
function insideOf(x: number, y: number, z: number): Collider | undefined {
  return collidersIn(collision, x - 0.2, x + 0.2, z - 0.2, z + 0.2).find((c) => {
    if (c.passable || (c.kind === "cylinder" && c.moves) || c.height <= y || (c.minY ?? -Infinity) > y || /perimeter|shore/.test(c.id)) return false;
    if (c.kind === "box") return x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ;
    if (c.kind === "cylinder") return Math.hypot(x - c.x, z - c.z) < c.radius;
    return false;
  });
}

describe("perches", () => {
  it("exist in trees, on roofs and on bridges, in the old city and in every new quarter with trees", () => {
    const kinds = new Set(world.perches.map((p) => p.kind));
    expect([...kinds].sort()).toEqual(["branch", "crown", "rail", "roof"]);
    const branches = world.perches.filter((p) => p.kind === "branch");
    expect(branches.filter((p) => inOldCity(p.x, p.z)).length).toBeGreaterThan(40);
    const areas = new Set(branches.map((p) => areaAt(p.x, p.z)));
    for (const id of ["central-park", "residential", "mirror-lake", "waterfront", "business", "shopping", "suburb"]) expect(areas).toContain(id);
  });
});

describe("routes", () => {
  it("lead from any usable perch to any other without touching a building, a tree or the ground", () => {
    const random = createRandom(11);
    const usable = world.perches.filter((p, i) => i % 6 === 0 && exitsOf(world, p).length > 0);
    expect(usable.filter((p) => p.kind === "branch").length).toBeGreaterThan(300);
    const wrong: string[] = [];
    let found = 0;
    const tries = 260;
    for (let i = 0; i < tries; i += 1) {
      const from = usable[Math.floor(random() * usable.length)]!;
      const near = usable.filter((p) => Math.hypot(p.x - from.x, p.z - from.z) < 220 && p !== from);
      const to = near[Math.floor(random() * near.length)]!;
      const route = planRoute(world, from, to, { above: 1 + random() * 6 }, random);
      if (!route) continue;
      found += 1;
      placeOn(route, 0, place);
      expect(Math.hypot(place.x - from.x, place.y - from.y, place.z - from.z)).toBeLessThan(1e-3);
      placeOn(route, 1, place);
      expect(Math.hypot(place.x - to.x, place.y - to.y, place.z - to.z)).toBeLessThan(1e-3);
      const samples = Math.ceil(route.length / 0.5);
      for (let k = 1; k < samples; k += 1) {
        placeOn(route, k / samples, place);
        const end = Math.min(Math.hypot(place.x - from.x, place.z - from.z), Math.hypot(place.x - to.x, place.z - to.z));
        const label = `${from.id} -> ${to.id} at ${place.x.toFixed(1)}, ${place.y.toFixed(1)}, ${place.z.toFixed(1)}`;
        // The model of a tree itself was looked at when its ways out were found (scripts/assets/build-perches.mjs).
        if (end > 5 && world.topAt(place.x, place.z, 0.55) >= place.y) wrong.push(`${label}: over something`);
        const wall = insideOf(place.x, place.y + 0.1, place.z);
        if (end > 0.6 && wall && !ownTree(wall, from, to)) wrong.push(`${label}: in ${wall.id}`);
        if (place.y <= world.groundAt(place.x, place.z) + 0.2) wrong.push(`${label}: in the ground`);
      }
    }
    expect(wrong).toEqual([]);
    expect(found / tries).toBeGreaterThan(0.75);
  });
});

describe("a flock over five minutes", () => {
  let flock: PerchingFlock;
  const seen = { kinds: new Map<string, number>(), quarters: new Set<string | null>(), flights: 0, highest: 0, mostAtOnce: 0, inWalls: [] as string[], floating: [] as string[], outside: 0, jump: 0, jumper: "" };
  beforeAll(() => {
    flock = createPerchingFlock(world, 90, 5, CITY);
    const scene = sceneAt(CITY);
    const last = flock.birds.map((b) => b.at);
    const before = flock.birds.map((b) => ({ at: b.at, x: b.x, y: b.y, z: b.z }));
    live(flock, scene, 300, () => {
      let up = 0;
      flock.birds.forEach((b, i) => {
        const was = before[i]!;
        if (b.at !== was.at && b.at) {
          seen.kinds.set(b.at.kind, (seen.kinds.get(b.at.kind) ?? 0) + 1);
          seen.quarters.add(inOldCity(b.x, b.z) ? "old" : areaAt(b.x, b.z));
        }
        if (!b.at) {
          up += 1;
          seen.highest = Math.max(seen.highest, b.y - world.groundAt(b.x, b.z));
          if (was.at) seen.flights += 1;
        }
        const wall = insideOf(b.x, b.y + 0.1, b.z);
        if (b.at) last[i] = b.at;
        if (wall && !ownTree(wall, last[i]!, b.goal) && b.at?.kind !== "roof" && b.at?.kind !== "rail") seen.inWalls.push(`${b.species} ${b.at?.kind ?? "in the air"} in ${wall.id}`);
        if (b.at && b.at.kind !== "ground" && Math.hypot(b.x - b.at.x, b.y - b.at.y, b.z - b.at.z) > 0.01) seen.floating.push(b.at.id);
        if (b.at?.kind === "ground" && Math.abs(b.y - world.groundAt(b.x, b.z)) > 0.15) seen.floating.push(`ground ${b.x} ${b.z}`);
        if (outside(PERIMETER, b.x, b.z) > 40) seen.outside += 1;
        // Those near the player are moved in every frame: no jumps.
        if (Math.hypot(b.x - CITY.x, b.z - CITY.z) < 50 && Math.hypot(was.x - CITY.x, was.z - CITY.z) < 50) {
          const moved = Math.hypot(b.x - was.x, b.y - was.y, b.z - was.z);
          if (moved > seen.jump) {
            seen.jump = moved;
            seen.jumper = `${b.species} to ${b.goal?.kind ?? "-"}, on ${b.at?.kind ?? "-"}, share ${b.share.toFixed(2)}, speed ${b.speed.toFixed(1)}`;
          }
        }
        Object.assign(was, { at: b.at, x: b.x, y: b.y, z: b.z });
      });
      seen.mostAtOnce = Math.max(seen.mostAtOnce, up);
    });
  }, 40_000); // about 8 s alone, more while the whole suite runs

  it("lands on the ground, in trees, on roofs and on the water", () => {
    for (const kind of ["ground", "branch", "roof", "water"]) expect(seen.kinds.get(kind) ?? 0, kind).toBeGreaterThan(2);
    expect(seen.flights).toBeGreaterThan(120);
  });
  it("lives in the old city and in the new quarters", () => {
    expect(seen.quarters).toContain("old");
    expect(seen.quarters.size).toBeGreaterThanOrEqual(5);
  });
  it("never is inside a wall, never floats, never leaves the world, never jumps", () => {
    expect([...new Set(seen.inWalls)]).toEqual([]);
    expect([...new Set(seen.floating)]).toEqual([]);
    expect(seen.outside).toBe(0);
    expect(seen.jump, seen.jumper).toBeLessThan(1);
  });
  it("does not fly all at the same time, nor all sit", () => {
    expect(seen.mostAtOnce).toBeLessThan(60);
    expect(seen.mostAtOnce).toBeGreaterThan(4);
    expect(seen.highest).toBeGreaterThan(12);
  });
  it("keeps most birds around the player, but not all", () => {
    const near = flock.birds.filter((b) => Math.hypot(b.x - CITY.x, b.z - CITY.z) < LIFE.near).length;
    expect(near).toBeGreaterThan(35);
    expect(near).toBeLessThan(88);
  });
  it("is the same for the same seed", () => {
    const run = () => {
      const f = createPerchingFlock(world, 20, 8, PARK);
      live(f, sceneAt(PARK), 8);
      return f.birds.map((b) => [b.x, b.y, b.z, b.heading]);
    };
    expect(run()).toEqual(run());
  });
});

describe("somebody comes near", () => {
  const sitting = (flock: PerchingFlock, kind: string) => flock.birds.filter((b) => b.at?.kind === kind && !b.goal && Math.hypot(b.x - PARK.x, b.z - PARK.z) < 160);
  /** The player walks up to a bird; returns the seconds until it is in the air. */
  function approach(flock: PerchingFlock, bird: PerchingBird): number {
    bird.stay = 999;
    const scene = sceneAt({ x: bird.x + 14, z: bird.z });
    flock.seen.x = scene.player.x;
    flock.seen.z = scene.player.z;
    scene.player.speed = 2;
    for (let i = 0; i < 30 * 14; i += 1) {
      if (scene.player.x > bird.x + 1) scene.player.x -= 2 / 30;
      scene.player.y = world.groundAt(scene.player.x, scene.player.z);
      stepPerchingFlock(flock, scene, 1 / 30);
      if (!bird.at) return i / 30;
    }
    return Infinity;
  }

  it.each(["ground", "branch"])("makes birds on the %s fly to another place", (kind) => {
    const flock = createPerchingFlock(world, 90, 21, PARK);
    const birds = sitting(flock, kind).slice(0, 5);
    expect(birds.length).toBeGreaterThan(2);
    const times: number[] = [];
    for (const bird of birds) {
      if (!bird.at || bird.at.kind !== kind) continue;
      const from = { x: bird.x, z: bird.z };
      times.push(approach(flock, bird));
      expect(times.at(-1)).toBeLessThan(14);
      expect(Math.hypot(bird.goal!.x - from.x, bird.goal!.z - from.z)).toBeGreaterThan(8);
    }
    // Each at a moment and a distance of its own.
    expect(new Set(times.map((t) => t.toFixed(1))).size).toBeGreaterThan(1);
  });

  it("does not scare those farther away, and running scares more than standing still", () => {
    const flock = createPerchingFlock(world, 60, 3, PARK);
    const bird = sitting(flock, "ground")[0]!;
    expect(alarmOf(bird, 5)).toBeGreaterThan(alarmOf(bird, 2));
    expect(alarmOf(bird, 2)).toBeGreaterThan(alarmOf(bird, 0));
    for (const b of flock.birds) b.stay = 999;
    live(flock, sceneAt({ x: bird.x + 25, z: bird.z }), 3);
    expect(bird.at).not.toBeNull();
  });

  it("lets them come back after the player has left", () => {
    const flock = createPerchingFlock(world, 90, 33, PARK);
    const bird = sitting(flock, "ground")[0]!;
    const home = { x: bird.x, z: bird.z };
    approach(flock, bird);
    const away = sceneAt({ x: home.x + 45, z: home.z });
    let back = false;
    live(flock, away, 240, () => {
      if (Math.hypot(bird.x - home.x, bird.z - home.z) < 30 && bird.at) back = true;
    });
    const returned = flock.birds.some((b) => b.at && Math.hypot(b.x - home.x, b.z - home.z) < 30);
    expect(back || returned).toBe(true);
  });

  it("clears the road for a car", () => {
    const flock = createPerchingFlock(world, 60, 3, PARK);
    const bird = sitting(flock, "ground")[0]!;
    bird.stay = 999;
    const scene = { ...sceneAt({ x: bird.x + 30, z: bird.z }), cars: [{ x: bird.x + 6, z: bird.z, speed: 12 }] };
    live(flock, scene, 2);
    expect(bird.at).toBeNull();
  });
});

describe("hour and weather", () => {
  const after = (conditions: Conditions, seconds = 240) => {
    const flock = createPerchingFlock(world, 90, 12, PARK);
    let flights = 0;
    const up = flock.birds.map(() => false);
    live(flock, sceneAt(PARK, conditions), seconds, () => flock.birds.forEach((b, i) => {
      if (!b.at && !up[i]) flights += 1;
      up[i] = !b.at;
    }));
    const count = (kinds: string[]) => flock.birds.filter((b) => b.at && kinds.includes(b.at.kind)).length;
    return { flights, count, birds: flock.birds };
  };

  it("sends birds to roost at night, without emptying the city", () => {
    const [day, night] = [after(FAIR), after({ ...FAIR, night: 1 })];
    expect(night.birds).toHaveLength(day.birds.length);
    expect(night.flights).toBeLessThan(day.flights * 0.6);
    expect(night.count(["ground"])).toBeLessThan(day.count(["ground"]) / 2);
    expect(night.count(["branch", "roof", "rail"])).toBeGreaterThan(day.count(["branch", "roof", "rail"]));
    expect(night.birds.some((b) => b.act === "sleep")).toBe(true);
  });

  it("brings them under the leaves when it rains", () => {
    const [dry, wet] = [after(FAIR), after({ ...FAIR, rain: 0.7 })];
    expect(wet.count(["branch"])).toBeGreaterThan(dry.count(["branch"]));
    expect(wet.count(["ground", "roof", "rail"])).toBeLessThan(dry.count(["ground", "roof", "rail"]));
  });

  it("keeps them off bare crowns in winter and off tree tops in a storm", () => {
    for (const species of SPECIES) {
      expect(appeal(species, "crown", { ...FAIR, bare: 0.5 })).toBe(0);
      expect(appeal(species, "crown", { ...FAIR, wind: 12 })).toBe(0);
    }
    expect(after({ ...FAIR, bare: 0.5, snow: 0.6 }, 90).count(["crown"])).toBe(0);
    expect(liveliness({ ...FAIR, wind: 14 })).toBeLessThan(liveliness(FAIR));
  });
});

describe("cost", () => {
  it("fills a new part of the map as soon as the player gets there", () => {
    const flock = createPerchingFlock(world, 90, 2, CITY);
    stepPerchingFlock(flock, sceneAt(PARK), 1 / 60);
    expect(flock.birds.filter((b) => Math.hypot(b.x - PARK.x, b.z - PARK.z) < LIFE.near).length).toBeGreaterThan(50);
  });
  it("takes a small part of a frame", () => {
    const flock = createPerchingFlock(world, 90, 2, CITY);
    const scene = sceneAt(CITY);
    live(flock, scene, 3);
    const start = performance.now();
    live(flock, scene, 20);
    // Measured at about a tenth of this; the limit leaves room for a loaded computer.
    expect((performance.now() - start) / 600).toBeLessThan(2.5);
  });
});
