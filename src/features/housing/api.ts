import type { EquipmentCode, HomeCode } from "@/features/career/api";
import type { SlotCode } from "@/features/interiors/types";
import { api } from "@/lib/api/client";

/** Homes and furniture. Prices, balances and ownership belong to the server: every answer is the whole picture after the change. */
export type FurnitureCode =
  | "workstation" | "second-monitor" | "ergonomic-chair" | "reading-chair" | "loveseat" | "round-rug" | "woven-rug" | "monstera"
  | "olive-tree" | "floor-lamp" | "arc-lamp" | "framed-print" | "wood-relief" | "coffee-machine" | "aquarium" | "telescope";
export interface HomeOffer {
  code: HomeCode;
  price: number;
  upkeep: number;
  equipment: EquipmentCode[];
  owned: boolean;
  current: boolean;
  acquiredAt: string | null;
}
export interface FurnitureOffer {
  code: FurnitureCode;
  slot: SlotCode;
  price: number;
  owned: boolean;
  inUse: boolean;
}
export interface Housing {
  homes: HomeOffer[];
  furniture: FurnitureOffer[];
  /** Of the dearest home owned; `home` is null as long as that is the free one. */
  upkeep: { home: HomeCode | null; amount: number; maxPercent: number };
}

export const housingApi = {
  view: () => api.get<Housing>("/housing"),
  buyHome: (code: HomeCode) => api.post<Housing>("/housing/homes", { code }),
  moveTo: (code: HomeCode) => api.put<Housing>("/housing/current", { code }),
  buyFurniture: (code: FurnitureCode) => api.post<Housing>("/housing/furniture", { code }),
  place: (code: FurnitureCode, inUse: boolean) => api.put<Housing>(`/housing/furniture/${code}`, { inUse }),
};
