import { Module } from "@nestjs/common";
import { EconomyModule } from "../economy/economy.module.js";
import { XpModule } from "../xp/xp.module.js";
import { VehiclesController } from "./vehicles.controller.js";
import { VehiclesService } from "./vehicles.service.js";

/** Cars bought with CA Coins or XP at the dealerships of the 3D city: catalogue, ownership and where an owned car stands. */
@Module({ imports: [XpModule, EconomyModule], controllers: [VehiclesController], providers: [VehiclesService] })
export class VehiclesModule {}
