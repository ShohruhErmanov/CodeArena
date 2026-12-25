-- Vehicles bought with XP: additive only. Existing XP, ledger rows and accounts are unchanged.

-- AlterEnum (the new value is not used in this migration, so it is safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'VEHICLE_PURCHASED';

-- CreateEnum
CREATE TYPE "XpSpendSource" AS ENUM ('VEHICLE_PURCHASE');
CREATE TYPE "VehicleBrand" AS ENUM ('MERCEDES_BENZ', 'BMW');
CREATE TYPE "VehicleCategory" AS ENUM ('SEDAN', 'COUPE', 'SUV', 'SPORTS', 'CLASSIC');
CREATE TYPE "VehicleStatus" AS ENUM ('GARAGED', 'ACTIVE');

-- AlterTable: what has been paid; the balance is xp - xp_spent
ALTER TABLE "developer_profiles" ADD COLUMN "xp_spent" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_xp_spent_covered" CHECK ("xp_spent" >= 0 AND "xp_spent" <= "xp");

-- CreateTable
CREATE TABLE "xp_spendings" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "source" "XpSpendSource" NOT NULL,
    "source_id" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "xp_spendings_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "vehicle_models" (
    "code" VARCHAR(40) NOT NULL,
    "brand" "VehicleBrand" NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "category" "VehicleCategory" NOT NULL,
    "price_xp" INTEGER NOT NULL,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "vehicle_models_pkey" PRIMARY KEY ("code")
);
CREATE TABLE "owned_vehicles" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "model_code" VARCHAR(40) NOT NULL,
    "plate" VARCHAR(12) NOT NULL,
    "purchase_price" INTEGER NOT NULL,
    "purchased_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "VehicleStatus" NOT NULL DEFAULT 'GARAGED',
    "x" DOUBLE PRECISION,
    "z" DOUBLE PRECISION,
    "yaw" DOUBLE PRECISION,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "owned_vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "xp_spendings_source_source_id_key" ON "xp_spendings"("source", "source_id");
CREATE INDEX "xp_spendings_user_id_created_at_idx" ON "xp_spendings"("user_id", "created_at");
CREATE UNIQUE INDEX "owned_vehicles_plate_key" ON "owned_vehicles"("plate");
CREATE UNIQUE INDEX "owned_vehicles_owner_id_model_code_key" ON "owned_vehicles"("owner_id", "model_code");
CREATE INDEX "owned_vehicles_model_code_idx" ON "owned_vehicles"("model_code");

-- AddForeignKey
ALTER TABLE "xp_spendings" ADD CONSTRAINT "xp_spendings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "owned_vehicles" ADD CONSTRAINT "owned_vehicles_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "owned_vehicles" ADD CONSTRAINT "owned_vehicles_model_code_fkey" FOREIGN KEY ("model_code") REFERENCES "vehicle_models"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rules Prisma cannot express
ALTER TABLE "xp_spendings" ADD CONSTRAINT "xp_spendings_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "vehicle_models" ADD CONSTRAINT "vehicle_models_price_positive" CHECK ("price_xp" > 0);
ALTER TABLE "owned_vehicles" ADD CONSTRAINT "owned_vehicles_price_positive" CHECK ("purchase_price" > 0);
ALTER TABLE "owned_vehicles" ADD CONSTRAINT "owned_vehicles_place_while_active" CHECK (
  ("status" = 'ACTIVE') = ("x" IS NOT NULL AND "z" IS NOT NULL AND "yaw" IS NOT NULL)
);
-- One vehicle of an owner in the world at a time, whatever requests arrive at once.
CREATE UNIQUE INDEX "owned_vehicles_one_active" ON "owned_vehicles"("owner_id") WHERE "status" = 'ACTIVE';

-- Payments are history: append-only (function from the Slice 2 migration).
CREATE TRIGGER "xp_spendings_append_only" BEFORE UPDATE OR DELETE ON "xp_spendings"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();

-- A bought vehicle stays its buyer's: only where it stands may change.
CREATE FUNCTION "guard_vehicle_ownership"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'owned vehicles cannot be deleted';
  END IF;
  IF (NEW."id", NEW."owner_id", NEW."model_code", NEW."plate", NEW."purchase_price", NEW."purchased_at")
     IS DISTINCT FROM (OLD."id", OLD."owner_id", OLD."model_code", OLD."plate", OLD."purchase_price", OLD."purchased_at") THEN
    RAISE EXCEPTION 'the ownership of a vehicle cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "owned_vehicles_guard" BEFORE UPDATE OR DELETE ON "owned_vehicles"
FOR EACH ROW EXECUTE FUNCTION "guard_vehicle_ownership"();
