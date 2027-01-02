-- Virtual economy, phase 1: one table for everything new that can be owned. Additive only: no existing table changes and no
-- row is written. Homes, cars and furniture stay in their own tables.

-- CreateEnum
CREATE TYPE "ItemKind" AS ENUM ('ROOM_ITEM', 'ROOM_STYLE', 'VEHICLE_PART', 'PROFILE_COSMETIC');

-- CreateEnum
CREATE TYPE "ItemStatus" AS ENUM ('OWNED', 'REVOKED');

-- AlterEnum (the new value is not used in this migration, so it is safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'ITEM_PURCHASED';

-- CreateTable
CREATE TABLE "item_ownerships" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "item_code" VARCHAR(60) NOT NULL,
    "kind" "ItemKind" NOT NULL,
    "copy" INTEGER NOT NULL,
    "price_paid" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'COINS',
    "request_id" UUID NOT NULL,
    "status" "ItemStatus" NOT NULL DEFAULT 'OWNED',
    "acquired_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "item_ownerships_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "item_ownerships_user_id_request_id_key" ON "item_ownerships"("user_id", "request_id");

-- CreateIndex
CREATE INDEX "item_ownerships_user_id_kind_idx" ON "item_ownerships"("user_id", "kind");

-- AddForeignKey
ALTER TABLE "item_ownerships" ADD CONSTRAINT "item_ownerships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "item_ownerships" ADD CONSTRAINT "item_ownerships_numbers" CHECK ("copy" >= 1 AND "price_paid" >= 0);
-- The first, second … of a thing exist once each, so two purchases at once can never both be the last one allowed.
CREATE UNIQUE INDEX "item_ownerships_one_of_each_copy" ON "item_ownerships"("user_id", "item_code", "copy") WHERE "status" = 'OWNED';

-- Who bought what, when and for how much never changes, and no row goes away. Only the status can.
CREATE FUNCTION "guard_item_ownership"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'owned items cannot be deleted';
  END IF;
  IF (NEW."id", NEW."user_id", NEW."item_code", NEW."kind", NEW."copy", NEW."price_paid", NEW."currency", NEW."request_id", NEW."acquired_at")
     IS DISTINCT FROM (OLD."id", OLD."user_id", OLD."item_code", OLD."kind", OLD."copy", OLD."price_paid", OLD."currency", OLD."request_id", OLD."acquired_at") THEN
    RAISE EXCEPTION 'the ownership of an item cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "item_ownerships_guard" BEFORE UPDATE OR DELETE ON "item_ownerships"
FOR EACH ROW EXECUTE FUNCTION "guard_item_ownership"();
