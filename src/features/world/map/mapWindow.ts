import { create } from "zustand";

/** The code of the full map: loaded when somebody reaches for it. */
export const loadMap = () => import("./WorldMap");

interface MapWindowState {
  /** "closing" keeps the map mounted for its animation. */
  phase: "closed" | "open" | "closing";
  open: () => void;
  close: () => void;
  closed: () => void;
}

/** The full map, opened by the mini-map or, where there is none, by the map button. */
export const useMapWindow = create<MapWindowState>()((set) => ({
  phase: "closed",
  open: () => set({ phase: "open" }),
  close: () => set({ phase: "closing" }),
  closed: () => set({ phase: "closed" }),
}));
