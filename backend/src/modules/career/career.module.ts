import { Module } from "@nestjs/common";
import { CareerMetricsService } from "./career-metrics.service.js";
import { CareerController } from "./career.controller.js";
import { CareerService } from "./career.service.js";

@Module({ controllers: [CareerController], providers: [CareerService, CareerMetricsService], exports: [CareerService] })
export class CareerModule {}
