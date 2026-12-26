-- Two more dealerships and the kinds of car they sell. The new values are not used in this migration, so it is safe inside
-- its transaction; the models themselves come from the seed (db:seed:vehicles).
ALTER TYPE "VehicleBrand" ADD VALUE 'CHEVROLET';
ALTER TYPE "VehicleBrand" ADD VALUE 'BYD';
ALTER TYPE "VehicleCategory" ADD VALUE 'HATCHBACK';
ALTER TYPE "VehicleCategory" ADD VALUE 'MINIVAN';
