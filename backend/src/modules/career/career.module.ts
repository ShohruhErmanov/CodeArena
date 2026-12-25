import { Module } from "@nestjs/common";
import { EconomyModule } from "../economy/economy.module.js";
import { CareerMetricsService } from "./career-metrics.service.js";
import { CareerController } from "./career.controller.js";
import { CareerService } from "./career.service.js";

@Module({ imports: [EconomyModule], controllers: [CareerController], providers: [CareerService, CareerMetricsService], exports: [CareerService] })
export class CareerModule {}
