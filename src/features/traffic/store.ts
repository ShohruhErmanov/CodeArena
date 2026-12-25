import { create } from "zustand";
import { persist } from "zustand/middleware";
import { preferenceStorage } from "@/lib/storage";
import type { VehicleLight } from "./signals/controller";

export type TrafficDensity = "low" | "medium" | "high";
export const DENSITIES: readonly TrafficDensity[] = ["low", "medium", "high"];
/** Share of the graphics profile's number of cars, and seconds between two that arrive. */
export const DENSITY: Record<TrafficDensity, { share: number; interval: number }> = {
  low: { share: 0.5, interval: 1 },
  medium: { share: 1, interval: 0.45 },
  high: { share: 1.5, interval: 0.3 },
};

/** How much traffic the player wants. A preference of this browser, like the graphics quality. */
export const useTrafficDensity = create<{ density: TrafficDensity }>()(persist((): { density: TrafficDensity } => ({ density: "medium" }), { name: "codearena.traffic", storage: preferenceStorage }));

/** What the driver's display shows of the light ahead. Written a few times a second, and only when it changes. */
interface LightShown {
  light: VehicleLight | null;
  seconds: number | null;
  holds: boolean;
}
export const useLightAhead = create<LightShown>()(() => ({ light: null, seconds: null, holds: false }));
export function showLightAhead(next: LightShown): void {
  const now = useLightAhead.getState();
  if (now.light !== next.light || now.seconds !== next.seconds || now.holds !== next.holds) useLightAhead.setState(next);
}
