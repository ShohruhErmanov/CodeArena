import { randomInt } from "node:crypto";
import { isEmail } from "class-validator";
import type { PrismaClient, UserRole } from "../../generated/prisma/client.js";
import { newAccount } from "../auth/new-account.js";
import { hashPassword, verifyPassword } from "../auth/password.js";

/** The only database the development administrator may be written to. */
const DEV_DATABASE = { hostname: "127.0.0.1", port: "54329", pathname: "/codearena" };
const DISPLAY_NAME = "CodeArena Admin";
const VIA = "admin:ensure CLI";

export interface DevAdminSettings {
  databaseUrl: string;
  email: string;
  password: string;
}

export class DevAdminError extends Error {}

/**
 * Reads and checks the settings. Refuses anything but development on the local
 * development database. Messages name the variables, never their values.
 */
export function devAdminSettings(env: NodeJS.ProcessEnv): DevAdminSettings {
  if (env.NODE_ENV !== "development") throw new DevAdminError("NODE_ENV must be development");

  const databaseUrl = env.DATABASE_URL ?? "";
  const url = URL.parse(databaseUrl);
  const isDevDatabase = url !== null && Object.entries(DEV_DATABASE).every(([part, value]) => url[part as keyof typeof DEV_DATABASE] === value);
  // A "?host=" parameter would override the host that was just checked.
  if (!isDevDatabase || url.search !== "") throw new DevAdminError("DATABASE_URL must be the local development database, without parameters");

  const email = (env.DEV_ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (!isEmail(email) || email.length > 254) throw new DevAdminError("DEV_ADMIN_EMAIL must be a valid email address");
  const password = env.DEV_ADMIN_PASSWORD ?? "";
  if (password.length < 10 || password.length > 128) throw new DevAdminError("DEV_ADMIN_PASSWORD must have 10 to 128 characters");
  return { databaseUrl, email, password };
}

export type DevAdminResult = "created" | "updated" | "unchanged";

const isAdmin = (role: UserRole) => role === "ADMIN" || role === "SUPER_ADMIN";

/**
 * Creates the administrator, or gives the existing account the configured password and
 * the ADMIN role. A change ends the account's sessions and is audited; running it again
 * with the same settings changes nothing.
 */
export async function ensureDevAdmin(prisma: PrismaClient, { email, password }: Pick<DevAdminSettings, "email" | "password">): Promise<DevAdminResult> {
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true, status: true, passwordHash: true } });
  if (existing && existing.status !== "ACTIVE") throw new DevAdminError("This account is suspended; it was not changed");

  const samePassword = existing !== null && (await verifyPassword(password, existing.passwordHash));
  if (existing && samePassword && isAdmin(existing.role)) return "unchanged";
  const passwordHash = samePassword ? existing.passwordHash : await hashPassword(password);

  return prisma.$transaction(async (tx) => {
    if (existing) {
      const role = isAdmin(existing.role) ? existing.role : "ADMIN";
      await tx.user.update({ where: { id: existing.id }, data: { role, passwordHash, tokenVersion: { increment: 1 } } });
      await tx.auditLog.create({
        data: {
          action: "ROLE_CHANGED",
          entityType: "User",
          entityId: existing.id,
          metadata: { from: existing.role, to: role, passwordReset: !samePassword, via: VIA },
        },
      });
      return "updated";
    }
    const intern = await tx.developerRank.findUniqueOrThrow({ where: { code: "INTERN" } });
    const taken = await tx.developerProfile.findUnique({ where: { displayNameKey: DISPLAY_NAME.toLowerCase() }, select: { id: true } });
    const displayName = taken ? `${DISPLAY_NAME} ${randomInt(100_000, 1_000_000)}` : DISPLAY_NAME;
    const { id } = await tx.user.create({
      data: { ...newAccount({ email, passwordHash, displayName, internRankId: intern.id }), role: "ADMIN" },
      select: { id: true },
    });
    const entry = { entityType: "User", entityId: id };
    await tx.auditLog.create({ data: { ...entry, action: "USER_REGISTERED", metadata: { via: VIA } } });
    await tx.auditLog.create({ data: { ...entry, action: "ROLE_CHANGED", metadata: { from: "STUDENT", to: "ADMIN", via: VIA } } });
    return "created";
  });
}
