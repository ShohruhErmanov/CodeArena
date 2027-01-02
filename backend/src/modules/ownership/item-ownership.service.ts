import { HttpStatus, Injectable } from "@nestjs/common";
import { ApiError } from "../../common/http/api-error.js";
import type { ItemKind, Prisma } from "../../generated/prisma/client.js";
import { AuditService } from "../audit/audit.service.js";
import { WalletService } from "../economy/wallet.service.js";

type Tx = Prisma.TransactionClient;

/** A thing a catalogue of this server sells. Requests name it by its code; name, price and limit never come from them. */
export interface SoldItem {
  code: string;
  kind: ItemKind;
  /** English, for the ledger. */
  name: string;
  /** CA Coins. */
  price: number;
  /** How many of it one player can have. */
  limit: number;
}
export interface ItemPurchase {
  userId: string;
  item: SoldItem;
  /** Made by the client for each wish to buy, and sent again when it repeats the request. */
  requestId: string;
  ip: string | null;
}

/** The only code path that writes item_ownerships. Homes, cars and furniture have their own services and tables. */
@Injectable()
export class ItemOwnershipService {
  constructor(
    private readonly wallets: WalletService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Payment, ownership and audit entry happen together, in the caller's transaction, or not at all. The same requestId again
   * is the same purchase: it costs nothing and returns the thing bought then. A caller that also locks the career identity
   * or the profile does so before this.
   */
  async buy(tx: Tx, { userId, item, requestId, ip }: ItemPurchase): Promise<{ id: string; bought: boolean }> {
    const { code, kind, name, price, limit } = item;
    // Purchases of one buyer wait for each other: a repeated click then finds the first one.
    await this.wallets.lock(tx, userId);
    const before = await tx.itemOwnership.findUnique({ where: { userId_requestId: { userId, requestId } }, select: { id: true, itemCode: true } });
    if (before) {
      if (before.itemCode !== code) throw new ApiError(HttpStatus.CONFLICT, "REQUEST_ALREADY_USED", "This request was already used for another purchase");
      return { id: before.id, bought: false };
    }
    const copy = await this.nextCopy(tx, userId, code, limit);
    const { id } = await tx.itemOwnership.create({ data: { userId, itemCode: code, kind, copy, pricePaid: price, requestId }, select: { id: true } });
    await this.wallets.spend(tx, "PURCHASE", { userId, amount: price, source: "ITEM", code, description: name, key: `item:${id}` });
    await this.audit.record({ actorUserId: userId, action: "ITEM_PURCHASED", entityType: "ItemOwnership", entityId: id, metadata: { item: code, kind, copy, price }, ipAddress: ip }, tx);
    return { id, bought: true };
  }

  /** The lowest number that is free, so that a revoked copy makes room. */
  private async nextCopy(tx: Tx, userId: string, itemCode: string, limit: number): Promise<number> {
    const taken = new Set((await tx.itemOwnership.findMany({ where: { userId, itemCode, status: "OWNED" }, select: { copy: true } })).map((o) => o.copy));
    for (let copy = 1; copy <= limit; copy += 1) if (!taken.has(copy)) return copy;
    throw limit === 1
      ? new ApiError(HttpStatus.CONFLICT, "PRODUCT_ALREADY_OWNED", "You already have this")
      : new ApiError(HttpStatus.CONFLICT, "ITEM_LIMIT_REACHED", "You cannot have more of these");
  }
}
