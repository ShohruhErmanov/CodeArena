import type { PrismaClient } from "../src/generated/prisma/client.js";
import { VEHICLE_MODELS } from "./seed-data/vehicles.js";

/** Upserts the dealerships' cars. Cars taken off the list are no longer sold; whoever owns one keeps it, at the price paid. */
export async function writeVehicleModels(prisma: PrismaClient): Promise<void> {
  for (const [sortOrder, { code, ...rest }] of VEHICLE_MODELS.entries()) {
    const data = { ...rest, sortOrder, isAvailable: true };
    await prisma.vehicleModel.upsert({ where: { code }, update: data, create: { code, ...data } });
  }
  const retired = await prisma.vehicleModel.updateMany({ where: { code: { notIn: VEHICLE_MODELS.map((m) => m.code) }, isAvailable: true }, data: { isAvailable: false } });
  console.log(`Vehicles: ${VEHICLE_MODELS.length} models for sale, ${retired.count} retired.`);
}
