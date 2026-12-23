import { describe, expect, it } from "vitest";
import { getWalkMap } from "../people/walkMap";
import { CAMPUS_SOLIDS } from "./backendCampus";
import { BACKEND_BOUNDS, BACKEND_SOLIDS, footprintOf } from "./backendDistrict";
import { GATE, GATE_CLEARANCE, GATE_SOLIDS } from "./backendGate";
import { BUILDINGS } from "./buildings";
import { AVENUE, surfaceAt } from "./streets";
import { buildCollisionWorld, CITY_PROPS } from "./worldLayout";

describe("Backend entrance arch", () => {
  it("spans the avenue square to it, inside the edge of the district", () => {
    expect(GATE).toMatchObject({ x: 0 });
    expect(GATE.quarterTurns ?? 0).toBe(0);
    expect(footprintOf(GATE)[0]).toBeGreaterThan(AVENUE.walk * 2);
    expect(GATE.z).toBeLessThan(BACKEND_BOUNDS.maxZ);
    expect(BACKEND_BOUNDS.maxZ - GATE.z).toBeLessThan(2);
  });

  it("keeps road and pavements free: only two pillars, both on the grass", () => {
    expect(GATE_SOLIDS).toHaveLength(2);
    for (const s of GATE_SOLIDS) {
      for (const x of [s.minX, s.maxX]) for (const z of [s.minZ, s.maxZ]) expect(surfaceAt(x, z), s.id).toBeNull();
    }
    expect(GATE_CLEARANCE).toBeGreaterThan(5);
    const colliders = buildCollisionWorld(0).colliders.filter((c) => c.id.startsWith("backend-gate-"));
    expect(colliders).toHaveLength(2);
    expect(colliders.every((c) => c.seeThrough)).toBe(true);
    const map = getWalkMap();
    for (const x of [-6, 6]) expect(map.isLineWalkable(x, GATE.z + 2, x, GATE.z - 2), `pavement at ${x}`).toBe(true);
  });

  it("touches no building, campus piece or street furniture", () => {
    const others = [
      ...BACKEND_SOLIDS,
      ...CAMPUS_SOLIDS,
      ...BUILDINGS.map((b) => ({ id: b.id, minX: b.center[0] - b.size[0] / 2, maxX: b.center[0] + b.size[0] / 2, minZ: b.center[1] - b.size[1] / 2, maxZ: b.center[1] + b.size[1] / 2 })),
      ...CITY_PROPS.map((p) => ({ id: p.piece, minX: p.x - 0.3, maxX: p.x + 0.3, minZ: p.z - 0.3, maxZ: p.z + 0.3 })),
    ];
    for (const s of GATE_SOLIDS) for (const o of others) expect(s.minX < o.maxX && s.maxX > o.minX && s.minZ < o.maxZ && s.maxZ > o.minZ, `${s.id} and ${o.id}`).toBe(false);
  });
});
