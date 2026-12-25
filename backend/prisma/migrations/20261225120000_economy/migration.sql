-- CA Coins: wallets, their ledger, shop purchases and job shifts. Additive only: XP, ranks, accounts and bought cars are unchanged.
-- Wallets of existing accounts are opened by the server the first time they are needed (WalletService.open), once each.

-- AlterEnum (the new values are not used in this migration, so it is safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'VEHICLE_REPAINTED';
ALTER TYPE "AuditAction" ADD VALUE 'PRODUCT_PURCHASED';
ALTER TYPE "AuditAction" ADD VALUE 'JOB_SHIFT_COMPLETED';

-- CreateEnum
CREATE TYPE "CoinTransactionType" AS ENUM ('INITIAL_BALANCE', 'SALARY', 'EDUCATION_REWARD', 'JOB_REWARD', 'PURCHASE', 'SERVICE_PAYMENT', 'OTHER_REWARD');
CREATE TYPE "JobShiftStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'FAILED', 'QUIT');
CREATE TYPE "Currency" AS ENUM ('XP', 'COINS');

-- AlterTable: a price in coins for every car; the seed (db:seed:vehicles) sets the real ones
ALTER TABLE "vehicle_models" ADD COLUMN "price_coins" INTEGER;
UPDATE "vehicle_models" SET "price_coins" = "price_xp" * 40;
ALTER TABLE "vehicle_models" ALTER COLUMN "price_coins" SET NOT NULL;
ALTER TABLE "vehicle_models" ADD CONSTRAINT "vehicle_models_price_coins_positive" CHECK ("price_coins" > 0);

-- AlterTable: every car bought so far was paid with XP
ALTER TABLE "owned_vehicles" ADD COLUMN "paid_with" "Currency" NOT NULL DEFAULT 'XP';
ALTER TABLE "owned_vehicles" ADD COLUMN "paint" VARCHAR(20);

-- CreateTable
CREATE TABLE "wallets" (
    "user_id" UUID NOT NULL,
    "balance" INTEGER NOT NULL,
    "opening_balance" INTEGER NOT NULL,
    "total_earned" INTEGER NOT NULL DEFAULT 0,
    "total_spent" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("user_id")
);
CREATE TABLE "coin_transactions" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "CoinTransactionType" NOT NULL,
    "amount" INTEGER NOT NULL,
    "balance_after" INTEGER NOT NULL,
    "description" VARCHAR(200) NOT NULL,
    "source" VARCHAR(32) NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "idempotency_key" VARCHAR(160) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coin_transactions_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "product_purchases" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "product_code" VARCHAR(40) NOT NULL,
    "price" INTEGER NOT NULL,
    "request_id" UUID NOT NULL,
    "active_until" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_purchases_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "job_shifts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "job_code" VARCHAR(40) NOT NULL,
    "status" "JobShiftStatus" NOT NULL DEFAULT 'ACTIVE',
    "plan" JSONB NOT NULL,
    "step" INTEGER NOT NULL DEFAULT 0,
    "mistakes" INTEGER NOT NULL DEFAULT 0,
    "reward" INTEGER NOT NULL,
    "paid" INTEGER,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "step_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "finished_at" TIMESTAMPTZ(3),

    CONSTRAINT "job_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "coin_transactions_idempotency_key_key" ON "coin_transactions"("idempotency_key");
CREATE INDEX "coin_transactions_user_id_id_idx" ON "coin_transactions"("user_id", "id");
CREATE UNIQUE INDEX "product_purchases_user_id_request_id_key" ON "product_purchases"("user_id", "request_id");
CREATE INDEX "product_purchases_user_id_product_code_idx" ON "product_purchases"("user_id", "product_code");
CREATE INDEX "job_shifts_user_id_job_code_started_at_idx" ON "job_shifts"("user_id", "job_code", "started_at");

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "coin_transactions" ADD CONSTRAINT "coin_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "product_purchases" ADD CONSTRAINT "product_purchases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "job_shifts" ADD CONSTRAINT "job_shifts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rules Prisma cannot express
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_never_negative" CHECK ("balance" >= 0 AND "opening_balance" >= 0 AND "total_earned" >= 0 AND "total_spent" >= 0);
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_adds_up" CHECK ("balance" = "opening_balance" + "total_earned" - "total_spent");
ALTER TABLE "coin_transactions" ADD CONSTRAINT "coin_transactions_balance_not_negative" CHECK ("balance_after" >= 0);
ALTER TABLE "coin_transactions" ADD CONSTRAINT "coin_transactions_sign" CHECK (
  CASE WHEN "type" IN ('PURCHASE', 'SERVICE_PAYMENT') THEN "amount" < 0 WHEN "type" = 'INITIAL_BALANCE' THEN "amount" >= 0 ELSE "amount" > 0 END
);
ALTER TABLE "product_purchases" ADD CONSTRAINT "product_purchases_price_positive" CHECK ("price" > 0);
ALTER TABLE "job_shifts" ADD CONSTRAINT "job_shifts_numbers" CHECK ("step" >= 0 AND "mistakes" >= 0 AND "reward" > 0 AND ("paid" IS NULL OR "paid" >= 0));
ALTER TABLE "job_shifts" ADD CONSTRAINT "job_shifts_paid_when_completed" CHECK (("status" = 'COMPLETED') = ("paid" IS NOT NULL));
-- What is kept for good is bought once.
CREATE UNIQUE INDEX "product_purchases_one_kept" ON "product_purchases"("user_id", "product_code") WHERE "active_until" IS NULL;
-- One shift at a time, whatever requests arrive at once.
CREATE UNIQUE INDEX "job_shifts_one_active" ON "job_shifts"("user_id") WHERE "status" = 'ACTIVE';

-- The ledger and purchases are history: append-only (function from the Slice 2 migration).
CREATE TRIGGER "coin_transactions_append_only" BEFORE UPDATE OR DELETE ON "coin_transactions"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();
CREATE TRIGGER "product_purchases_append_only" BEFORE UPDATE OR DELETE ON "product_purchases"
FOR EACH ROW EXECUTE FUNCTION "reject_history_mutation"();

-- What a car was paid with belongs to its purchase, which cannot be changed; its paint can.
CREATE OR REPLACE FUNCTION "guard_vehicle_ownership"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'owned vehicles cannot be deleted';
  END IF;
  IF (NEW."id", NEW."owner_id", NEW."model_code", NEW."plate", NEW."purchase_price", NEW."paid_with", NEW."purchased_at")
     IS DISTINCT FROM (OLD."id", OLD."owner_id", OLD."model_code", OLD."plate", OLD."purchase_price", OLD."paid_with", OLD."purchased_at") THEN
    RAISE EXCEPTION 'the ownership of a vehicle cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;
