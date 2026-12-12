import { create } from "zustand";
import type { DistrictId } from "../config/districts";

interface DistrictState {
  /** District the avatar (explore) or camera target (tour) is in; null on the avenues between. */
  currentId: DistrictId | null;
  /** Districts whose assets are currently streamed in. */
  loaded: ReadonlySet<DistrictId>;
  /** Pending fast-travel request; the character system consumes it on its next frame. */
  travelRequest: DistrictId | null;
  requestTravel: (id: DistrictId) => void;
  consumeTravel: () => DistrictId | null;
  setCurrent: (id: DistrictId | null) => void;
  setLoaded: (id: DistrictId, loaded: boolean) => void;
}

/** Low-frequency district state: updated only when a boundary is crossed. */
export const useDistrictStore = create<DistrictState>()((set, get) => ({
  currentId: "central-plaza",
  loaded: new Set<DistrictId>(["central-plaza"]),
  travelRequest: null,
  requestTravel: (travelRequest) => set({ travelRequest }),
  consumeTravel: () => {
    const request = get().travelRequest;
    if (request) set({ travelRequest: null });
    return request;
  },
  setCurrent: (currentId) => {
    if (get().currentId !== currentId) set({ currentId });
  },
  setLoaded: (id, isLoaded) => {
    const current = get().loaded;
    if (current.has(id) === isLoaded) return;
    const next = new Set(current);
    if (isLoaded) next.add(id);
    else next.delete(id);
    set({ loaded: next });
  },
}));
