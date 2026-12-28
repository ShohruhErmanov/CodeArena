/**
 * Homes of the city and what stands in them from the start. No imports, so that the web client's tests can compare the codes
 * with its rooms and translations. Homes to buy follow in phase 7 of the career simulator.
 */
export interface Home {
  code: string;
  name: string;
  /** CA Coins; 0: given once to every player. */
  price: number;
  /** Things that belong to it, by code. They cannot be sold. */
  equipment: readonly string[];
}

export const STARTER_HOME = "starter-home";

export const HOMES: readonly Home[] = [
  {
    code: STARTER_HOME,
    name: "Starter studio",
    price: 0,
    equipment: ["bed", "desk", "computer", "monitor", "keyboard-mouse", "desk-chair", "router", "wardrobe", "bookshelf", "desk-lamp"],
  },
];
