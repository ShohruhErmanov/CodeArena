import { create } from "zustand";
import { persist } from "zustand/middleware";
import { preferenceStorage } from "@/lib/storage";
import type { Aids } from "./physics/chassis";

/**
 * Anti-lock brakes, traction control and stability control as the driver has set them. They change the forces, not only
 * the lamps; a car that was built without one of them (config/profiles.ts) drives without it whatever is chosen here.
 */
export const useAids = create<Aids>()(persist((): Aids => ({ abs: true, tcs: true, esc: true }), { name: "codearena.driving-aids", storage: preferenceStorage }));

export function toggleAid(aid: keyof Aids): void {
  useAids.setState((s) => ({ [aid]: !s[aid] }));
}
