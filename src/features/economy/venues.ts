import type { ProductCode, VenueId } from "./api";

/** What one can do at each place; its jobs come from the server. */
export const VENUES: Record<VenueId, { products: readonly ProductCode[]; repaint: boolean }> = {
  "city-cafe": { products: ["coffee", "energy-drink", "lunch"], repaint: false },
  "courier-depot": { products: ["running-shoes"], repaint: false },
  "taxi-office": { products: [], repaint: false },
  "city-office": { products: [], repaint: false },
  "auto-service": { products: [], repaint: true },
};
export const VENUE_IDS = Object.keys(VENUES) as VenueId[];
export const isVenue = (id: string): id is VenueId => id in VENUES;
