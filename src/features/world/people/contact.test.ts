import { describe, expect, it } from "vitest";
import { CarField, threatOf, type CarBody } from "./cars";
import { CONTACT, resolveContacts, type Recoil } from "./contact";
import { animate, createPerson, move } from "./crowd";
import { avoid } from "./avoidance";
import { goAroundCars, mindCars } from "./danger";
import type { Ground } from "./ground";
import { NearGrid } from "./nearGrid";
import type { Person } from "./person";
import { isDown, MOVE_SECONDS, react, reactionPose } from "./reactions";
import { BODY_RADIUS } from "./walkMap";

/** A pavement 5 m wide along z (x from -5 to 0), a road beside it (x > 0) and a wall behind it (x < -5). */
const street: Ground = {
  isPassable: (x) => x < 0 && x > -5 + BODY_RADIUS,
  isRoad: (x) => x >= 0,
  isPavement: (x) => x < 0 && x > -5,
  keepOut: (x, z) => (x < -5 + BODY_RADIUS ? { x: -5 + BODY_RADIUS, z, collided: true } : { x, z, collided: false }),
};
const DT = 1 / 30;

function walker(id: number, x: number, z: number, vx: number, vz: number): Person {
  const p = createPerson(id, () => 0.5);
  return Object.assign(p, { x, z, vx, vz, heading: Math.atan2(vx, vz), activity: "walk", opacity: 1, cruise: Math.hypot(vx, vz) || 1.3 });
}
const carOf = (change: Partial<CarBody>): CarBody => ({ id: "car", x: 0, z: 0, yaw: 0, speed: 0, turn: 0, half: 0.9, front: 2.2, rear: 2.2, braking: 0, careful: false, ...change });

interface Player { x: number; z: number; vx: number; vz: number }
interface Watch {
  nearest: number;
  toPlayer: number;
  /** Deepest anybody's middle was inside a car's outline. */
  inCar: number;
  longest: number;
  hits: number;
  fell: Set<number>;
  ran: Set<number>;
  recoil: Recoil;
}

/** Runs the same steps the crowd does, with people who only want to go straight on. */
function run(people: Person[], seconds: number, { cars = [], player = null, each }: { cars?: CarBody[]; player?: Player | null; each?: (t: number) => void } = {}): Watch {
  const near = new NearGrid<Person>();
  const field = new CarField();
  const wishes = people.map((p) => ({ vx: p.vx, vz: p.vz }));
  const watch: Watch = { nearest: Infinity, toPlayer: Infinity, inCar: 0, longest: 0, hits: 0, fell: new Set(), ran: new Set(), recoil: { vx: 0, vz: 0, x: 0, z: 0 } };
  for (const car of cars) {
    const before = car.onHit;
    car.onHit = (closing) => {
      watch.hits += 1;
      before?.(closing);
    };
  }
  for (let t = 0; t < seconds; t += DT) {
    each?.(t);
    for (const car of cars) {
      car.x += Math.sin(car.yaw) * car.speed * DT;
      car.z += Math.cos(car.yaw) * car.speed * DT;
    }
    if (player) {
      player.x += player.vx * DT;
      player.z += player.vz * DT;
    }
    field.fill(cars);
    near.fill(people);
    const from = people.map((p) => ({ x: p.x, z: p.z }));
    people.forEach((p, i) => {
      const wanted = { ...wishes[i]! };
      if (!mindCars(p, wanted, field, near, street, 5, DT)) {
        const others = people.filter((o) => o !== p).map((o) => ({ ...o, radius: BODY_RADIUS }));
        if (player) others.push({ ...people[0]!, ...player, radius: CONTACT.playerRadius });
        avoid(p, wanted, others, street);
        goAroundCars(p, wanted, field, street);
      }
      move(p, wanted, street, DT);
    });
    near.fill(people);
    resolveContacts(people, near, field, street, player, watch.recoil, DT);
    people.forEach((p, i) => {
      animate(p, from[i]!.x, from[i]!.z, DT);
      watch.longest = Math.max(watch.longest, Math.hypot(p.x - from[i]!.x, p.z - from[i]!.z));
      if (isDown(p.alert)) watch.fell.add(p.id);
      if (p.alert.flight?.run) watch.ran.add(p.id);
      if (player) watch.toPlayer = Math.min(watch.toPlayer, Math.hypot(p.x - player.x, p.z - player.z));
      for (const o of people) if (o.id > p.id) watch.nearest = Math.min(watch.nearest, Math.hypot(o.x - p.x, o.z - p.z));
      for (const car of cars) {
        const [dx, dz] = [p.x - car.x, p.z - car.z];
        const along = dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw);
        const left = dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw);
        watch.inCar = Math.max(watch.inCar, Math.min(car.front - along, along + car.rear, car.half - Math.abs(left)));
      }
    });
  }
  return watch;
}

describe("people and people", () => {
  it("lets two who come towards each other pass without touching", () => {
    const [a, b] = [walker(0, -2.5, 0, 0, 1.4), walker(1, -2.5, 12, 0, -1.3)];
    const seen = run([a, b], 10);
    expect(seen.nearest).toBeGreaterThan(CONTACT.apart);
    expect(a.z).toBeGreaterThan(10);
    expect(b.z).toBeLessThan(2);
  });

  it("lets two walk side by side for a minute and keep their distance", () => {
    const [a, b] = [walker(0, -2, 0, 0, 1.3), walker(1, -2.8, 0, 0, 1.3)];
    const seen = run([a, b], 60);
    expect(seen.nearest).toBeGreaterThan(CONTACT.apart - 0.02);
    expect(Math.min(a.z, b.z)).toBeGreaterThan(70);
  });

  it("jolts both when they do collide, throws neither down, and lets them walk on", () => {
    // Both look elsewhere: only the contact is left.
    const [a, b] = [walker(0, -2.5, 0, 0, 1.5), walker(1, -2.5, 0.7, 0, -1.5)];
    const near = new NearGrid<Person>();
    near.fill([a, b]);
    a.z = 0.1;
    b.z = 0.6;
    resolveContacts([a, b], near, new CarField(), street, null, { vx: 0, vz: 0, x: 0, z: 0 }, DT);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(CONTACT.apart);
    expect([a, b].map((p) => p.alert.reaction?.move)).toEqual(["Stumble", "Stumble"]);
    expect(a.alert.pushZ).toBeLessThan(0);
    expect(b.alert.pushZ).toBeGreaterThan(0);
    const seen = run([a, b], 8);
    expect(seen.fell.size).toBe(0);
    expect(seen.longest).toBeLessThan(0.15);
    expect(a.alert.reaction).toBeNull();
    expect(Math.abs(a.z - b.z)).toBeGreaterThan(8);
  });

  it("does not turn a light touch into an event", () => {
    const [a, b] = [walker(0, -2.5, 0, 0, 0.4), walker(1, -2.5, 0.5, 0, 0)];
    const near = new NearGrid<Person>();
    near.fill([a, b]);
    resolveContacts([a, b], near, new CarField(), street, null, { vx: 0, vz: 0, x: 0, z: 0 }, DT);
    expect([a.alert.reaction, b.alert.reaction]).toEqual([null, null]);
  });

  it("dissolves a dense crowd that walks in both directions", () => {
    const people = Array.from({ length: 16 }, (_, i) => walker(i, -1 - (i % 4), Math.floor(i / 4) * 1.2 + (i % 2) * 14, 0, i % 2 ? -1.3 : 1.3));
    const seen = run(people, 25);
    expect(seen.nearest).toBeGreaterThan(CONTACT.apart - 0.12);
    for (const p of people) expect(p.id % 2 ? p.z < 0 : p.z > 14, `${p.id} at ${p.z.toFixed(1)}`).toBe(true);
    expect(people.every((p) => p.x < 0 && p.x > -5)).toBe(true);
  });
});

describe("people and the player", () => {
  it("pushes somebody aside whom the player runs into, and slows the player down", () => {
    const p = walker(0, -2.5, 3, 0, 0);
    const player = { x: -2.5, z: 0, vx: 0, vz: 4.2 };
    const seen = run([p], 1.2, { player });
    expect(seen.toPlayer).toBeGreaterThan(BODY_RADIUS + CONTACT.playerRadius - 0.05);
    expect(p.z).toBeGreaterThan(3.5);
    expect(seen.recoil.vz).toBeLessThan(-0.8);
    expect(seen.fell.size).toBe(0);
  });

  it("walks around a player who stands in the way", () => {
    const p = walker(0, -2.5, 0, 0, 1.3);
    const seen = run([p], 8, { player: { x: -2.5, z: 5, vx: 0, vz: 0 } });
    expect(seen.toPlayer).toBeGreaterThan(BODY_RADIUS + CONTACT.playerRadius);
    expect(p.z).toBeGreaterThan(8);
  });

  it("makes the player step back from somebody against a wall", () => {
    const p = walker(0, -5 + BODY_RADIUS, 0, 0, 0);
    const seen = run([p], DT, { player: { x: -4.4, z: 0, vx: -1.6, vz: 0 } });
    expect(seen.recoil.x).toBeGreaterThan(0);
    expect(-1.6 + seen.recoil.vx).toBeGreaterThan(-0.01);
  });
});

describe("people and cars that come", () => {
  it("steps aside from a slow car and walks on", () => {
    const p = walker(0, -2.5, 14, 0, -1.3);
    const seen = run([p], 12, { cars: [carOf({ x: -2.5, speed: 2 })] });
    expect(seen.hits).toBe(0);
    expect(seen.ran.size).toBe(0);
    expect(p.z).toBeLessThan(4);
  });

  it("runs from a fast car, onto the pavement and not over the road", () => {
    for (const x of [-1.8, -2.5, -3]) {
      const p = walker(3, x, 40, 0, -1.3);
      const seen = run([p], 5, { cars: [carOf({ x: -1.4, speed: 14 })] });
      // Whoever stands at the very edge of its way needs only a step.
      expect([x, seen.hits, seen.ran.size]).toEqual([x, 0, x > -3 ? 1 : 0]);
      expect(p.x).toBeLessThan(0);
    }
  });

  it("gets out of the way of a car from behind, but notices it later", () => {
    const ahead = threatOf(carOf({ x: -2, speed: 10 }), -2, 24, 0, 0, Math.PI);
    const behind = threatOf(carOf({ x: -2, speed: 10 }), -2, 24, 0, 0, 0);
    expect([ahead !== null, behind !== null]).toEqual([true, false]);
    const p = walker(1, -2, 30, 0, 1.3);
    const seen = run([p], 6, { cars: [carOf({ x: -2, speed: 10 })] });
    expect(seen.hits).toBe(0);
    expect(seen.ran.size).toBe(1);
  });

  it("is not afraid of traffic that passes beside the pavement, nor of a car that is stopping", () => {
    const passing = carOf({ x: 1.6, speed: 13, careful: true });
    const p = walker(0, -0.5, 30, 0, -1.3);
    const seen = run([p], 6, { cars: [passing] });
    expect([seen.hits, seen.ran.size, p.alert.aware]).toEqual([0, 0, 0]);
    expect(threatOf(carOf({ speed: 6, braking: 5 }), 0, 8)).toBeNull();
    expect(threatOf(carOf({ speed: 6 }), 0, 8)).not.toBeNull();
  });

  it("sees where a turning car and a reversing one will go", () => {
    expect(threatOf(carOf({ speed: 8, turn: 0.08 }), 5.5, 12)).not.toBeNull();
    expect(threatOf(carOf({ speed: 8 }), 5.5, 12)).toBeNull();
    expect(threatOf(carOf({ speed: -3 }), 0, -5)).not.toBeNull();
    expect(threatOf(carOf({ speed: -3 }), 0, 5)).toBeNull();
  });

  it("does not run in front of a second car", () => {
    const second = carOf({ id: "second", x: -4.2, z: -4, speed: 12 });
    const p = walker(2, -2, 22, 0, 0);
    const seen = run([p], 4, { cars: [carOf({ x: -1.9, speed: 12 }), second] });
    expect(seen.hits).toBe(0);
  });

  it("walks around a parked car, over the kerb only when it must", () => {
    for (const [x, half] of [[-2, 0.9], [-2.6, 2.3]] as const) {
      const p = walker(0, x, 0, 0, 1.3);
      const seen = run([p], 20, { cars: [carOf({ x, z: 9, half })] });
      expect(seen.inCar).toBeLessThanOrEqual(0);
      expect(p.z, `${half}`).toBeGreaterThan(13);
    }
  });
});

describe("people and cars that hit them", () => {
  // Looks around too late: only the contact counts.
  const blind = (p: Person) => () => void (p.alert.look = 1);

  it("nudges at walking pace, once, and nobody goes down", () => {
    const p = walker(0, -2.5, 5, 0, 0);
    const seen = run([p], 6, { cars: [carOf({ x: -2.4, speed: 1.8 })], each: blind(p) });
    expect(seen.fell.size).toBe(0);
    expect(seen.hits).toBeGreaterThan(0);
    expect(seen.hits).toBeLessThan(4);
    expect(seen.inCar).toBeLessThan(0.05);
  });

  it.each([5, 12, 30])("takes somebody off their feet at %d m/s, for a while, without a jump or a second hit", (speed) => {
    const p = walker(0, -2.5, 12, 0, -1);
    const seen = run([p], 9, { cars: [carOf({ x: -2.4, speed })], each: blind(p) });
    expect(seen.hits).toBe(1);
    expect(seen.fell.size).toBe(1);
    expect(seen.inCar).toBeLessThan(0.05);
    // Never faster than the car that pushes, and never through the wall.
    expect(seen.longest).toBeLessThan((speed + CONTACT.fastestPush) * DT + 0.4);
    expect(p.x).toBeGreaterThan(-5);
    expect(p.alert.reaction).toBeNull();
    expect(Math.hypot(p.alert.pushX, p.alert.pushZ)).toBe(0);
    expect(p.pace).toBeGreaterThan(0.6);
  });

  it("falls back from a car in front and tumbles forwards from one behind", () => {
    for (const [vz, move] of [[-1, "Fall"], [1, "Tumble"]] as const) {
      const p = walker(0, -2.5, 6, 0, vz);
      let seen: string | undefined;
      run([p], 1.2, { cars: [carOf({ x: -2.4, speed: 9 })], each: () => { blind(p)(); seen ??= isDown(p.alert) ? p.alert.reaction!.move : undefined; } });
      expect(seen).toBe(move);
    }
  });

  it("stops a car that would crush somebody against a wall", () => {
    let blocked = 0;
    const p = walker(0, -5 + BODY_RADIUS, 0, 0, 0);
    const car = carOf({ x: -1.6, yaw: -Math.PI / 2, speed: 2 });
    car.onBlocked = () => {
      blocked += 1;
      car.speed = 0;
    };
    run([p], 2, { cars: [car], each: blind(p) });
    expect(blocked).toBeGreaterThan(0);
  });
});

describe("reactions", () => {
  it("falls, lies, gets up and is back where the clip began", () => {
    const p = walker(0, 0, 0, 0, 0);
    react(p.alert, "Fall", 1, null);
    const r = p.alert.reaction!;
    const at = (time: number) => reactionPose({ ...r, time }, "Man").at;
    expect(at(0)).toBe(0);
    expect(at(MOVE_SECONDS.Man.Fall)).toBe(1);
    expect(at(MOVE_SECONDS.Man.Fall + r.lie)).toBeGreaterThan(0.8);
    expect(at(30)).toBe(0);
  });
});

describe("near grid and car field", () => {
  it("finds exactly the squares around a place, across the middle of the world too", () => {
    const grid = new NearGrid<{ x: number; z: number }>();
    const items = Array.from({ length: 400 }, (_, i) => ({ x: ((i * 37) % 100) - 50, z: ((i * 61) % 100) - 50 }));
    grid.fill(items);
    const close = items.filter((o) => Math.hypot(o.x + 1, o.z - 2) < 5);
    const found = grid.near(-1, 2, 5);
    expect(close.every((o) => found.includes(o))).toBe(true);
    expect(found.length).toBeLessThan(80);
    grid.fill([]);
    expect(grid.near(-1, 2, 5)).toHaveLength(0);
  });

  it("knows a fast car long before it arrives, and forgets it afterwards", () => {
    const field = new CarField();
    field.fill([carOf({ speed: 25 })]);
    expect(field.at(0, 60)).toHaveLength(1);
    expect(field.at(0, -30)).toHaveLength(0);
    expect(field.at(30, 0)).toHaveLength(0);
    field.fill([]);
    expect(field.at(0, 60)).toHaveLength(0);
  });
});
