import { create } from "zustand";
import type { ScooterPhase } from "./runtime";

interface ScooterUi {
  phase: ScooterPhase;
  /** The player stands beside it and may get on. */
  nearby: boolean;
  speedKmh: number;
  /** No room to get on or off; `serial` changes with every refusal. */
  noRoom: number;
  set: (next: Partial<Pick<ScooterUi, "phase" | "nearby" | "speedKmh">>) => void;
  refuse: () => void;
}

/** What the page shows of the scooter; the ride itself is in runtime.ts. */
export const useScooterStore = create<ScooterUi>()((set, get) => ({
  phase: "parked",
  nearby: false,
  speedKmh: 0,
  noRoom: 0,
  set: (next) => {
    const now = get();
    if ((Object.keys(next) as Array<keyof typeof next>).some((key) => next[key] !== now[key])) set(next);
  },
  refuse: () => set({ noRoom: get().noRoom + 1 }),
}));
