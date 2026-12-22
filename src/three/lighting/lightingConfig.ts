import { create } from "zustand";
import { lightModes, type LightMode } from "./atmosphere";

export const useCityLight = create<{ mode: LightMode; cycle: () => void }>((set) => ({
  mode: "day",
  cycle: () => set(({ mode }) => ({ mode: lightModes[(lightModes.indexOf(mode) + 1) % lightModes.length]! })),
}));
