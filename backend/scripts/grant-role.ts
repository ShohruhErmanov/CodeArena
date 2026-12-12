import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { UserRole } from "../src/generated/prisma/enums.js";

/**
 * Operator CLI: grant a role to an existing account. Elevated roles can only be
 * granted here (shell access to the server), never through the public API.
 *   node --env-file=.env dist/scripts/grant-role.js <email> <ROLE>
 * The change is recorded in the audit log (actor: system) and revokes the user's sessions.
 */
async function main(): Promise<void> {
  const [email, role] = process.argv.slice(2);
  if (!email || !role || !(role in UserRole)) {
    console.error(`usage: grant-role <email> <${Object.keys(UserRole).join("|")}>`);
    process.exit(2);
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, role: true } });
      if (!user) throw new Error(`No account with email ${email}`);
      await tx.user.update({ where: { id: user.id }, data: { role: role as UserRole, tokenVersion: { increment: 1 } } });
      await tx.auditLog.create({
        data: { actorUserId: null, action: "ROLE_CHANGED", entityType: "User", entityId: user.id, metadata: { from: user.role, to: role, via: "grant-role CLI" } },
      });
      console.log(`Role of ${email} changed from ${user.role} to ${role}. Their sessions were revoked.`);
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
