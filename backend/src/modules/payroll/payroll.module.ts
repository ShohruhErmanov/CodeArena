import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { EconomyModule } from "../economy/economy.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { PayrollController } from "./payroll.controller.js";
import { PayrollService } from "./payroll.service.js";

/** Pay for the daily work. `work` and `employment` hand it the sprints they close. */
@Module({ imports: [CareerIdentityModule, EconomyModule, NotificationsModule], controllers: [PayrollController], providers: [PayrollService], exports: [PayrollService] })
export class PayrollModule {}
