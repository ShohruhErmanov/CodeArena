import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { GradingModule } from "../practice/grading/grading.module.js";
import { WorkController } from "./work.controller.js";
import { WorkService } from "./work.service.js";

/** The daily work of a job: sprints, tickets and simulated pull requests. It pays nothing yet; pay is the next phase. */
@Module({ imports: [CareerIdentityModule, NotificationsModule, GradingModule], controllers: [WorkController], providers: [WorkService] })
export class WorkModule {}
