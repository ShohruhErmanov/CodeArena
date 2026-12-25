import { Module } from "@nestjs/common";
import { EconomyModule } from "../economy/economy.module.js";
import { JobsController } from "./jobs.controller.js";
import { JobsService } from "./jobs.service.js";

/** City jobs (config/economy.ts). Not the IT companies of the career system: those have no backend yet. */
@Module({ imports: [EconomyModule], controllers: [JobsController], providers: [JobsService] })
export class JobsModule {}
