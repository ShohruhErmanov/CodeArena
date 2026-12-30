import { create } from "zustand";
import { inputStore, setInputEnabled } from "@/features/character/input/inputStore";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useComputerStore } from "./computers/computerStore";
import type { InteriorId } from "./types";

/** How long the screen takes to go dark and to clear again, ms. */
export const FADE_MS = 380;
/** A room that has not appeared by then is given up: the player stays outside. */
export const LOAD_TIMEOUT_MS = 45_000;

/** idle: walking. closing: the screen goes dark. loading: dark, the other side is being built. opening: it clears. */
export type TransitionPhase = "idle" | "closing" | "loading" | "opening";

interface InteriorState {
  /** The room the player is in; null in the city. */
  insideId: InteriorId | null;
  phase: TransitionPhase;
  /** Where the running transition leads; null is the city. */
  targetId: InteriorId | null;
  /** The last attempt failed: the building's door says so. */
  failed: boolean;
  /** The room is built under the loading screen of the city: the player begins in it. */
  starting: boolean;
  enter: (id: InteriorId) => void;
  /** Begins in a room, instead of coming in from the street. */
  begin: (id: InteriorId) => void;
  leave: () => void;
  /** The scene has drawn the other side. */
  ready: () => void;
  /** The room could not be loaded. */
  fail: () => void;
  /** Out at once, without a transition (fast travel, the tour camera). */
  reset: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;
function after(ms: number, run: () => void): void {
  clearTimeout(timer);
  timer = setTimeout(run, ms);
}

export const useInteriorStore = create<InteriorState>()((set, get) => {
  const go = (targetId: InteriorId | null) => {
    if (get().phase !== "idle" || get().insideId === targetId) return;
    useInteractionStore.getState().close();
    setInputEnabled(false);
    set({ phase: "closing", targetId, failed: false });
    after(FADE_MS, () => {
      useInteractionStore.getState().setNearby(null);
      set({ phase: "loading", insideId: targetId });
      after(LOAD_TIMEOUT_MS, () => get().fail());
    });
  };
  return {
    insideId: null,
    phase: "idle",
    targetId: null,
    failed: false,
    starting: false,
    enter: (id) => go(id),
    begin: (id) => {
      if (get().phase !== "idle" || get().insideId) return;
      useInteractionStore.getState().close();
      useInteractionStore.getState().setNearby(null);
      setInputEnabled(false);
      set({ phase: "loading", insideId: id, targetId: id, failed: false, starting: true });
      after(LOAD_TIMEOUT_MS, () => get().fail());
    },
    leave: () => go(null),
    ready: () => {
      if (get().phase !== "loading") return;
      set({ phase: "opening", starting: false });
      after(FADE_MS, () => {
        set({ phase: "idle" });
        setInputEnabled(true);
      });
    },
    fail: () => {
      if (get().insideId === null && get().phase === "loading") return get().ready();
      if (get().insideId === null) return;
      // The city is still there, so it can open at once.
      set({ insideId: null, targetId: null, failed: true, phase: "loading" });
      get().ready();
    },
    reset: () => {
      useComputerStore.getState().reset();
      if (get().phase === "idle" && get().insideId === null) return;
      clearTimeout(timer);
      set({ insideId: null, targetId: null, phase: "idle", starting: false });
      if (!inputStore.getState().enabled && useInteractionStore.getState().openId === null) setInputEnabled(true);
    },
  };
});
