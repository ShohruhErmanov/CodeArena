import { HttpStatus, Injectable } from "@nestjs/common";
import { ApiError } from "../../common/http/api-error.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { FURNITURE, HOMES, UPKEEP, type Home } from "../../config/homes.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import { WalletService } from "../economy/wallet.service.js";
import { upkeepHome } from "./domain/upkeep.js";

type Tx = Prisma.TransactionClient;

const homeOf = (code: string): Home => {
  const home = HOMES.find((h) => h.code === code);
  if (!home) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Home not found");
  return home;
};
const itemOf = (code: string) => {
  const item = FURNITURE.find((f) => f.code === code);
  if (!item) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Furniture not found");
  return item;
};
const alreadyOwned = () => new ApiError(HttpStatus.CONFLICT, "PRODUCT_ALREADY_OWNED", "You already have this");

/**
 * Homes and what stands in them. Each is bought once and kept: a repeated click finds the first purchase and is refused
 * without a charge. Everything of one player happens behind the lock of their career identity, then of their wallet.
 */
@Injectable()
export class HousingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identities: CareerIdentityService,
    private readonly wallets: WalletService,
    private readonly audit: AuditService,
  ) {}

  async view(userId: string) {
    const lives = await this.prisma.homeOwnership.findFirst({ where: { userId, isCurrent: true }, select: { id: true } });
    if (!lives) await this.prisma.$transaction((tx) => this.identities.open(tx, userId));
    const homes = new Map((await this.prisma.homeOwnership.findMany({ where: { userId } })).map((h) => [h.homeCode, h]));
    const things = new Map((await this.prisma.furnitureOwnership.findMany({ where: { userId } })).map((f) => [f.itemCode, f]));
    const dearest = upkeepHome([...homes.keys()]);
    return {
      homes: HOMES.map(({ code, price, upkeep, equipment }) => {
        const own = homes.get(code);
        return { code, price, upkeep, equipment, owned: own !== undefined, current: own?.isCurrent ?? false, acquiredAt: own?.acquiredAt ?? null };
      }),
      furniture: FURNITURE.map(({ code, slot, price }) => {
        const own = things.get(code);
        return { code, slot, price, owned: own !== undefined, inUse: own?.inUse ?? false };
      }),
      /** What the next payslips have to do with: `home` is null as long as only the free one is owned. */
      upkeep: { home: dearest?.code ?? null, amount: dearest?.upkeep ?? 0, maxPercent: UPKEEP.maxPercent },
    };
  }

  /** The home whose upkeep a payslip of this player carries. */
  async upkeepHome(tx: Tx, userId: string): Promise<Home | null> {
    return upkeepHome((await tx.homeOwnership.findMany({ where: { userId }, select: { homeCode: true } })).map((h) => h.homeCode));
  }

  /** Whoever buys a home moves in at once. The old one stays theirs. */
  async buyHome(userId: string, code: string, ip: string | null) {
    const { name, price } = homeOf(code);
    await this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      if (await tx.homeOwnership.findUnique({ where: { userId_homeCode: { userId, homeCode: code } }, select: { id: true } })) throw alreadyOwned();
      await this.wallets.spend(tx, "PURCHASE", { userId, amount: price, source: "HOME", code, description: name, key: `home:${userId}:${code}` });
      await tx.homeOwnership.updateMany({ where: { userId, isCurrent: true }, data: { isCurrent: false } });
      const { id } = await tx.homeOwnership.create({ data: { userId, homeCode: code, pricePaid: price, isCurrent: true }, select: { id: true } });
      await this.audit.record({ actorUserId: userId, action: "HOME_PURCHASED", entityType: "HomeOwnership", entityId: id, metadata: { home: code, price }, ipAddress: ip }, tx);
    });
    return this.view(userId);
  }

  /** Moving is free, and only into a home of one's own. */
  async moveTo(userId: string, code: string, ip: string | null) {
    homeOf(code);
    await this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      const home = await tx.homeOwnership.findUnique({ where: { userId_homeCode: { userId, homeCode: code } }, select: { id: true, isCurrent: true } });
      if (!home) throw new ApiError(HttpStatus.CONFLICT, "HOME_NOT_OWNED", "This home is not yours yet");
      if (home.isCurrent) return;
      await tx.homeOwnership.updateMany({ where: { userId, isCurrent: true }, data: { isCurrent: false } });
      await tx.homeOwnership.update({ where: { id: home.id }, data: { isCurrent: true } });
      await this.audit.record({ actorUserId: userId, action: "HOME_CHANGED", entityType: "HomeOwnership", entityId: home.id, metadata: { home: code }, ipAddress: ip }, tx);
    });
    return this.view(userId);
  }

  /** What is bought stands in its place at once. */
  async buyFurniture(userId: string, code: string, ip: string | null) {
    const { name, price, slot } = itemOf(code);
    await this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      if (await tx.furnitureOwnership.findUnique({ where: { userId_itemCode: { userId, itemCode: code } }, select: { id: true } })) throw alreadyOwned();
      await this.wallets.spend(tx, "PURCHASE", { userId, amount: price, source: "FURNITURE", code, description: name, key: `furniture:${userId}:${code}` });
      await tx.furnitureOwnership.updateMany({ where: { userId, slot, inUse: true }, data: { inUse: false } });
      const { id } = await tx.furnitureOwnership.create({ data: { userId, itemCode: code, slot, pricePaid: price, inUse: true }, select: { id: true } });
      await this.audit.record({ actorUserId: userId, action: "FURNITURE_PURCHASED", entityType: "FurnitureOwnership", entityId: id, metadata: { item: code, price }, ipAddress: ip }, tx);
    });
    return this.view(userId);
  }

  async place(userId: string, code: string, inUse: boolean) {
    const { slot } = itemOf(code);
    await this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      const item = await tx.furnitureOwnership.findUnique({ where: { userId_itemCode: { userId, itemCode: code } }, select: { id: true } });
      if (!item) throw new ApiError(HttpStatus.CONFLICT, "FURNITURE_NOT_OWNED", "You do not have this yet");
      if (inUse) await tx.furnitureOwnership.updateMany({ where: { userId, slot, inUse: true }, data: { inUse: false } });
      await tx.furnitureOwnership.update({ where: { id: item.id }, data: { inUse } });
    });
    return this.view(userId);
  }
}
