import { create } from "zustand";
import { refreshWallet } from "@/features/economy/store";
import { inputStore, setInputEnabled } from "@/features/character/input/inputStore";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import type { OwnedCarCode } from "@/three/loaders/assetRegistry";
import { vehiclesApi, type Currency, type Garage, type OwnedVehicle, type VehicleBrand, type VehicleModel, type VehiclePlace } from "./api";

export type StaffRole = "receptionist" | "advisor" | "manager" | "specialist";
/** What the player looks at: talking to somebody of a dealership, its cars, or the own garage. */
export type GarageView =
  | { kind: "talk"; brand: VehicleBrand; role: StaffRole; staffId: string }
  | { kind: "shop"; brand: VehicleBrand; model: OwnedCarCode | null }
  | { kind: "garage"; vehicleId: string | null };

/** The 3D world, while there is one. */
export interface WorldBridge {
  /** A safe place near the player, or null. */
  findPlace: (model: OwnedCarCode) => VehiclePlace | null;
  /** The player sits in the own car, or is getting in or out. */
  inOwnCar: () => boolean;
}

/** Failures the client finds itself; everything else is told by the server, in the player's language. */
export type LocalProblem = "no3D" | "getOut" | "noPlace";
export type Problem = { local: LocalProblem } | { text: string };
export type News = { kind: "delivered" | "parked"; name: string; serial: number };

interface GarageState {
  catalog: VehicleModel[] | null;
  garage: Garage | null;
  /** Neither is known yet: loading, or the server did not answer. */
  problem: Problem | null;
  view: GarageView | null;
  busy: boolean;
  /** The vehicle just bought, until another one is looked at. */
  bought: string | null;
  news: News | null;
  /** Grows with every delivery: the same car may be called to another place. */
  deliveries: number;
  bridge: WorldBridge | null;
  open: (view: GarageView) => void;
  close: () => void;
  load: () => Promise<void>;
  /** The garage belongs to the account: forget it when the account changes. */
  forget: () => void;
  /** The vehicle that has just been repainted. */
  painted: string | null;
  buy: (model: OwnedCarCode, payWith: Currency) => Promise<void>;
  repaint: (vehicle: OwnedVehicle, color: string) => Promise<void>;
  spawn: (vehicle: OwnedVehicle) => Promise<void>;
  park: (vehicle: OwnedVehicle) => Promise<void>;
  setBridge: (bridge: WorldBridge | null) => void;
  notePlace: (id: string, place: VehiclePlace) => void;
}

/** Whether opening the window paused the player: only then does closing it resume. */
let paused = false;
/** Answers for an account that has signed out since are dropped. */
let account = 0;

export const useGarageStore = create<GarageState>()((set, get) => {
  const act = async (work: () => Promise<void>) => {
    if (get().busy) return;
    set({ busy: true, problem: null });
    const asked = account;
    try {
      await work();
    } catch (error) {
      if (asked !== account) return;
      set({ problem: { text: describeApiError(error) } });
      // The server knows better what this account owns, for example after a purchase in another tab.
      if (error instanceof ApiRequestError && error.status >= 400 && error.status < 500) await get().load();
    } finally {
      set({ busy: false });
    }
  };
  return {
    catalog: null,
    garage: null,
    problem: null,
    view: null,
    busy: false,
    bought: null,
    painted: null,
    news: null,
    deliveries: 0,
    bridge: null,
    open: (view) => {
      if (!get().view && inputStore.getState().enabled) {
        paused = true;
        setInputEnabled(false);
      }
      set({ view, problem: null, bought: null });
      if (!get().catalog || !get().garage) void get().load();
    },
    close: () => {
      set({ view: null, problem: null, bought: null });
      if (paused) setInputEnabled(true);
      paused = false;
    },
    load: async () => {
      const asked = account;
      const [catalog, garage] = await Promise.allSettled([vehiclesApi.catalog(), vehiclesApi.mine()]);
      if (catalog.status === "fulfilled") set({ catalog: catalog.value });
      else set({ problem: { text: describeApiError(catalog.reason) } });
      // Signed out there is no garage, and that is no problem.
      if (garage.status === "fulfilled" && asked === account) set({ garage: garage.value });
    },
    forget: () => {
      account += 1;
      set({ garage: null, bought: null, painted: null, news: null });
    },
    buy: (model, payWith) =>
      act(async () => {
        const asked = account;
        const { purchasedId, xpBalance, vehicles } = await vehiclesApi.purchase(model, payWith);
        if (asked !== account) return;
        set({ garage: { xpBalance, vehicles }, bought: purchasedId });
        refreshWallet();
      }),
    repaint: (vehicle, color) =>
      act(async () => {
        set({ painted: null });
        const asked = account;
        const garage = await vehiclesApi.paint(vehicle.id, color);
        if (asked !== account) return;
        set({ garage, painted: vehicle.id });
        refreshWallet();
      }),
    spawn: (vehicle) =>
      act(async () => {
        const { bridge } = get();
        if (!bridge) return set({ problem: { local: "no3D" } });
        if (bridge.inOwnCar()) return set({ problem: { local: "getOut" } });
        const place = bridge.findPlace(vehicle.model.code);
        if (!place) return set({ problem: { local: "noPlace" } });
        const asked = account;
        const garage = await vehiclesApi.spawn(vehicle.id, place);
        if (asked !== account) return;
        set({ garage, deliveries: get().deliveries + 1, news: { kind: "delivered", name: vehicle.model.name, serial: (get().news?.serial ?? 0) + 1 } });
        get().close();
      }),
    park: (vehicle) =>
      act(async () => {
        if (get().bridge?.inOwnCar()) return set({ problem: { local: "getOut" } });
        const asked = account;
        const garage = await vehiclesApi.park(vehicle.id);
        if (asked === account) set({ garage, news: { kind: "parked", name: vehicle.model.name, serial: (get().news?.serial ?? 0) + 1 } });
      }),
    setBridge: (bridge) => set({ bridge }),
    notePlace: (id, place) => {
      const { garage } = get();
      if (garage) set({ garage: { ...garage, vehicles: garage.vehicles.map((v) => (v.id === id ? { ...v, place } : v)) } });
    },
  };
});

export const activeVehicle = (garage: Garage | null): OwnedVehicle | null => garage?.vehicles.find((v) => v.status === "ACTIVE") ?? null;
