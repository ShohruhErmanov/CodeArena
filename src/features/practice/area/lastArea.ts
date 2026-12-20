import { create } from "zustand";
import { persist } from "zustand/middleware";
import { preferenceStorage } from "@/lib/storage";
import type { AreaTrack } from "./areas";

/**
 * The technology opened last, so the Practice link continues it instead of asking again.
 * Learners choose another one in the city. The curriculum starts with HTML.
 */
export const useLastArea = create<{ track: AreaTrack }>()(
  persist((): { track: AreaTrack } => ({ track: "HTML" }), { name: "codearena.practice-area", storage: preferenceStorage }),
);
