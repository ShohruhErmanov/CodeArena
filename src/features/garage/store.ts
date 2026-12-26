import { create } from "zustand";
import { refreshWallet, useEconomyStore } from "@/features/economy/store";
import { inputStore, setInputEnabled } from "@/features/character/input/inputStore";
import { useSessionStore } from "@/features/session/sessionStore";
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
  /** The player sits in this car of theirs, or is getting in or out. */
  inOwnCar: (model: OwnedCarCode) => boolean;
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
  /** How often each vehicle was brought to a place, by id: the same car may be called to another one. */
  deliveries: Record<string, number>;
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
      if (error instanceof ApiRequestError && error.status >= 400 && error.status < 500) await read();
    } finally {
      set({ busy: false });
    }
  };
  /** Puts a vehicle into the city. False when the account has changed meanwhile. */
  const deliver = async (vehicle: OwnedVehicle, place: VehiclePlace): Promise<boolean> => {
    const asked = account;
    const garage = await vehiclesApi.spawn(vehicle.id, place);
    if (asked !== account) return false;
    const { deliveries, news } = get();
    set({ garage, deliveries: { ...deliveries, [vehicle.id]: (deliveries[vehicle.id] ?? 0) + 1 }, news: { kind: "delivered", name: vehicle.model.name, serial: (news?.serial ?? 0) + 1 } });
    return true;
  };
  /** Reads the lists again. What cannot be read becomes the problem; one that is already shown stays otherwise. */
  const read = async () => {
    // The server did not answer when the page opened: whoever is signed in is not known yet.
    if (useSessionStore.getState().status === "offline") await useSessionStore.getState().refresh();
    const asked = account;
    // Signed out there is no garage and no wallet, and that is no problem.
    const visitor = useSessionStore.getState().status === "anonymous";
    if (!visitor && !useEconomyStore.getState().wallet) void useEconomyStore.getState().refresh();
    const [catalog, garage] = await Promise.allSettled([vehiclesApi.catalog(), visitor ? null : vehiclesApi.mine()]);
    if (garage.status === "fulfilled") {
      if (garage.value && asked === account) set({ garage: garage.value });
    } else if (asked === account && !(garage.reason instanceof ApiRequestError && garage.reason.status === 401)) set({ problem: { text: describeApiError(garage.reason) } });
    if (catalog.status === "fulfilled") set({ catalog: catalog.value });
    else set({ problem: { text: describeApiError(catalog.reason) } });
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
    deliveries: {},
    bridge: null,
    open: (view) => {
      if (!get().view && inputStore.getState().enabled) {
        paused = true;
        setInputEnabled(false);
      }
      set({ view, problem: null, bought: null });
      if (!get().catalog || !get().garage || !useEconomyStore.getState().wallet) void get().load();
    },
    close: () => {
      set({ view: null, problem: null, bought: null });
      if (paused) setInputEnabled(true);
      paused = false;
    },
    load: async () => {
      set({ problem: null });
      await read();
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
        const vehicle = vehicles.find((v) => v.id === purchasedId);
        const place = get().bridge?.findPlace(model);
        if (!vehicle || !place) return;
        // Paid and owned in any case: if it cannot be handed over now, it waits in the garage.
        await deliver(vehicle, place).catch(() => undefined);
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
        if (bridge.inOwnCar(vehicle.model.code)) return set({ problem: { local: "getOut" } });
        const place = bridge.findPlace(vehicle.model.code);
        if (!place) return set({ problem: { local: "noPlace" } });
        if (await deliver(vehicle, place)) get().close();
      }),
    park: (vehicle) =>
      act(async () => {
        if (get().bridge?.inOwnCar(vehicle.model.code)) return set({ problem: { local: "getOut" } });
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
