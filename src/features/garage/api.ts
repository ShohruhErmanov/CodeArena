import { api } from "@/lib/api/client";
import type { OwnedCarCode } from "@/three/loaders/assetRegistry";

/** Vehicles API. The server owns prices, the XP balance, ownership and who may drive; the client sends only wishes. */
export type VehicleBrand = "MERCEDES_BENZ" | "BMW";
export type VehicleCategory = "SEDAN" | "COUPE" | "SUV" | "SPORTS" | "CLASSIC";

export interface VehicleModel {
  code: OwnedCarCode;
  brand: VehicleBrand;
  name: string;
  category: VehicleCategory;
  priceXp: number;
  priceCoins: number;
}
export interface VehiclePlace {
  x: number;
  z: number;
  yaw: number;
}
/** What a car can be paid with. */
export type Currency = "COINS" | "XP";

export interface OwnedVehicle {
  id: string;
  plate: string;
  purchasePrice: number;
  paidWith: Currency;
  /** Colour from the auto service; null: as it was sold. */
  paint: string | null;
  purchasedAt: string;
  status: "GARAGED" | "ACTIVE";
  model: VehicleModel;
  /** Where it stands in the world; null in the garage. */
  place: VehiclePlace | null;
}
export interface Garage {
  /** XP that can still be spent: all earned XP less what was paid. */
  xpBalance: number;
  vehicles: OwnedVehicle[];
}

export const vehiclesApi = {
  catalog: () => api.get<VehicleModel[]>("/vehicles/catalog"),
  mine: () => api.get<Garage>("/vehicles/mine"),
  purchase: (modelCode: string, payWith: Currency) => api.post<Garage & { purchasedId: string }>("/vehicles/purchases", { modelCode, payWith }),
  spawn: (id: string, place: VehiclePlace) => api.post<Garage>(`/vehicles/${id}/spawn`, place),
  move: (id: string, place: VehiclePlace) => api.put<unknown>(`/vehicles/${id}/place`, place),
  paint: (id: string, color: string) => api.post<Garage>(`/vehicles/${id}/paint`, { color }),
  park: (id: string) => api.post<Garage>(`/vehicles/${id}/park`),
  authorizeDriving: (id: string) => api.post<unknown>(`/vehicles/${id}/driver`),
};
