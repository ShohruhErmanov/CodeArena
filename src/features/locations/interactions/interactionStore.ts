import { create } from "zustand";
import { setInputEnabled } from "@/features/character/input/inputStore";

interface InteractionState {
  /** Location the avatar is standing at (prompt visible). Changes only on enter/leave. */
  nearbyId: string | null;
  /** Location whose panel is open. Movement is paused while one is open. */
  openId: string | null;
  setNearby: (id: string | null) => void;
  open: (id: string) => void;
  close: () => void;
}

export const useInteractionStore = create<InteractionState>()((set, get) => ({
  nearbyId: null,
  openId: null,
  setNearby: (nearbyId) => {
    if (get().nearbyId !== nearbyId) set({ nearbyId });
  },
  open: (openId) => {
    setInputEnabled(false);
    set({ openId });
  },
  close: () => {
    if (get().openId === null) return;
    setInputEnabled(true);
    set({ openId: null });
  },
}));
