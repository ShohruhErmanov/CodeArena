import { describe, expect, it } from "vitest";
import { createCharacterState, stepCharacter } from "@/features/character/controllers/characterController";
import { findNearestInteractable } from "@/features/locations/interactions/proximity";
import { INTERACTIVE_LOCATIONS } from "@/features/locations/registry/locations";
import { BUILDINGS } from "@/features/world/config/buildings";
import { QUALITY_PROFILES } from "@/features/world/config/quality";
import { buildCollisionWorld } from "@/features/world/config/worldLayout";

describe.each(Object.values(QUALITY_PROFILES))("$tier pedestrian access", (profile) => {
  const world = buildCollisionWorld(profile.cityBlockCount);
  it.each(BUILDINGS)("keeps $name reachable while stopping the player at its facade", (building) => {
    const door = INTERACTIVE_LOCATIONS.find((l) => l.buildingId === building.id)!;
    const [x, z] = door.point;
    const player = createCharacterState(x, z, Math.PI, world);
    const front = building.center[1] + building.size[1] / 2;
    let hit = false;
    let landed = false;
    for (let i = 0; i < 120; i++) {
      const events = stepCharacter(player, { x: 0, y: 1, sprint: i >= 20, jumpPressed: i === 20 }, 0, 1 / 60, world);
      hit ||= events.collided;
      landed ||= events.landed;
      expect(player.z).toBeGreaterThan(front);
    }
    expect(hit && landed).toBe(true);
    expect(player.z).toBeLessThan(front + 1);
    expect(findNearestInteractable(INTERACTIVE_LOCATIONS, player.x, player.z)?.id).toBe(door.id);
  });
});
