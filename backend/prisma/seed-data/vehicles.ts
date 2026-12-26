import type { VehicleBrand, VehicleCategory } from "../../src/generated/prisma/client.js";

export interface VehicleModelSeed {
  code: string;
  brand: VehicleBrand;
  name: string;
  category: VehicleCategory;
  priceXp: number;
  priceCoins: number;
}

/**
 * What the dealerships sell. All practice challenges together give about 6,700 XP: the first car is within reach of a
 * beginner after some twenty challenges, the dearest takes about a third of the whole curriculum.
 * In CA Coins the curriculum pays about 67,000; city jobs come on top (src/config/economy.ts).
 */
export const VEHICLE_MODELS: readonly VehicleModelSeed[] = [
  { code: "mercedes-g-class", brand: "MERCEDES_BENZ", name: "Mercedes-Benz G-Class", category: "SUV", priceXp: 1500, priceCoins: 60000 },
  { code: "mercedes-amg-gt", brand: "MERCEDES_BENZ", name: "Mercedes-AMG GT", category: "SPORTS", priceXp: 1900, priceCoins: 78000 },
  { code: "mercedes-300-sl", brand: "MERCEDES_BENZ", name: "Mercedes-Benz 300 SL", category: "CLASSIC", priceXp: 2400, priceCoins: 95000 },
  { code: "bmw-m3-e36", brand: "BMW", name: "BMW M3 (E36)", category: "COUPE", priceXp: 400, priceCoins: 12000 },
  { code: "bmw-x5", brand: "BMW", name: "BMW X5", category: "SUV", priceXp: 900, priceCoins: 32000 },
  { code: "bmw-m2", brand: "BMW", name: "BMW M2", category: "SPORTS", priceXp: 1200, priceCoins: 45000 },
  { code: "chevrolet-damas", brand: "CHEVROLET", name: "Chevrolet Damas", category: "MINIVAN", priceXp: 250, priceCoins: 7500 },
  { code: "chevrolet-cobalt", brand: "CHEVROLET", name: "Chevrolet Cobalt", category: "SEDAN", priceXp: 350, priceCoins: 10500 },
  { code: "chevrolet-onix", brand: "CHEVROLET", name: "Chevrolet Onix", category: "SEDAN", priceXp: 450, priceCoins: 13500 },
  { code: "chevrolet-tracker", brand: "CHEVROLET", name: "Chevrolet Tracker", category: "SUV", priceXp: 600, priceCoins: 18000 },
  { code: "chevrolet-equinox", brand: "CHEVROLET", name: "Chevrolet Equinox", category: "SUV", priceXp: 800, priceCoins: 25000 },
  { code: "chevrolet-traverse", brand: "CHEVROLET", name: "Chevrolet Traverse", category: "SUV", priceXp: 1100, priceCoins: 38000 },
  { code: "chevrolet-tahoe", brand: "CHEVROLET", name: "Chevrolet Tahoe", category: "SUV", priceXp: 1600, priceCoins: 62000 },
];
