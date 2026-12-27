import { PrismaPg } from "@prisma/adapter-pg";
import { writeCompanies } from "../prisma/company-seed.js";
import { PrismaClient } from "../src/generated/prisma/client.js";

/**
 * Writes only the fictional companies and their vacancies (needs the skills of db:seed). Run after a build:
 *   node --env-file=.env dist/scripts/seed-companies.js
 */
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await writeCompanies(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
