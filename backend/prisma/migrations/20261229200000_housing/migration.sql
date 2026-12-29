-- Career simulator, phase 7: furniture. Additive only: no existing table changes and no row is written. Homes are kept in
-- "home_ownerships" since phase 1.

-- AlterEnum
-- (the new values are not used in this migration, so they are safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'HOME_PURCHASED';
ALTER TYPE "AuditAction" ADD VALUE 'HOME_CHANGED';
ALTER TYPE "AuditAction" ADD VALUE 'FURNITURE_PURCHASED';

-- CreateTable
CREATE TABLE "furniture_ownerships" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "item_code" VARCHAR(40) NOT NULL,
    "slot" VARCHAR(20) NOT NULL,
    "price_paid" INTEGER NOT NULL,
    "in_use" BOOLEAN NOT NULL,
    "acquired_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "furniture_ownerships_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "furniture_ownerships_user_id_item_code_key" ON "furniture_ownerships"("user_id", "item_code");

-- AddForeignKey
ALTER TABLE "furniture_ownerships" ADD CONSTRAINT "furniture_ownerships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "furniture_ownerships" ADD CONSTRAINT "furniture_ownerships_price_not_negative" CHECK ("price_paid" >= 0);
-- One thing at a time stands in a place.
CREATE UNIQUE INDEX "furniture_ownerships_one_in_place" ON "furniture_ownerships"("user_id", "slot") WHERE "in_use";
