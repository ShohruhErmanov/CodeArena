import { create } from "zustand";
import type { SlotCode } from "./types";

/** A bought thing that stands in its owner's home. */
export interface HomeItem {
  code: string;
  slot: SlotCode;
}
/** Which homes are the player's, the one they live in, and what they have put in it. features/housing writes it from the server's answer. */
export interface OwnedHomes {
  owned: readonly string[];
  current: string;
  items: readonly HomeItem[];
}

export const NO_HOMES: OwnedHomes = { owned: ["starter-home"], current: "starter-home", items: [] };
export const useOwnedHomes = create<OwnedHomes>()(() => NO_HOMES);
export const ownsHome = (id: string): boolean => useOwnedHomes.getState().owned.includes(id);
