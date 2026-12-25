import { create } from "zustand";

/** Development only (or `?debug`): F8 shows and hides the traffic's inner life. Never on by itself. */
export const useTrafficDebug = create<{ on: boolean; selected: number | null }>()(() => ({ on: false, selected: null }));
