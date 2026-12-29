import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { PayrollModule } from "../payroll/payroll.module.js";
import { GradingModule } from "../practice/grading/grading.module.js";
import { XpModule } from "../xp/xp.module.js";
import { WorkController } from "./work.controller.js";
import { WorkService } from "./work.service.js";

/** The daily work of a job: sprints, tickets and simulated pull requests. What a closed sprint earns is the module `payroll`. */
@Module({ imports: [CareerIdentityModule, NotificationsModule, PayrollModule, GradingModule, XpModule], controllers: [WorkController], providers: [WorkService] })
export class WorkModule {}
