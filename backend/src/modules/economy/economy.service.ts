import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { Paginated } from "../../common/http/envelope.js";
import { PRODUCTS, REPAINT, type Product } from "../../config/economy.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import type { PurchaseProductDto, TransactionQuery } from "./dto/economy.dto.js";
import { WalletService } from "./wallet.service.js";

type Tx = Prisma.TransactionClient;
const RECENT = 8;
const TRANSACTION_SELECT = { id: true, type: true, amount: true, balanceAfter: true, description: true, source: true, code: true, createdAt: true } satisfies Prisma.CoinTransactionSelect;

/** Ledger ids are 64-bit: sent as text. */
const toView = ({ id, ...rest }: Prisma.CoinTransactionGetPayload<{ select: typeof TRANSACTION_SELECT }>) => ({ id: id.toString(), ...rest });

/** Reading the own wallet, and the city's shops. The player is always the session user. */
@Injectable()
export class EconomyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: WalletService,
    private readonly audit: AuditService,
  ) {}

  catalog() {
    return { products: PRODUCTS, repaint: REPAINT };
  }

  /** Accounts older than the economy get their wallet, with the starting balance, the first time they look at it. */
  async wallet(userId: string) {
    const known = await this.prisma.wallet.findUnique({ where: { userId }, select: { userId: true } });
    if (!known) await this.prisma.$transaction((tx) => this.wallets.open(tx, userId));
    // One snapshot, so that the balance and the list always agree.
    return this.prisma.$transaction((tx) => this.view(tx, userId), { isolationLevel: "RepeatableRead" });
  }

  private async view(tx: Tx, userId: string) {
    const { balance, openingBalance, totalEarned, totalSpent } = await tx.wallet.findUniqueOrThrow({ where: { userId } });
    const recent = await tx.coinTransaction.findMany({ where: { userId }, orderBy: { id: "desc" }, take: RECENT, select: TRANSACTION_SELECT });
    const purchases = await tx.productPurchase.findMany({
      where: { userId, OR: [{ activeUntil: null }, { activeUntil: { gt: new Date() } }] },
      orderBy: { createdAt: "asc" },
      select: { productCode: true, activeUntil: true },
    });
    return {
      balance, openingBalance, totalEarned, totalSpent,
      recent: recent.map(toView),
      /** What the player has now: kept things and what still works. */
      effects: purchases.map((p) => ({ ...p, speedPercent: PRODUCTS.find((product) => product.code === p.productCode)?.speedPercent ?? 0 })),
      serverTime: new Date(),
    };
  }

  async transactions(userId: string, { direction, page, pageSize }: TransactionQuery) {
    const where: Prisma.CoinTransactionWhereInput = { userId, ...(direction === "IN" ? { amount: { gte: 0 } } : direction === "OUT" ? { amount: { lt: 0 } } : {}) };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.coinTransaction.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * pageSize, take: pageSize, select: TRANSACTION_SELECT }),
      this.prisma.coinTransaction.count({ where }),
    ]);
    return new Paginated(rows.map(toView), { page, pageSize, total });
  }

  /** Payment, purchase and audit entry are one transaction. The same requestId again is the same purchase: it costs nothing. */
  async purchase(userId: string, { productCode, requestId }: PurchaseProductDto, ip: string | null) {
    const product = PRODUCTS.find((p) => p.code === productCode);
    if (!product) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Product not found");
    await this.prisma.$transaction(async (tx) => {
      // Purchases of one buyer wait for each other: a repeated click then finds the first one.
      await this.wallets.lock(tx, userId);
      if (await tx.productPurchase.findUnique({ where: { userId_requestId: { userId, requestId } }, select: { id: true } })) return;
      const activeUntil = await this.worksUntil(tx, userId, product);
      const { id } = await tx.productPurchase.create({ data: { userId, productCode, price: product.price, requestId, activeUntil }, select: { id: true } });
      await this.wallets.spend(tx, "PURCHASE", { userId, amount: product.price, source: "PRODUCT", code: product.code, description: product.name, key: `product:${id}` });
      await this.audit.record({ actorUserId: userId, action: "PRODUCT_PURCHASED", entityType: "ProductPurchase", entityId: id, metadata: { productCode, price: product.price }, ipAddress: ip }, tx);
    });
    return this.wallet(userId);
  }

  /** The same drink again adds its time to what is left; what is kept is bought once. */
  private async worksUntil(tx: Tx, userId: string, { code: productCode, minutes }: Product): Promise<Date | null> {
    if (minutes === null) {
      const owned = await tx.productPurchase.findFirst({ where: { userId, productCode, activeUntil: null }, select: { id: true } });
      if (owned) throw new ApiError(HttpStatus.CONFLICT, "PRODUCT_ALREADY_OWNED", "You already have this");
      return null;
    }
    const last = await tx.productPurchase.findFirst({ where: { userId, productCode, activeUntil: { gt: new Date() } }, orderBy: { activeUntil: "desc" }, select: { activeUntil: true } });
    return new Date((last?.activeUntil?.getTime() ?? Date.now()) + minutes * 60_000);
  }
}
