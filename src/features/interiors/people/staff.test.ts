import { describe, expect, it } from "vitest";
import { MODELS } from "@/features/world/people/look";
import { BODY_RADIUS } from "@/features/world/people/walkMap";
import { COMPUTERS } from "../computers/computers";
import { INTERIORS } from "../plans";
import { FLOOR_Y, interiorWorld, isInRoom, toWorld } from "../room";
import { INTERIOR_SPOTS } from "../spots";
import type { InteriorId } from "../types";
import { CREWS } from "./crew";
import { createStaff, stepStaff, type Colleague, type Staff, type Surroundings } from "./staff";
import { resolveCircle } from "@/features/character/physics/collision";

const OFFICES = ["nodejs-building", "expressjs-building"] as const;
const FAR_CAMERA = { x: 0, y: 50, z: 0 };
const nobody = (): Surroundings => ({ player: { x: 1e4, z: 1e4, vx: 0, vz: 0 }, camera: FAR_CAMERA, usedSeat: null });
const distance = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const onFoot = (staff: Staff) => staff.people.filter((p) => !p.seated);
const inFurniture = (id: InteriorId, p: Colleague) => {
  const free = resolveCircle(interiorWorld(id), p.x, p.z, BODY_RADIUS - 0.02, FLOOR_Y, 0.3);
  return Math.hypot(free.x - p.x, free.z - p.z);
};

function run(staff: Staff, seconds: number, around: Surroundings, each: (dt: number) => void = () => undefined): void {
  const dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) {
    stepStaff(staff, around, dt);
    each(dt);
  }
}

describe.each(OFFICES)("the team of %s", (id) => {
  const plan = INTERIORS[id];
  const crew = CREWS[id];

  it("has people at computers, standing together and walking, all with a model of the city's people", () => {
    expect(crew.seated.filter((s) => s.work === "computer").length).toBeGreaterThanOrEqual(4);
    expect(crew.standing.length).toBeGreaterThanOrEqual(3);
    expect(crew.walking).toHaveLength(2);
    const known = MODELS.map((m) => m.model);
    for (const { outfit } of [...crew.seated, ...crew.standing, ...crew.walking]) expect(known).toContain(outfit.model);
    expect(createStaff(id, 1, true).people.length).toBeLessThan(createStaff(id, 1).people.length);
  });

  it("seats everybody on a chair, facing the same way as it, one to a chair", () => {
    const chairs = plan.furniture.filter((f) => /office-chair|studio-chair/.test(f.piece));
    const used = crew.seated.map((s) => {
      const chair = chairs.find((c) => distance(c, s) < 0.12);
      expect(chair, `${s.x} ${s.z}`).toBeDefined();
      // The studio's chair model faces -Z at rot 0.
      const front = ((chair!.rot ?? 0) + (chair!.piece === "studio-chair" ? 180 : 0)) * (Math.PI / 180);
      expect(Math.cos(front - s.heading), `${s.x} ${s.z}`).toBeGreaterThan(0.95);
      return chair;
    });
    expect(new Set(used).size).toBe(crew.seated.length);
  });

  it("puts those who work with a keyboard or laptop within reach of it, facing a screen", () => {
    for (const s of crew.seated.filter((s) => s.work === "computer")) {
      const [x, z] = toWorld(plan, s.x, s.z);
      const facing = COMPUTERS[id].filter((c) => {
        const [dx, dz] = [c.center[0] - x, c.center[2] - z];
        return Math.hypot(dx, dz) < 1.15 && (dx * Math.sin(s.heading) + dz * Math.cos(s.heading)) / Math.hypot(dx, dz) > 0.85;
      });
      expect(facing.length, `${s.x} ${s.z}`).toBeGreaterThan(0);
    }
  });

  it("keeps the door, the entrance and the free computers clear", () => {
    const entry = { x: plan.entry.x, z: plan.entry.z };
    const exit = INTERIOR_SPOTS[id].find((s) => s.kind === "exit")!;
    for (const p of [...crew.standing, ...crew.walking.flatMap((w) => w.stops)]) {
      expect(distance(p, entry)).toBeGreaterThan(1.5);
      const [x, z] = toWorld(plan, p.x, p.z);
      expect(Math.hypot(x - exit.point[0], z - exit.point[1])).toBeGreaterThan(1.8);
      for (const c of COMPUTERS[id]) expect(Math.hypot(x - c.seat[0], z - c.seat[1]), `${p.x} ${p.z} at ${c.id}`).toBeGreaterThan(0.6);
    }
  });

  it("finds a way between all stops", () => {
    const staff = createStaff(id, 1);
    for (const p of staff.people) p.stops.forEach((stop, i) => expect(staff.map.path(stop, p.stops[(i + 1) % p.stops.length]!), `stop ${i}`).not.toBeNull());
  });

  it("walks for minutes without touching furniture or each other, without a jump, and gets everywhere", () => {
    const staff = createStaff(id, 7);
    const people = onFoot(staff);
    const seats = staff.people.filter((p) => p.seated).map((p) => ({ p, x: p.x, z: p.z }));
    let before = people.map(({ x, z }) => ({ x, z }));
    const visited = new Map(people.map((p) => [p, new Set<number>()]));
    let [deepest, nearest, fastest] = [0, Infinity, 0];
    run(staff, 180, nobody(), (dt) => {
      people.forEach((p, i) => {
        deepest = Math.max(deepest, inFurniture(id, p));
        fastest = Math.max(fastest, distance(p, before[i]!) / dt);
        p.stops.forEach((s, k) => distance(p, s) < 0.35 && visited.get(p)!.add(k));
        for (const other of people.slice(i + 1)) nearest = Math.min(nearest, distance(p, other));
      });
      before = people.map(({ x, z }) => ({ x, z }));
    });
    expect(deepest).toBeLessThan(0.02);
    expect(nearest).toBeGreaterThan(0.5);
    expect(fastest).toBeLessThan(2.5);
    for (const [p, stops] of visited) expect(stops.size).toBe(p.stops.length);
    for (const { p, x, z } of seats) expect([p.x, p.z]).toEqual([x, z]);
  });

  it("makes way for the player and then goes back", () => {
    const staff = createStaff(id, 3);
    const p = staff.people.find((q) => q.group)!;
    const home = { x: p.standX, z: p.standZ };
    const around = nobody();
    Object.assign(around.player, home);
    run(staff, 2, around);
    expect(distance(p, around.player)).toBeGreaterThan(0.6);
    expect(isInRoom(id, p.x, p.z)).toBe(true);
    expect(inFurniture(id, p)).toBeLessThan(0.02);
    run(staff, 6, nobody());
    expect(distance(p, home)).toBeLessThan(0.15);
  });

  it("clears the view to every computer in use, and comes back afterwards", () => {
    const staff = createStaff(id, 5);
    const seated = staff.people.filter((p) => p.seated);
    for (const { seat, center } of COMPUTERS[id]) {
      const around = { ...nobody(), usedSeat: seat };
      run(staff, 0.5, around);
      for (const p of seated) {
        // Between the chair and the glass nobody may be left.
        const [dx, dz] = [center[0] - seat[0], center[2] - seat[1]];
        const along = ((p.x - seat[0]) * dx + (p.z - seat[1]) * dz) / (dx * dx + dz * dz);
        const aside = Math.hypot(p.x - seat[0] - dx * along, p.z - seat[1] - dz * along);
        if (along > -0.4 && along < 1 && aside < 0.4) expect(p.opacity, `${p.x} ${p.z}`).toBe(0);
      }
      run(staff, 0.5, nobody());
      expect(staff.people.every((p) => p.opacity === 1)).toBe(true);
    }
  });

  it("dissolves whoever the camera comes close to", () => {
    const staff = createStaff(id, 5);
    const p = staff.people[0]!;
    stepStaff(staff, { ...nobody(), camera: { x: p.x, y: FLOOR_Y + 1.2, z: p.z + 0.3 } }, 1 / 60);
    expect(p.opacity).toBe(0);
  });

  it("types in bursts and lets everybody in a group speak", () => {
    const staff = createStaff(id, 9);
    const typist = staff.people.find((p) => p.seated?.clip === "Type")!;
    const shares = new Set<number>();
    const spoke = new Set<Colleague>();
    run(staff, 90, nobody(), () => {
      shares.add(typist.seated!.share);
      for (const p of staff.people) if (p.gesture && p.group) spoke.add(p);
    });
    expect(shares.has(0) && shares.has(1)).toBe(true);
    expect(spoke.size).toBe(staff.people.filter((p) => p.group).length);
  });
});

it("gives the two offices teams of their own", () => {
  const colours = (id: InteriorId) => new Set([...CREWS[id].seated, ...CREWS[id].standing, ...CREWS[id].walking].map((m) => m.outfit.top));
  const [node, express] = [colours("nodejs-building"), colours("expressjs-building")];
  expect([...node].filter((c) => express.has(c))).toEqual([]);
});
