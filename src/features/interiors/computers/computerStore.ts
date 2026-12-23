import { create } from "zustand";
import { setInputEnabled } from "@/features/character/input/inputStore";

/** idle: walking. entering: the camera goes to the screen. using: the screen fills the window. leaving: back again. */
export type ComputerPhase = "idle" | "entering" | "using" | "leaving";

interface ComputerState {
  phase: ComputerPhase;
  /** The computer of the running phase; null while idle. */
  computerId: string | null;
  use: (id: string) => void;
  /** Stand up. Works at any moment, also half way to the screen. */
  leave: () => void;
  /** The camera has arrived where the phase leads. */
  arrive: () => void;
  /** Back to walking at once (fast travel, the tour camera, another page). */
  reset: () => void;
}

export const useComputerStore = create<ComputerState>()((set, get) => ({
  phase: "idle",
  computerId: null,
  use: (computerId) => {
    if (get().phase !== "idle") return;
    setInputEnabled(false);
    set({ phase: "entering", computerId });
  },
  leave: () => {
    if (get().phase === "entering" || get().phase === "using") set({ phase: "leaving" });
  },
  arrive: () => {
    if (get().phase === "entering") set({ phase: "using" });
    else if (get().phase === "leaving") get().reset();
  },
  reset: () => {
    if (get().phase === "idle") return;
    set({ phase: "idle", computerId: null });
    setInputEnabled(true);
  },
}));
