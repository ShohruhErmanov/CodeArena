import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma, RepSource } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";

export interface RepGrant {
  userId: string;
  /** Positive integer decided by the server (never by the client). */
  amount: number;
  source: RepSource;
  sourceId: string;
}

/**
 * The only code path that adds REP. Like XP, each grant is an append-only row that exists once per (user, source, source id),
 * and the profile's rep is the cached sum, raised in the same transaction. Nothing takes REP away.
 */
@Injectable()
export class RepLedgerService {
  /** Returns the REP granted: `amount`, or 0 when this grant already exists. Pass the caller's transaction. */
  async grantOnce(tx: Prisma.TransactionClient, grant: RepGrant): Promise<number> {
    if (!Number.isInteger(grant.amount) || grant.amount <= 0) throw new Error("REP grants must be positive integers");
    const inserted = await tx.repLedgerEntry.createMany({ data: [grant], skipDuplicates: true });
    if (inserted.count === 0) return 0;
    const updated = await tx.developerProfile.updateMany({ where: { userId: grant.userId }, data: { rep: { increment: grant.amount } } });
    if (updated.count !== 1) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Developer profile not found");
    return grant.amount;
  }
}
