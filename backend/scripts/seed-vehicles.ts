import { PrismaPg } from "@prisma/adapter-pg";
import { writeVehicleModels } from "../prisma/vehicle-seed.js";
import { PrismaClient } from "../src/generated/prisma/client.js";

/**
 * Writes only the dealerships' cars. Run after a build:
 *   node --env-file=.env dist/scripts/seed-vehicles.js
 */
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await writeVehicleModels(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
