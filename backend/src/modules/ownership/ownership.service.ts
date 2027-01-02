import { Injectable } from "@nestjs/common";
import { Paginated } from "../../common/http/envelope.js";
import { PRODUCTS } from "../../config/economy.js";
import { FURNITURE, HOMES } from "../../config/homes.js";
import type { Currency, ItemKind } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import type { PurchaseQuery } from "./dto/ownership.dto.js";

export type OwnedKind = "HOME" | "VEHICLE" | "FURNITURE" | "PRODUCT" | ItemKind;
/** One thing of the player, whichever table it is in. */
export interface OwnedThing {
  /** Of its ownership record. */
  id: string;
  kind: OwnedKind;
  code: string;
  /** English; clients word it by kind and code. Names of cars stay as they are. */
  name: string;
  price: number;
  currency: Currency;
  /** Given by the game, or paid for. */
  source: "GRANTED" | "PURCHASED";
  acquiredAt: Date;
  /** The home one lives in, a car that stands in the city, furniture in its place. Null: it is neither on nor off. */
  active: boolean | null;
  plate: string | null;
}
interface PurchaseRow {
  id: string;
  source: string;
  code: string;
  description: string;
  amount: number;
  currency: Currency;
  at: Date;
}

const nameOf = (list: readonly { code: string; name: string }[], code: string) => list.find((x) => x.code === code)?.name ?? code;

/** Reads what the player owns and has paid for from every table that holds it. Writes nothing. */
@Injectable()
export class OwnershipService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identities: CareerIdentityService,
  ) {}

  async things(userId: string): Promise<OwnedThing[]> {
    // Accounts older than the career get their first home the first time somebody asks for it.
    const settled = await this.prisma.careerIdentity.findUnique({ where: { userId }, select: { userId: true } });
    if (!settled) await this.prisma.$transaction((tx) => this.identities.open(tx, userId));
    // One snapshot, so that the parts agree with each other.
    return this.prisma.$transaction(async (tx) => {
      const homes = await tx.homeOwnership.findMany({ where: { userId }, orderBy: { acquiredAt: "asc" } });
      const vehicles = await tx.ownedVehicle.findMany({ where: { ownerId: userId }, orderBy: { purchasedAt: "asc" }, include: { model: { select: { name: true } } } });
      const furniture = await tx.furnitureOwnership.findMany({ where: { userId }, orderBy: { acquiredAt: "asc" } });
      const products = await tx.productPurchase.findMany({ where: { userId, activeUntil: null }, orderBy: { createdAt: "asc" } });
      const items = await tx.itemOwnership.findMany({ where: { userId, status: "OWNED" }, orderBy: { acquiredAt: "asc" } });
      const bought = { source: "PURCHASED", currency: "COINS", plate: null } as const;
      return [
        ...homes.map((h): OwnedThing => ({
          ...bought, id: h.id, kind: "HOME", code: h.homeCode, name: nameOf(HOMES, h.homeCode), price: h.pricePaid, source: h.pricePaid === 0 ? "GRANTED" : "PURCHASED", acquiredAt: h.acquiredAt, active: h.isCurrent,
        })),
        ...vehicles.map((v): OwnedThing => ({
          ...bought, id: v.id, kind: "VEHICLE", code: v.modelCode, name: v.model.name, price: v.purchasePrice, currency: v.paidWith, acquiredAt: v.purchasedAt, active: v.status === "ACTIVE", plate: v.plate,
        })),
        ...furniture.map((f): OwnedThing => ({ ...bought, id: f.id, kind: "FURNITURE", code: f.itemCode, name: nameOf(FURNITURE, f.itemCode), price: f.pricePaid, acquiredAt: f.acquiredAt, active: f.inUse })),
        ...products.map((p): OwnedThing => ({ ...bought, id: p.id, kind: "PRODUCT", code: p.productCode, name: nameOf(PRODUCTS, p.productCode), price: p.price, acquiredAt: p.createdAt, active: null })),
        ...items.map((i): OwnedThing => ({ ...bought, id: i.id, kind: i.kind, code: i.itemCode, name: i.itemCode, price: i.pricePaid, currency: i.currency, acquiredAt: i.acquiredAt, active: null })),
      ];
    }, { isolationLevel: "RepeatableRead" });
  }

  /** Every payment, newest first: coins from the wallet's ledger and XP from its own, which so far pays for cars only. */
  async purchases(userId: string, { page, pageSize }: PurchaseQuery) {
    const [rows, coins, xp] = await this.prisma.$transaction([
      this.prisma.$queryRaw<PurchaseRow[]>`
        SELECT 'coins-' || id AS id, source, code, description, -amount AS amount, 'COINS' AS currency, created_at AS at
        FROM coin_transactions WHERE user_id = ${userId}::uuid AND amount < 0
        UNION ALL
        SELECT 'xp-' || s.id, 'VEHICLE', v.model_code, m.name, s.amount, 'XP', s.created_at
        FROM xp_spendings s JOIN owned_vehicles v ON v.id::text = s.source_id JOIN vehicle_models m ON m.code = v.model_code
        WHERE s.user_id = ${userId}::uuid
        ORDER BY at DESC, id DESC LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
      this.prisma.coinTransaction.count({ where: { userId, amount: { lt: 0 } } }),
      this.prisma.xpSpending.count({ where: { userId } }),
    ], { isolationLevel: "RepeatableRead" });
    return new Paginated(rows, { page, pageSize, total: coins + xp });
  }
}
