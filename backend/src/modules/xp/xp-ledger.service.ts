import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma, XpSource, XpSpendSource } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";

type Tx = Prisma.TransactionClient;

export interface XpGrant {
  userId: string;
  /** Positive integer decided by the server (never by the client). */
  amount: number;
  source: XpSource;
  sourceId: string;
  idempotencyKey: string;
}

export interface XpPayment {
  userId: string;
  /** Positive integer decided by the server (never by the client). */
  amount: number;
  source: XpSpendSource;
  sourceId: string;
}

/**
 * The only code path that adds or takes XP. Each grant is an append-only xp_ledger row with a
 * unique idempotency key and a unique (user, source, source id); the profile's xp is
 * the cached sum, incremented in the same transaction. Replaying a grant, or racing
 * two identical grants, inserts one row and adds the XP once.
 */
@Injectable()
export class XpLedgerService {
  /** Returns the XP granted: `amount`, or 0 when this grant already exists. Pass the caller's transaction. */
  async grantOnce(tx: Tx, grant: XpGrant): Promise<number> {
    if (!Number.isInteger(grant.amount) || grant.amount <= 0) throw new Error("XP grants must be positive integers");
    // ON CONFLICT DO NOTHING: a concurrent duplicate waits for the first insert, then inserts nothing.
    const inserted = await tx.xpLedgerEntry.createMany({
      data: [{ userId: grant.userId, amount: grant.amount, source: grant.source, sourceId: grant.sourceId, idempotencyKey: grant.idempotencyKey }],
      skipDuplicates: true,
    });
    if (inserted.count === 0) return 0;
    const updated = await tx.developerProfile.updateMany({ where: { userId: grant.userId }, data: { xp: { increment: grant.amount } } });
    if (updated.count !== 1) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Developer profile not found");
    return grant.amount;
  }

  /** Takes XP from the balance and records it, or throws INSUFFICIENT_XP and changes nothing. Pass the caller's transaction. */
  async spend(tx: Tx, payment: XpPayment): Promise<void> {
    if (!Number.isInteger(payment.amount) || payment.amount <= 0) throw new Error("XP payments must be positive integers");
    // Check and deduction are one statement, so two payments at once can never both use the same XP.
    const paid = await tx.$executeRaw`
      UPDATE developer_profiles SET xp_spent = xp_spent + ${payment.amount}, updated_at = now()
      WHERE user_id = ${payment.userId}::uuid AND xp - xp_spent >= ${payment.amount}`;
    if (paid !== 1) throw new ApiError(HttpStatus.CONFLICT, "INSUFFICIENT_XP", "You do not have enough XP for this vehicle");
    await tx.xpSpending.create({ data: { userId: payment.userId, amount: payment.amount, source: payment.source, sourceId: payment.sourceId } });
  }
}
