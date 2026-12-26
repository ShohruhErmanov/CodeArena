import { create } from "zustand";
import type { DistrictId } from "@/features/world/config/districts";
import type { RoadWord } from "@/features/world/climate/roadSurface";
import type { Indicator } from "./state/lights";
import type { DriverPhase, Refusal, VehicleCameraMode } from "./state/vehicleMachine";

export type Gear = "D" | "R" | "N";
export type DriveStatus = "ready" | "driving" | "braking" | "reversing";

/** A driving aid on the dashboard: `none` when the car was built without it. */
export type AidLamp = "none" | "off" | "ready" | "working";

/** What the dashboard says about engine, tyres and road; all of it measured in the simulation. */
export interface DashFacts {
  rpm: number;
  redline: number;
  abs: AidLamp;
  tcs: AidLamp;
  esc: AidLamp;
  /** `limit`: the tyres give all they have. `floating`: they have lost the road to water. */
  traction: "holds" | "limit" | "sliding" | "floating";
  road: RoadWord;
  /** Air, °C. */
  temperature: number;
  /** Speed limit of the road, km/h; null away from the roads. */
  speedLimit: number | null;
}

/**
 * Low-frequency vehicle facts for React (prompt, HUD, camera choice, which districts hold a car).
 * The frame loop writes here only when a value changes; per-frame values stay in the vehicle runtime.
 */
interface VehicleUiState extends DashFacts {
  phase: DriverPhase;
  /** Car whose driver's door the player stands at (on foot only). */
  nearby: { id: string; name: string } | null;
  vehicleId: string | null;
  vehicleName: string | null;
  cockpit: boolean;
  camera: VehicleCameraMode;
  speedKmh: number;
  gear: Gear;
  /** Gear the automatic gearbox is in while in D, from 1. */
  forwardGear: number;
  status: DriveStatus;
  handbrake: boolean;
  headlights: boolean;
  indicator: Indicator;
  cabinLight: boolean;
  /** Latest refusal to show ("moving", "blocked"…), with a counter so the same notice can show again. */
  notice: { reason: Refusal; serial: number } | null;
  /** District each car stands in (null outside every district), for streaming its model. */
  districts: Record<string, DistrictId | null>;
  /** Grows when a car of the player comes into the world or leaves it. */
  fleet: number;
  /** Colours of the player's own cars from the auto service, by car; null: as it was sold. */
  paints: Record<string, string | null>;
  set: (patch: Partial<Omit<VehicleUiState, "set" | "notify" | "setDistrict" | "setPaint">>) => void;
  notify: (reason: Refusal) => void;
  setDistrict: (id: string, district: DistrictId | null) => void;
  setPaint: (id: string, paint: string | null) => void;
}

export const useVehicleStore = create<VehicleUiState>()((set, get) => ({
  phase: "onFoot",
  nearby: null,
  vehicleId: null,
  vehicleName: null,
  cockpit: false,
  camera: "thirdPerson",
  speedKmh: 0,
  gear: "N",
  forwardGear: 1,
  rpm: 0,
  redline: 6500,
  abs: "ready",
  tcs: "ready",
  esc: "ready",
  traction: "holds",
  road: "dry",
  temperature: 15,
  speedLimit: null,
  status: "ready",
  handbrake: false,
  headlights: false,
  indicator: "off",
  cabinLight: false,
  notice: null,
  districts: {},
  fleet: 0,
  paints: {},
  set: (patch) => {
    const state = get();
    const changed = (Object.keys(patch) as Array<keyof typeof patch>).some((k) => {
      const next = patch[k];
      const current = state[k];
      if (k === "nearby") return (next as VehicleUiState["nearby"])?.id !== (current as VehicleUiState["nearby"])?.id;
      return next !== current;
    });
    if (changed) set(patch);
  },
  notify: (reason) => set({ notice: { reason, serial: (get().notice?.serial ?? 0) + 1 } }),
  setDistrict: (id, district) => {
    if (get().districts[id] === district && id in get().districts) return;
    set({ districts: { ...get().districts, [id]: district } });
  },
  setPaint: (id, paint) => {
    if ((get().paints[id] ?? null) !== paint) set({ paints: { ...get().paints, [id]: paint } });
  },
}));
