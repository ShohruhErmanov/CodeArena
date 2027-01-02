import type { CoinSource } from "@/features/economy/api";
import { useMine } from "@/features/recruitment/api";
import { api } from "@/lib/api/client";

/** Ownership and payments, read only: each thing is bought where it is sold, and the server keeps the records. */
export type OwnedKind = "HOME" | "VEHICLE" | "FURNITURE" | "PRODUCT" | "ROOM_ITEM" | "ROOM_STYLE" | "VEHICLE_PART" | "PROFILE_COSMETIC";
export interface OwnedThing {
  id: string;
  kind: OwnedKind;
  code: string;
  /** The server's English name; a car keeps it in every language. */
  name: string;
  price: number;
  currency: "COINS" | "XP";
  source: "GRANTED" | "PURCHASED";
  acquiredAt: string;
  /** Lived in, standing in the city or in its place; null where there is no such thing. */
  active: boolean | null;
  plate: string | null;
}
export interface Purchase {
  id: string;
  source: CoinSource;
  code: string;
  description: string;
  amount: number;
  currency: "COINS" | "XP";
  at: string;
}

export const useProperty = () => useMine<OwnedThing[]>("/ownership");
export const purchasesPage = (page: number) => api.page<Purchase>(`/ownership/purchases?page=${page}`);
