import { create } from "zustand";

/** Low-frequency facts for the interface; per-frame values live in systems/interiorState.ts. */
export type InteriorPhase = "outside" | "entering" | "inside" | "leaving";
export type LoadState = "none" | "loading" | "ready" | "error";

export type NoticeId = "blocked" | "signIn" | "brewing" | "coffeeReady" | "loading" | "unavailable";

interface InteriorUiState {
  phase: InteriorPhase;
  /** Building whose rooms are loaded or being loaded. */
  companyId: string | null;
  load: LoadState;
  /** Raised to try a failed load again. */
  attempt: number;
  floorId: string | null;
  roomId: string | null;
  lift: { phase: "idle" | "closing" | "moving" | "opening"; floorId: string; inside: boolean } | null;
  notice: { id: NoticeId; serial: number } | null;
  /** Floors in sight where the staff is meeting right now. */
  meetings: readonly string[];
  /** Merges only what differs, so calling it every frame renders nothing. */
  set: (patch: Partial<Omit<InteriorUiState, "set" | "notify" | "retry">>) => void;
  notify: (id: NoticeId) => void;
  retry: () => void;
}

const same = (a: unknown, b: unknown): boolean =>
  a === b || (typeof a === "object" && typeof b === "object" && a !== null && b !== null && JSON.stringify(a) === JSON.stringify(b));

export const useInteriorStore = create<InteriorUiState>()((set, get) => ({
  phase: "outside",
  companyId: null,
  load: "none",
  attempt: 0,
  floorId: null,
  roomId: null,
  lift: null,
  notice: null,
  meetings: [],
  set: (patch) => {
    const state = get();
    const changed = Object.entries(patch).filter(([key, value]) => !same(state[key as keyof InteriorUiState], value));
    if (changed.length > 0) set(Object.fromEntries(changed));
  },
  notify: (id) => set((s) => ({ notice: { id, serial: (s.notice?.serial ?? 0) + 1 } })),
  retry: () => set((s) => ({ attempt: s.attempt + 1, load: "loading" })),
}));
