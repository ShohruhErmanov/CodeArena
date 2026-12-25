import { randomUUID } from "node:crypto";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { REPAINT, VENUES } from "../../config/economy.js";
import { AuditService } from "../audit/audit.service.js";
import { WalletService } from "../economy/wallet.service.js";
import { XpLedgerService } from "../xp/xp-ledger.service.js";
import type { PurchaseVehicleDto, VehiclePlaceDto } from "./dto/vehicles.dto.js";
import { createPlate } from "./plate.js";

type Tx = Prisma.TransactionClient;

const MODEL_SELECT = { code: true, brand: true, name: true, category: true, priceXp: true, priceCoins: true } satisfies Prisma.VehicleModelSelect;
const VEHICLE_SELECT = {
  id: true, plate: true, purchasePrice: true, paidWith: true, paint: true, purchasedAt: true, status: true, x: true, z: true, yaw: true,
  model: { select: MODEL_SELECT },
} satisfies Prisma.OwnedVehicleSelect;

function toView({ x, z, yaw, ...vehicle }: Prisma.OwnedVehicleGetPayload<{ select: typeof VEHICLE_SELECT }>) {
  return { ...vehicle, place: x === null || z === null || yaw === null ? null : { x, z, yaw } };
}

/** Vehicles bought with CA Coins or XP. The owner is always the session user; what others own can be neither used nor moved. */
@Injectable()
export class VehiclesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly xp: XpLedgerService,
    private readonly wallets: WalletService,
    private readonly audit: AuditService,
  ) {}

  catalog() {
    return this.prisma.vehicleModel.findMany({ where: { isAvailable: true }, orderBy: { sortOrder: "asc" }, select: MODEL_SELECT });
  }

  async garage(userId: string, db: Tx = this.prisma) {
    const profile = await db.developerProfile.findUnique({ where: { userId }, select: { xp: true, xpSpent: true } });
    if (!profile) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Developer profile not found");
    const vehicles = await db.ownedVehicle.findMany({ where: { ownerId: userId }, orderBy: { purchasedAt: "asc" }, select: VEHICLE_SELECT });
    return { xpBalance: profile.xp - profile.xpSpent, vehicles: vehicles.map(toView) };
  }

  /** Payment, ownership and audit entry are one transaction: all of it happens, once, or nothing. */
  async purchase(userId: string, { modelCode, payWith = "XP" }: PurchaseVehicleDto, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      // Purchases of one buyer wait for each other: a repeated click then finds the car already bought.
      await tx.$queryRaw`SELECT id FROM developer_profiles WHERE user_id = ${userId}::uuid FOR UPDATE`;
      const model = await tx.vehicleModel.findUnique({ where: { code: modelCode } });
      if (!model) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Vehicle not found");
      if (!model.isAvailable) throw new ApiError(HttpStatus.CONFLICT, "VEHICLE_UNAVAILABLE", "This vehicle is not for sale");
      const owned = await tx.ownedVehicle.findUnique({ where: { ownerId_modelCode: { ownerId: userId, modelCode } }, select: { id: true } });
      if (owned) throw new ApiError(HttpStatus.CONFLICT, "VEHICLE_ALREADY_OWNED", "You already own this vehicle");

      const price = payWith === "COINS" ? model.priceCoins : model.priceXp;
      const { id } = await tx.ownedVehicle.create({ data: { ownerId: userId, modelCode, plate: await this.freePlate(tx), purchasePrice: price, paidWith: payWith }, select: { id: true } });
      if (payWith === "COINS") await this.wallets.spend(tx, "PURCHASE", { userId, amount: price, source: "VEHICLE", code: modelCode, description: model.name, key: `vehicle:${id}` });
      else await this.xp.spend(tx, { userId, amount: price, source: "VEHICLE_PURCHASE", sourceId: id });
      await this.audit.record(
        { actorUserId: userId, action: "VEHICLE_PURCHASED", entityType: "OwnedVehicle", entityId: id, metadata: { modelCode, price, paidWith: payWith }, ipAddress: ip },
        tx,
      );
      return { purchasedId: id, ...(await this.garage(userId, tx)) };
    });
  }

  private async freePlate(tx: Tx): Promise<string> {
    let plate = createPlate();
    while (await tx.ownedVehicle.findUnique({ where: { plate }, select: { id: true } })) plate = createPlate();
    return plate;
  }

  /** Puts a vehicle into the world; the owner's other one there goes back to the garage. */
  async spawn(userId: string, id: string, { x, z, yaw }: VehiclePlaceDto) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM developer_profiles WHERE user_id = ${userId}::uuid FOR UPDATE`;
      await this.requireOwner(tx, userId, id);
      await tx.ownedVehicle.updateMany({ where: { ownerId: userId, status: "ACTIVE", id: { not: id } }, data: { status: "GARAGED", x: null, z: null, yaw: null } });
      await tx.ownedVehicle.update({ where: { id }, data: { status: "ACTIVE", x, z, yaw } });
      return this.garage(userId, tx);
    });
  }

  /** Where the vehicle was driven to. */
  async move(userId: string, id: string, { x, z, yaw }: VehiclePlaceDto) {
    // Not a second look and then a write: the vehicle may be sent to the garage in between.
    const { count } = await this.prisma.ownedVehicle.updateMany({ where: { id, ownerId: userId, status: "ACTIVE" }, data: { x, z, yaw } });
    if (count === 0) await this.requireActive(userId, id);
    return { id, place: { x, z, yaw } };
  }

  async park(userId: string, id: string) {
    await this.requireOwner(this.prisma, userId, id);
    await this.prisma.ownedVehicle.updateMany({ where: { id, ownerId: userId }, data: { status: "GARAGED", x: null, z: null, yaw: null } });
    return this.garage(userId);
  }

  /** The auto service paints a car that stands there. The colour it already has is refused, so a repeated click pays nothing. */
  async repaint(userId: string, id: string, color: string, ip: string | null) {
    if (!(REPAINT.colors as readonly string[]).includes(color)) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Colour not found");
    const paint = color === "factory" ? null : color;
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM developer_profiles WHERE user_id = ${userId}::uuid FOR UPDATE`;
      await this.requireOwner(tx, userId, id);
      const car = await tx.ownedVehicle.findUniqueOrThrow({ where: { id }, select: { paint: true, x: true, z: true, model: { select: { code: true, name: true } } } });
      const { x, z } = VENUES["auto-service"];
      if (car.x === null || car.z === null || Math.hypot(car.x - x, car.z - z) > REPAINT.radius) throw new ApiError(HttpStatus.CONFLICT, "VEHICLE_NOT_AT_SERVICE", "Bring the car to the auto service first");
      if (car.paint === paint) throw new ApiError(HttpStatus.CONFLICT, "SAME_PAINT", "The car already has this colour");
      await tx.ownedVehicle.update({ where: { id }, data: { paint } });
      await this.wallets.spend(tx, "SERVICE_PAYMENT", { userId, amount: REPAINT.price, source: "REPAINT", code: car.model.code, description: `Repainting: ${car.model.name}`, key: `repaint:${randomUUID()}` });
      await this.audit.record({ actorUserId: userId, action: "VEHICLE_REPAINTED", entityType: "OwnedVehicle", entityId: id, metadata: { from: car.paint, to: paint, price: REPAINT.price }, ipAddress: ip }, tx);
      return this.garage(userId, tx);
    });
  }

  /** Asked at the driver's door: may this user drive this vehicle now? */
  async authorizeDriving(userId: string, id: string) {
    await this.requireActive(userId, id);
    return { id, allowed: true as const };
  }

  private async requireActive(userId: string, id: string): Promise<void> {
    const { status } = await this.requireOwner(this.prisma, userId, id);
    if (status !== "ACTIVE") throw new ApiError(HttpStatus.CONFLICT, "VEHICLE_NOT_ACTIVE", "This vehicle is in the garage");
  }

  private async requireOwner(db: Tx, userId: string, id: string) {
    const vehicle = await db.ownedVehicle.findUnique({ where: { id }, select: { ownerId: true, status: true } });
    if (!vehicle) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Vehicle not found");
    if (vehicle.ownerId !== userId) throw new ApiError(HttpStatus.FORBIDDEN, "NOT_VEHICLE_OWNER", "This vehicle belongs to another developer");
    return vehicle;
  }
}
