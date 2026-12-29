import { afterEach, describe, expect, it } from "vitest";
import { resolveCircle } from "@/features/character/physics/collision";
import { BODY_RADIUS } from "@/features/world/people/walkMap";
import { atOnce } from "@/lib/inSteps";
import { COMPANY_INTERIORS } from "./data/companies";
import { MEETINGS, OFFICE_DAY, themeOf } from "./systems/officeDay";
import { inRect, openingsOf, stairHole } from "./systems/interiorPlan";
import { createSession, setSession, type InteriorSession } from "./systems/interiorState";
import { createStaff, openOffices, stepStaff, type Team } from "./systems/staff";
import { officeOf, wanderersOf } from "./systems/wanderers";

const DT = 1 / 30;
/** Their place has no way out: a gaming chair between two others, and the inside of a stall. */
const STAY: Record<string, string[]> = { "coding-arena": ["player-1"], "developer-marketplace": ["host"] };
const open = (id: string, seed = 1): { session: InteriorSession; team: Team; floors: string[] } => {
  const session = createSession(id)!;
  const team = createStaff(session, seed);
  atOnce(openOffices(team, session));
  return { session, team, floors: session.plan.layout.floors.map((f) => f.id) };
};
const run = (o: ReturnType<typeof open>, seconds: number, each: (meetings: string[]) => void = () => undefined, visitor: { x: number; y: number; z: number; vx: number; vz: number } | null = null) => {
  for (let t = 0; t < seconds; t += DT) each(stepStaff(o.team, o.session, visitor, null, o.floors, DT));
};

afterEach(() => setSession(null));

describe("who walks about in an office", () => {
  it("is nobody a visitor can speak to, and nobody who leads", () => {
    for (const { id, layout } of COMPANY_INTERIORS) {
      const free = wanderersOf(layout);
      for (const o of layout.interactions) if (o.staff) expect(free.has(o.staff), `${id}/${o.staff}`).toBe(false);
      for (const f of layout.floors) {
        const { host } = officeOf(layout, f.id);
        if (host) expect(free.has(host.id), `${id}/${host.id}`).toBe(false);
      }
    }
  });

  it("has a life in each of the three companies", () => {
    for (const id of ["company-hq", "innovation-hub", "cloud-data-center"]) expect(wanderersOf(COMPANY_INTERIORS.find((c) => c.id === id)!.layout).size, id).toBeGreaterThan(0);
  });
});

describe.each(COMPANY_INTERIORS.map((c) => c.id))("six minutes in %s", (id) => {
  it("keep everybody on the floor, out of the furniture, and without a jump", () => {
    const o = open(id);
    const { plan } = o.session;
    const [ox, oz] = plan.origin;
    stepStaff(o.team, o.session, null, null, o.floors, 0);
    const before = new Map(o.team.people.map((p) => [p, { x: p.x, z: p.z }]));
    const wrong = new Set<string>();
    const walked = new Set<string>();
    run(o, 360, () => {
      for (const p of o.team.people) {
        const last = before.get(p)!;
        const step = Math.hypot(p.x - last.x, p.z - last.z);
        if (step > 0.12) wrong.add(`${p.spec.id} jumps ${step.toFixed(2)}`);
        if (step > 0.02) walked.add(p.spec.id);
        before.set(p, { x: p.x, z: p.z });
        if (p.seated || !p.life) continue;
        const floor = plan.layout.floors.find((f) => f.id === p.spec.floor)!;
        const holes = [...openingsOf(plan.layout, plan.layout.floors.indexOf(floor)), ...[stairHole(plan.layout)].filter((r) => r !== null)];
        if (holes.some((r) => inRect(r, p.x - ox, p.z - oz))) wrong.add(`${p.spec.id} over an opening`);
        const free = resolveCircle(plan.world, p.x, p.z, BODY_RADIUS - 0.03, p.y, 0.05);
        if (Math.hypot(free.x - p.x, free.z - p.z) > 0.03) wrong.add(`${p.spec.id} in something at ${(p.x - ox).toFixed(1)}, ${(p.z - oz).toFixed(1)}`);
      }
    });
    expect([...wrong]).toEqual([]);
    // Whoever has a way to go has gone it; everybody else has stayed.
    expect([...walked].sort()).toEqual(o.team.people.filter((p) => p.life).map((p) => p.spec.id).sort());
    expect(o.team.people.filter((p) => wanderersOf(plan.layout).has(p.spec.id) && !p.life).map((p) => p.spec.id)).toEqual(STAY[id] ?? []);
  });
});

describe("a day at the office", () => {
  it("has a meeting now and then, after which everybody sits at their desk again", () => {
    const o = open("company-hq");
    const desks = o.team.people.map((p) => ({ x: p.x, z: p.z }));
    let most = 0;
    let met = 0;
    run(o, OFFICE_DAY.meeting.first + OFFICE_DAY.meeting.lasts, (meetings) => {
      if (!meetings.includes("workspace")) return;
      met += DT;
      const lead = o.team.people.find((p) => p.spec.id === "team-lead")!;
      most = Math.max(most, o.team.people.filter((p) => p.life?.phase === "there" && Math.hypot(p.x - lead.x, p.z - lead.z) < 2).length);
    });
    expect(met).toBeGreaterThan(OFFICE_DAY.meeting.lasts - 2);
    expect(most).toBe(3);
    // No errands from here on: only the way home.
    for (const f of o.team.floors.values()) if (f) f.errands.length = 0;
    run(o, 40);
    o.team.people.forEach((p, i) => {
      if (p.life) expect([p.life.phase, p.seated, Math.hypot(p.x - desks[i]!.x, p.z - desks[i]!.z) < 1e-6], p.spec.id).toEqual(["place", true, true]);
    });
  });

  it("stands still where nobody looks, and for whoever wants less motion", () => {
    const o = open("company-hq");
    const places = () => o.team.people.map((p) => [p.x, p.z, p.heading]);
    const before = places();
    for (let i = 0; i < 3000; i += 1) stepStaff(o.team, o.session, null, null, ["lobby"], DT);
    expect(o.team.people.filter((p) => p.spec.floor === "workspace").every((p) => p.opacity === 0 && (p.life?.phase ?? "place") === "place")).toBe(true);
    for (let i = 0; i < 3000; i += 1) stepStaff(o.team, o.session, null, null, o.floors, 0);
    expect(places()).toEqual(before);
  });

  it("makes way for the player", () => {
    const o = open("company-hq", 3);
    run(o, OFFICE_DAY.meeting.first + 25);
    const p = o.team.people.find((x) => x.life?.phase === "there")!;
    const visitor = { x: p.x + 0.05, y: p.y, z: p.z, vx: 0, vz: 0 };
    run(o, 2, undefined, visitor);
    expect(Math.hypot(p.x - visitor.x, p.z - visitor.z)).toBeGreaterThan(BODY_RADIUS + 0.2);
  });

});

it("has a theme for every day of the week", () => {
  // 2026-12-28 is a Monday.
  expect([0, 1, 2, 3, 4, 5, 6].map((i) => themeOf(new Date(2026, 11, 28 + i)))).toEqual([...MEETINGS, "demo", "demo"]);
});
