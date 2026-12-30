import { CURRENT_PHASE, TUTORIAL, type TutorialMission } from "../../../config/tutorial.js";

export interface MissionRow {
  mission: string;
  status: "IN_PROGRESS" | "COMPLETED" | "SKIPPED";
  step: number;
  completedAt: Date | null;
}

/** CLOSED: opens with a later phase. LOCKED: an earlier mission comes first. */
export type MissionState = "CLOSED" | "LOCKED" | "AVAILABLE" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";

export interface MissionView {
  code: string;
  steps: readonly string[];
  /** Steps done so far. */
  step: number;
  state: MissionState;
  reward: number;
  /** Completed at least once, also while it is replayed: the reward has been paid. */
  completedAt: Date | null;
  phase: number;
}

export const missionByCode = (code: string): TutorialMission | undefined => TUTORIAL.find((m) => m.code === code);

/**
 * All missions as the player sees them. One is open at a time: the first that is not finished, or an earlier one that is
 * being replayed.
 */
export function missionViews(rows: readonly MissionRow[], phase = CURRENT_PHASE): MissionView[] {
  let open = true;
  return TUTORIAL.map(({ code, steps, reward, phase: opens }) => {
    const row = rows.find((r) => r.mission === code);
    const finished = row?.status === "COMPLETED" || row?.status === "SKIPPED";
    let state: MissionState;
    if (row && finished) state = row.status;
    else if (opens > phase) state = "CLOSED";
    else state = open ? (row ? "IN_PROGRESS" : "AVAILABLE") : "LOCKED";
    if (!finished) open = false;
    // A mission begun when it had more steps waits at its last one now.
    return { code, steps, reward, phase: opens, step: Math.min(row?.step ?? 0, finished ? steps.length : steps.length - 1), state, completedAt: row?.completedAt ?? null };
  });
}

/** The mission to play now; null when everything that is open has been finished or skipped. */
export const currentMission = (views: readonly MissionView[]): MissionView | null => views.find((m) => m.state === "AVAILABLE" || m.state === "IN_PROGRESS") ?? null;
