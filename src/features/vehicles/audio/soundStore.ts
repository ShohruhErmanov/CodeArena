import { create } from "zustand";
import { persist } from "zustand/middleware";
import { preferenceStorage } from "@/lib/storage";

interface VehicleSound {
  on: boolean;
}

/** Whether cars are heard. A preference of this browser, like the language. */
export const useVehicleSound = create<VehicleSound>()(persist((): VehicleSound => ({ on: true }), { name: "codearena.vehicle-sound", storage: preferenceStorage }));

export function toggleVehicleSound(): void {
  useVehicleSound.setState((s) => ({ on: !s.on }));
}
