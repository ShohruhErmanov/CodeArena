import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { devAdminSettings, ensureDevAdmin } from "../src/modules/admin/dev-admin.js";

/**
 * Operator CLI, development only: creates or restores the local administrator from
 * DEV_ADMIN_EMAIL and DEV_ADMIN_PASSWORD. The password is never printed.
 */
async function main(): Promise<void> {
  const settings = devAdminSettings(process.env);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: settings.databaseUrl }) });
  try {
    console.log(`Development administrator ${settings.email}: ${await ensureDevAdmin(prisma, settings)}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
