import { createAlert } from "@/features/world/people/reactions";
import { GESTURE_SECONDS, MODELS, type Look } from "@/features/world/people/look";
import type { Visitor } from "@/features/interiors/people/walking";
import { createRandom } from "@/three/utils/random";
import type { InteriorSession } from "./interiorState";
import { isSpeaking, OFFICE_DAY, openOffice, stepOffice, talkSeconds, type Employee, type OfficeFloor } from "./officeDay";

type Colours = Omit<Look, "model" | "rig">;
/** Colours of the staff of Company Headquarters. */
const LOOKS: Record<string, Colours> = {
  receptionist: { scale: 0.95, skin: "#d39f75", hair: "#33221a", top: "#2a3346", bottom: "#1d222c" },
  "developer-1": { scale: 1, skin: "#bd8458", hair: "#1c1512", top: "#4f7a68", bottom: "#2f3b4f" },
  "developer-2": { scale: 0.96, skin: "#e6b892", hair: "#7b2f1f", top: "#d1a04a", bottom: "#1f242d" },
  "developer-3": { scale: 1.02, skin: "#6f4529", hair: "#1c1512", top: "#7f93ad", bottom: "#42577a" },
  "developer-4": { scale: 0.94, skin: "#d39f75", hair: "#1c1512", top: "#8f6f8c", bottom: "#2f3b4f" },
  "team-lead": { scale: 0.97, skin: "#96623d", hair: "#33221a", top: "#3e5560", bottom: "#1f242d" },
  "project-manager": { scale: 0.96, skin: "#e6b892", hair: "#b98f55", top: "#4a4238", bottom: "#3b3c40" },
  recruiter: { scale: 0.97, skin: "#bd8458", hair: "#4b3a30", top: "#8c5a3c", bottom: "#2f3b4f" },
  ceo: { scale: 1.02, skin: "#d39f75", hair: "#6d6a68", top: "#1d222c", bottom: "#1f242d" },
};

const SKINS = ["#d39f75", "#bd8458", "#e6b892", "#96623d", "#6f4529"];
const HAIRS = ["#33221a", "#1c1512", "#7b2f1f", "#b98f55", "#4b3a30"];
const TOPS = ["#2a3346", "#4f7a68", "#8c5a3c", "#7f93ad", "#6d5a86", "#3e5560", "#a58a5b", "#a7483f"];
const BOTTOMS = ["#1d222c", "#2f3b4f", "#1f242d", "#42577a", "#3b3c40"];

/** Colours by building and person, so that nobody changes clothes between visits and neighbours do not look alike. */
function coloursOf(building: string, id: string, index: number): Colours {
  if (building === "company-hq") return LOOKS[id] ?? LOOKS["developer-1"]!;
  const start = [...building].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) + index * 3;
  const pick = (from: readonly string[], step: number) => from[(start * step) % from.length]!;
  return { scale: 0.95 + (start % 4) * 0.025, skin: pick(SKINS, 1), hair: pick(HAIRS, 2), top: pick(TOPS, 1), bottom: pick(BOTTOMS, 3) };
}

/** Everybody in the building, and the floors that have been looked at (openOffices). Until then everybody stays at their place. */
export interface Team {
  people: Employee[];
  floors: Map<string, OfficeFloor | null>;
  random: () => number;
}

/** Virtual staff: roles with a place to stand or sit. In a building with a company, its record may give them a name (InteriorPanel). */
export function createStaff(session: InteriorSession, seed = 1): Team {
  const { layout, origin } = session.plan;
  const random = createRandom(seed);
  const people = layout.staff.map((spec, id): Employee => {
    const model = MODELS.find((m) => m.model === spec.model);
    if (!model) throw new Error(`${spec.id}: unknown model ${spec.model}`);
    const x = spec.at[0] + origin[0];
    const z = spec.at[1] + origin[1];
    const heading = (spec.rot * Math.PI) / 180;
    const colours = coloursOf(layout.buildingId, spec.id, id);
    return {
      id, look: { model: model.model, rig: model.rig, ...colours }, x, z, heading, seated: spec.pose === "sit",
      vx: 0, vz: 0, cruise: 0.95 + (id % 3) * 0.08, pace: 0, gait: 0, moving: 0, idle: id * 1.7, gesture: null, gestureTime: 0, gestureWeight: 0, opacity: 1, activity: "stop",
      left: OFFICE_DAY.work.from * random(), goal: null, exit: null, leader: null, followers: [], side: 0, partner: null, standX: x, standZ: z, faceX: x + Math.sin(heading), faceZ: z + Math.cos(heading), reserved: 0,
      aimX: x, aimZ: z, aimArrives: true, aimAge: 0, lane: 0, markX: x, markZ: z, markAge: 0, stuck: 0, alert: createAlert(id),
      y: layout.floors.find((f) => f.id === spec.floor)!.y, spec, way: [], life: null,
    };
  });
  return { people, floors: new Map(), random };
}

/** Finds out where people can walk; spread over frames with inSteps, because it takes some 50 ms for a floor. */
export function* openOffices(team: Team, session: InteriorSession): Generator<undefined, void, void> {
  for (const spec of session.plan.layout.floors) team.floors.set(spec.id, yield* openOffice(session, spec, team.people.filter((p) => p.spec.floor === spec.id)));
}

/** Within this distance somebody standing turns to the visitor and greets. */
const NOTICE = 2.6;

/** Who is standing looks up when the visitor comes near and talks when addressed. Who is typing goes on typing. */
function attend(p: Employee, visitor: { x: number; z: number } | null, addressed: boolean, speaking: boolean, dt: number): void {
  p.idle += dt;
  if (p.seated) return;
  const dx = (visitor?.x ?? 0) - p.x;
  const dz = (visitor?.z ?? 0) - p.z;
  // Whoever leads a meeting goes on with it.
  const near = visitor !== null && !speaking && Math.hypot(dx, dz) < NOTICE;
  const wanted = near ? Math.atan2(dx, dz) : (p.spec.rot * Math.PI) / 180;
  const turn = ((((wanted - p.heading) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  p.heading += turn * (1 - Math.exp(-dt * 4));
  // A wave when somebody comes, talking while the panel is open or the circle listens.
  if (near && !p.aimArrives) {
    p.gesture = "Wave";
    p.gestureTime = 0;
  }
  p.aimArrives = near;
  const talking = addressed || speaking;
  if (talking && p.gesture !== "Talk") {
    p.gesture = "Talk";
    p.gestureTime = 0;
  }
  if (p.gesture) {
    const length = p.gesture === "Talk" ? talkSeconds(p) : GESTURE_SECONDS[p.look.rig][p.gesture];
    p.gestureTime += dt;
    const goesOn = p.gesture === "Talk" && talking;
    if (goesOn && p.gestureTime > length) p.gestureTime -= length;
    const ending = !goesOn && p.gestureTime > length - 0.3;
    p.gestureWeight = Math.max(0, Math.min(1, p.gestureWeight + (ending ? -dt : dt) / 0.3));
    if (ending && p.gestureWeight === 0) p.gesture = null;
  }
}

/** One frame of the staff. Floors nobody can see stand still and cost nothing. Returns the floors where people meet. */
export function stepStaff(team: Team, session: InteriorSession, visitor: (Visitor & { y: number }) | null, addressed: string | null, floors: readonly string[], dt: number): string[] {
  const meetings: string[] = [];
  for (const spec of session.plan.layout.floors) {
    const seen = floors.includes(spec.id);
    const here = team.people.filter((p) => p.spec.floor === spec.id);
    for (const p of here) p.opacity = seen ? 1 : 0;
    if (!seen || here.length === 0) continue;
    const floor = team.floors.get(spec.id) ?? null;
    const guest = visitor && Math.abs(visitor.y - spec.y) < 0.6 ? visitor : null;
    if (floor) stepOffice(session, floor, guest, team.random, dt);
    if (floor?.meeting) meetings.push(spec.id);
    for (const p of here) if (!p.life) attend(p, guest, addressed === p.spec.id, isSpeaking(floor, p), dt);
  }
  return meetings;
}
