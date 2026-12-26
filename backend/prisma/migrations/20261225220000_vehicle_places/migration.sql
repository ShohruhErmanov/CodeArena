-- Every bought vehicle may stand in the world at once, each at its own place. No row is changed: vehicles in the garage
-- stay there, and the ones in the world keep their place.

-- DropIndex: the rule that sent an owner's other vehicle to the garage. The ownership trigger and the CHECKs stay.
DROP INDEX "owned_vehicles_one_active";
-- CreateIndex: an owner's vehicles in the world are read at every start of the city.
CREATE INDEX "owned_vehicles_owner_id_status_idx" ON "owned_vehicles"("owner_id", "status");

-- AlterTable: height above the ground plane, metres; unknown for vehicles parked before this column existed
ALTER TABLE "owned_vehicles" ADD COLUMN "y" DOUBLE PRECISION;
ALTER TABLE "owned_vehicles" ADD CONSTRAINT "owned_vehicles_height_while_active" CHECK ("y" IS NULL OR "status" = 'ACTIVE');
