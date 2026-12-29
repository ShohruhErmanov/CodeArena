import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { EconomyModule } from "../economy/economy.module.js";
import { HousingController } from "./housing.controller.js";
import { HousingService } from "./housing.service.js";

/** Homes, furniture and upkeep. `payroll` asks it what a payslip has to carry. */
@Module({ imports: [CareerIdentityModule, EconomyModule], controllers: [HousingController], providers: [HousingService], exports: [HousingService] })
export class HousingModule {}
