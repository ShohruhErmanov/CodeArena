import { playerSpot, viewYaw } from "@/features/character/playerSpot";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { ownsHome } from "@/features/interiors/ownedHomes";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useMapWindow } from "@/features/world/map/mapWindow";
import type { Mission, StepCode } from "./api";
import { objectiveOf } from "./objective";

/** Metres to walk and radians to turn before "take a few steps" and "look around" count. */
const WALK = 6;
const TURN = 0.9;
/** More than this between two looks, metres, is fast travel or a car, not walking. */
const STRIDE = 3;

/**
 * Sees what the player does in the city, for the steps nothing else reports. Called a few times a second; it reads stores
 * and the player's place, and changes nothing.
 */
export function createWatch(): (mission: Mission) => StepCode[] {
  let last: { x: number; z: number; yaw: number } | null = null;
  let [walked, turned] = [0, 0];
  const done: Partial<Record<StepCode, () => boolean>> = {
    move: () => walked >= WALK,
    look: () => turned >= TURN,
    "open-map": () => useMapWindow.getState().phase === "open",
    "go-home": () => ownsHome(useInteriorStore.getState().insideId ?? ""),
  };
  return (mission) => {
    const spot = playerSpot();
    const yaw = viewYaw();
    if (spot && yaw !== null) {
      const moved = last ? Math.hypot(spot.x - last.x, spot.z - last.z) : 0;
      if (last && moved < STRIDE) {
        walked += moved;
        turned += Math.abs(yaw - last.yaw);
      }
      last = { x: spot.x, z: spot.z, yaw };
    }
    const nearby = useInteractionStore.getState().nearbyId;
    return mission.steps.slice(mission.step).filter((step) => done[step]?.() ?? (step.startsWith("visit-") && nearby !== null && objectiveOf(step)?.id === nearby));
  };
}
