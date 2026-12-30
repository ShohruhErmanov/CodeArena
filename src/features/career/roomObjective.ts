import { COMPUTERS } from "@/features/interiors/computers/computers";
import { ownsHome } from "@/features/interiors/ownedHomes";
import { isHome } from "@/features/interiors/plans";
import { INTERIOR_SPOTS } from "@/features/interiors/spots";
import type { InteriorId } from "@/features/interiors/types";
import type { StepCode } from "./api";
import { objectiveOf } from "./objective";

const AT_THE_COMPUTER: readonly StepCode[] = ["use-computer", "open-profile", "open-wallet", "open-inventory", "read-path", "quiz"];

/** Where in the player's own home a step is done: at the computer, or at the door when it leads outside. Null: nowhere in particular. */
export function roomObjective(id: InteriorId, step: StepCode | null): readonly [x: number, z: number] | null {
  if (!step || !isHome(id) || !ownsHome(id)) return null;
  if (AT_THE_COMPUTER.includes(step)) return COMPUTERS[id][0]?.seat ?? null;
  return step === "leave-home" || objectiveOf(step) ? (INTERIOR_SPOTS[id].find((s) => s.kind === "exit")?.point ?? null) : null;
}
