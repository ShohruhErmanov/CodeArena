import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma, XpSource } from "../../generated/prisma/client.js";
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

/**
 * The only code path that adds XP. Each grant is an append-only xp_ledger row with a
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
}
