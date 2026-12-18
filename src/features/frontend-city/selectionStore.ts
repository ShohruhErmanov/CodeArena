import { create } from "zustand";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";

/** Interaction id of a lesson building (shared with the location registry). */
export const lessonLocationId = (lesson: number) => `frontend-lesson-${lesson}`;

/** Lesson number of a lesson building's interaction id, or null for any other location. */
export function lessonOfLocation(id: string | null): number | null {
  const match = id ? /^frontend-lesson-(\d+)$/.exec(id) : null;
  return match ? Number(match[1]) : null;
}

interface SelectionState {
  /** Challenge shown in the open lesson panel; null shows the lesson's list. */
  challengeCode: string | null;
  select: (code: string | null) => void;
}

/** Which challenge the lesson panel shows. Panel-only UI state, never progress. */
export const useSelectionStore = create<SelectionState>()((set) => ({
  challengeCode: null,
  select: (challengeCode) => set({ challengeCode }),
}));

/** Opens a lesson building's panel, optionally on one of its challenges (a click on its beacon). */
export function openLesson(lesson: number, challengeCode: string | null = null): void {
  useSelectionStore.getState().select(challengeCode);
  useInteractionStore.getState().open(lessonLocationId(lesson));
}
