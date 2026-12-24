import { describe, expect, it } from "vitest";
import { groundHeightAt, resolveCircle, type BoxCollider } from "@/features/character/physics/collision";
import { MODELS } from "@/features/world/people/look";
import { BUILDINGS_BY_ID } from "@/features/world/config/buildings";
import { interiors } from "@/i18n/messages/interiors";
import type { CompanyInterior } from "./data/companies";
import { FOOTPRINTS } from "./data/footprints";
import { floorOf, floorRect, planInterior, roomAt } from "./systems/interiorPlan";
import type { InteriorLayout, ItemSpec } from "./types";

/** Every layout file, whoever wrote it: what a visitor would trip over is found here and not in the browser. */
const layouts = Object.values(import.meta.glob("./data/*.layout.json", { eager: true, import: "default" })) as unknown as InteriorLayout[];
const BODY = 0.24;
const CELL = 0.1;
const STEP = 0.4;

/** A chair may stand under a table and a printer on a cupboard; these pairs may share space. */
const SEATS = new Set(["task-chair", "executive-chair", "meeting-chair", "cafe-chair", "stool", "gaming-chair"]);
const TABLES = new Set(["workstation", "ops-console", "meeting-table", "board-table", "cafe-table", "community-table", "class-desk", "battle-desk", "executive-desk", "reception-desk", "lab-bench"]);

function planOf(layout: InteriorLayout) {
  const plan = planInterior({ id: layout.buildingId, layout } as CompanyInterior, [0, 0]);
  // Doors stand open for the walk; walls and furniture stay.
  const doors = new Set([...plan.doors.map((d) => d.collider), ...plan.liftDoors.map((d) => d.collider)]);
  plan.world.colliders = plan.world.colliders.filter((c) => !doors.has(c as BoxCollider));
  return plan;
}

/** Everywhere a visitor gets on foot from the given points, stairs included. */
function walkable(plan: ReturnType<typeof planOf>, starts: readonly (readonly [number, number, number])[]) {
  const seen = new Map<string, readonly [number, number, number]>();
  const open = starts.map(([x, z, y]) => [Math.round(x / CELL), Math.round(z / CELL), y] as [number, number, number]);
  while (open.length > 0) {
    const [i, j, from] = open.pop()!;
    const [x, z] = [i * CELL, j * CELL];
    const y = groundHeightAt(plan.world, x, z, from + STEP);
    if (!Number.isFinite(y) || Math.abs(y - from) > STEP + 0.01) continue;
    const key = `${i},${j},${Math.floor(y / 1.2)}`;
    if (seen.has(key) || resolveCircle(plan.world, x, z, BODY, y, STEP).collided) continue;
    seen.set(key, [x, z, y]);
    open.push([i + 1, j, y], [i - 1, j, y], [i, j + 1, y], [i, j - 1, y]);
  }
  return [...seen.values()];
}

const right = (item: ItemSpec) => (item.rot ?? 0) % 90 === 0;

describe.each(layouts.map((l) => [l.buildingId, l] as const))("%s", (id, layout) => {
  const plan = planOf(layout);
  const { lift } = layout;
  const flights = layout.stairs?.flights ?? [];

  it("belongs to a building and names only what exists", () => {
    expect(BUILDINGS_BY_ID.has(id)).toBe(true);
    for (const things of [[...layout.items, ...layout.staff, ...layout.doors, ...(layout.platforms ?? [])], [...layout.interactions, ...layout.doors], layout.walls]) {
      const ids = things.map((x) => x.id);
      expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    }
    for (const x of [...layout.items, ...layout.staff, ...layout.interactions, ...layout.rooms]) floorOf(layout, x.floor);
    for (const door of layout.doors) {
      const wall = layout.walls.find((w) => w.id === door.wall && w.floor)!;
      const [a, b] = wall.from[1] === wall.to[1] ? [wall.from[0], wall.to[0]] : [wall.from[1], wall.to[1]];
      expect(door.at - 0.5, door.id).toBeGreaterThanOrEqual(a - 0.001);
      expect(door.at + 0.5, door.id).toBeLessThanOrEqual(b + 0.001);
    }
    for (const o of layout.interactions) if (o.staff) expect(layout.staff.some((s) => s.id === o.staff), o.id).toBe(true);
    for (const s of layout.staff) expect(MODELS.some((m) => m.model === s.model), s.id).toBe(true);
    const missing = [
      ...layout.floors.filter((f) => !(f.id in interiors.en.floors)).map((f) => `floor ${f.id}`),
      ...layout.rooms.filter((r) => !(r.id in interiors.en.rooms)).map((r) => `room ${r.id}`),
      ...layout.staff.filter((s) => !(s.role in interiors.en.roles)).map((s) => `role ${s.role}`),
      ...layout.interactions.filter((o) => !(o.kind in interiors.en.actions)).map((o) => `action ${o.kind}`),
    ];
    expect([...new Set(missing)]).toEqual([]);
  });

  it("has its furniture inside, out of the walls and out of other furniture", () => {
    const problems: string[] = [];
    const colliderOf = new Map(plan.world.colliders.map((c) => [c.id, c]));
    const walls = plan.world.colliders.filter((c): c is BoxCollider => c.kind === "box" && !c.passable && !layout.items.some((i) => `${id}:${i.id}` === c.id) && !layout.platforms?.some((p) => `${id}:${p.id}` === c.id));
    const boxes = layout.items.flatMap((item) => {
      const c = colliderOf.get(`${id}:${item.id}`);
      if (!c || c.kind === "segment") return [];
      if (c.kind === "cylinder") return [{ item, rect: [c.x - c.radius * 0.85, c.z - c.radius * 0.85, c.x + c.radius * 0.85, c.z + c.radius * 0.85] as const, y: [c.minY ?? 0, c.height] as const }];
      // A turned piece blocks its bounding box; the piece itself stays well inside it.
      const [w, d] = right(item) ? [0, 0] : [(c.maxX - c.minX) * 0.22, (c.maxZ - c.minZ) * 0.22];
      return [{ item, rect: [c.minX + w, c.minZ + d, c.maxX - w, c.maxZ - d] as const, y: [c.minY ?? 0, c.height] as const }];
    });
    const deep = (a: readonly number[], b: readonly number[]) => Math.min(a[2]! - b[0]!, b[2]! - a[0]!, a[3]! - b[1]!, b[3]! - a[1]!);
    boxes.forEach(({ item, rect, y }, i) => {
      const floor = floorOf(layout, item.floor);
      const [x0, z0, x1, z1] = floorRect(floor);
      if (floor.round) {
        const far = Math.max(...[rect[0], rect[2]].flatMap((x) => [rect[1], rect[3]].map((z) => Math.hypot(x, z))));
        if (far > floor.round + 0.1) problems.push(`${item.id} stands ${(far - floor.round).toFixed(2)} outside the ring`);
      } else if (rect[0] < x0 - 0.06 || rect[1] < z0 - 0.06 || rect[2] > x1 + 0.06 || rect[3] > z1 + 0.06) problems.push(`${item.id} at ${item.at} leaves ${floor.id}`);
      for (const w of walls) {
        if (w.id.includes("-ring-")) continue;
        const d = deep(rect, [w.minX, w.minZ, w.maxX, w.maxZ]);
        if (d > 0.07 && y[0] < w.height - 0.1 && y[1] > (w.minY ?? 0) + 0.1) problems.push(`${item.id} at ${item.at} is ${d.toFixed(2)} in ${w.id.split(":")[1]}`);
      }
      for (const other of boxes.slice(i + 1)) {
        const pair = [item.piece, other.item.piece];
        if (pair.some((p) => SEATS.has(p)) && pair.some((p) => TABLES.has(p))) continue;
        const d = deep(rect, other.rect);
        if (d > 0.06 && y[0] < other.y[1] - 0.05 && y[1] > other.y[0] + 0.05) problems.push(`${item.id} at ${item.at} and ${other.item.id} at ${other.item.at} overlap ${d.toFixed(2)}`);
      }
      for (const void_ of floor.voids ?? []) if (deep(rect, void_) > 0.05) problems.push(`${item.id} hangs over an opening`);
    });
    for (const s of layout.staff.filter((p) => p.pose === "sit")) {
      if (!layout.items.some((i) => i.floor === s.floor && SEATS.has(i.piece) && Math.hypot(i.at[0] - s.at[0], i.at[1] - s.at[1]) < 0.16)) {
        const near = layout.items.filter((i) => i.floor === s.floor && SEATS.has(i.piece)).sort((a, b) => Math.hypot(a.at[0] - s.at[0], a.at[1] - s.at[1]) - Math.hypot(b.at[0] - s.at[0], b.at[1] - s.at[1]))[0];
        problems.push(`${s.id} sits at ${s.at} without a chair; the nearest is at ${near?.at} rot ${near?.rot}`);
      }
    }
    for (const i of layout.items) if (i.y === undefined && !FOOTPRINTS[i.piece] && !["entrance-mat", "rug", "turnstile", "beanbag"].includes(i.piece)) problems.push(`${i.id}: a loose piece without a height`);
    expect(problems).toEqual([]);
  });

  it("lets a visitor reach every room, thing and door on foot, and every storey by its stairs or lift", () => {
    const ground = layout.floors[0]!;
    const byStairs = new Set([ground.id, ...flights.flatMap((f) => [f.from, f.to])]);
    // A storey only the lift serves is entered from its lift lobby.
    const starts = [[...layout.entrance.inside, ground.y], ...layout.floors.filter((f) => !byStairs.has(f.id)).map((f) => [lift!.center[0], lift!.lobbyZ, f.y])] as [number, number, number][];
    const cells = walkable(plan, starts);
    const problems: string[] = [];
    for (const floor of layout.floors) {
      const here = cells.filter(([, , y]) => y > floor.y - 0.1 && y < floor.y + 1.3);
      if (here.length * CELL * CELL < 8) problems.push(`${floor.id}: only ${(here.length * CELL * CELL).toFixed(1)} m² reached`);
      const near = (x: number, z: number) => Math.min(...here.map(([cx, cz]) => Math.hypot(cx - x, cz - z)));
      for (const o of layout.interactions.filter((i) => i.floor === floor.id)) {
        const d = near(...o.at);
        if (d > o.radius * 0.6) problems.push(`${o.id} at ${o.at}: the nearest free place is ${d.toFixed(2)} away`);
      }
      for (const room of layout.rooms.filter((r) => r.floor === floor.id)) {
        const area = here.filter(([x, z]) => roomAt(layout, floor.id, x, z)?.id === room.id).length * CELL * CELL;
        if (area < 2) problems.push(`${floor.id}/${room.id}: only ${area.toFixed(1)} m² to stand on`);
      }
      if (lift && near(lift.center[0], lift.lobbyZ) > 0.15) problems.push(`${floor.id}: no way to the lift`);
      for (const { spec, floor: on, middle } of plan.doors) if (on === floor && near(middle[0], middle[1]) > 0.1) problems.push(`${spec.id} cannot be passed`);
    }
    expect(problems).toEqual([]);
  });
});
