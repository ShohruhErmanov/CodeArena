/**
 * Homes of the city, and the furniture that can be bought for them. No imports, so that the web client's tests can compare
 * the codes with its rooms and translations. Prices are CA Coins; docs/career-simulator/ECONOMY_DESIGN.md explains them.
 */
export interface Home {
  code: string;
  name: string;
  /** 0: given once to every player. */
  price: number;
  /** Kept back from each payslip; see UPKEEP. */
  upkeep: number;
  /** Things that belong to it, by code. They cannot be sold. */
  equipment: readonly string[];
}

export const STARTER_HOME = "starter-home";

const BASICS = ["bed", "desk", "computer", "monitor", "keyboard-mouse", "desk-chair", "router", "wardrobe", "bookshelf", "desk-lamp"] as const;

export const HOMES: readonly Home[] = [
  { code: STARTER_HOME, name: "Starter studio", price: 0, upkeep: 0, equipment: BASICS },
  { code: "improved-apartment", name: "Improved apartment", price: 60_000, upkeep: 600, equipment: [...BASICS, "kitchen", "dining-table", "sofa"] },
  { code: "premium-apartment", name: "Premium apartment", price: 180_000, upkeep: 1500, equipment: [...BASICS, "kitchen", "dining-table", "sofa", "kitchen-island", "television"] },
  { code: "luxury-home", name: "Luxury home", price: 450_000, upkeep: 4000, equipment: [...BASICS, "kitchen", "dining-table", "sofa", "kitchen-island", "television", "fireplace", "piano"] },
];

/**
 * Upkeep of the dearest home somebody owns, whichever they live in. It comes off a payslip only, and never takes more than
 * this share of it, per cent: no work, no upkeep, and nobody loses a home or a coin of the wallet by it.
 */
export const UPKEEP = { maxPercent: 50 } as const;

/** Where a thing stands. Every home has each of these places once, so furniture moves along with its owner. */
export const SLOTS = ["computer", "monitor", "chair", "seat", "rug", "plant", "lamp", "wall", "kitchen", "display"] as const;
export type Slot = (typeof SLOTS)[number];

export interface FurnitureItem {
  code: string;
  name: string;
  slot: Slot;
  price: number;
}

/** Looks only: none of it changes a score, a pay or what the code sandbox can do. Bought once and kept. */
export const FURNITURE: readonly FurnitureItem[] = [
  { code: "workstation", name: "Workstation", slot: "computer", price: 12_000 },
  { code: "second-monitor", name: "Second monitor", slot: "monitor", price: 5000 },
  { code: "ergonomic-chair", name: "Ergonomic chair", slot: "chair", price: 3000 },
  { code: "reading-chair", name: "Reading chair", slot: "seat", price: 2500 },
  { code: "loveseat", name: "Small sofa", slot: "seat", price: 6500 },
  { code: "round-rug", name: "Round rug", slot: "rug", price: 800 },
  { code: "woven-rug", name: "Woven rug", slot: "rug", price: 1500 },
  { code: "monstera", name: "Monstera", slot: "plant", price: 700 },
  { code: "olive-tree", name: "Olive tree", slot: "plant", price: 1400 },
  { code: "floor-lamp", name: "Floor lamp", slot: "lamp", price: 1200 },
  { code: "arc-lamp", name: "Arc lamp", slot: "lamp", price: 2200 },
  { code: "framed-print", name: "Framed print", slot: "wall", price: 500 },
  { code: "wood-relief", name: "Wooden relief", slot: "wall", price: 1800 },
  { code: "coffee-machine", name: "Coffee machine", slot: "kitchen", price: 1600 },
  { code: "aquarium", name: "Aquarium", slot: "display", price: 4500 },
  { code: "telescope", name: "Telescope", slot: "display", price: 8000 },
];
