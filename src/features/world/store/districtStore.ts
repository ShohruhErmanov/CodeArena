import { create } from "zustand";
import type { DistrictId } from "../config/districts";
import type { AreaId } from "../openworld/areas";

/** Fast travel to a district's entry point or, with `locationId`, to the door of a registered location in it. */
export interface TravelRequest {
  districtId: DistrictId;
  locationId?: string;
}
/** Fast travel to a part of the open world around the city or, with `locationId`, to the door of a place in it. */
export interface AreaTravelRequest {
  areaId: AreaId;
  locationId?: string;
}

interface DistrictState {
  /** District the avatar (explore) or camera target (tour) is in; null on the avenues between. */
  currentId: DistrictId | null;
  /** Part of the open world the player is in; null in the old city. */
  areaId: AreaId | null;
  /** Districts whose assets are currently streamed in. */
  loaded: ReadonlySet<DistrictId>;
  /** Pending fast-travel request; the character system consumes it on its next frame. */
  travelRequest: TravelRequest | AreaTravelRequest | null;
  requestTravel: (districtId: DistrictId, locationId?: string) => void;
  requestAreaTravel: (areaId: AreaId, locationId?: string) => void;
  consumeTravel: () => TravelRequest | AreaTravelRequest | null;
  setCurrent: (id: DistrictId | null, areaId?: AreaId | null) => void;
  setLoaded: (id: DistrictId, loaded: boolean) => void;
}

/** Low-frequency district state: updated only when a boundary is crossed. */
export const useDistrictStore = create<DistrictState>()((set, get) => ({
  currentId: "central-plaza",
  areaId: null,
  loaded: new Set<DistrictId>(["central-plaza"]),
  travelRequest: null,
  requestTravel: (districtId, locationId) => set({ travelRequest: { districtId, locationId } }),
  requestAreaTravel: (areaId, locationId) => set({ travelRequest: { areaId, locationId } }),
  consumeTravel: () => {
    const request = get().travelRequest;
    if (request) set({ travelRequest: null });
    return request;
  },
  setCurrent: (currentId, areaId = null) => {
    if (get().currentId !== currentId || get().areaId !== areaId) set({ currentId, areaId });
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
