import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client.js";
import { parseRequirementParams } from "../src/modules/career/domain/requirements.js";
import { RANKS } from "./seed-data/ranks.js";

/**
 * Idempotent reference-data seed.
 * - Ranks are upserted by code (titles and descriptions follow the seed).
 * - Requirements are inserted only for ranks that have none, so administrator
 *   changes survive re-seeding.
 * Never deletes or resets anything.
 */
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    let inserted = 0;
    for (const rank of RANKS) {
      const saved = await prisma.developerRank.upsert({
        where: { code: rank.code },
        update: { level: rank.level, title: rank.title, description: rank.description },
        create: { code: rank.code, level: rank.level, title: rank.title, description: rank.description },
      });
      const existing = await prisma.rankRequirement.count({ where: { rankId: saved.id } });
      if (existing > 0 || rank.requirements.length === 0) continue;
      await prisma.rankRequirement.createMany({
        data: rank.requirements.map((r, index) => ({
          rankId: saved.id,
          kind: r.kind,
          params: parseRequirementParams(r.kind, r.params) as Prisma.InputJsonValue,
          description: r.description,
          sortOrder: index,
        })),
      });
      inserted += rank.requirements.length;
    }
    console.log(`Seed complete: ${RANKS.length} ranks, ${inserted} new requirement rows.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
