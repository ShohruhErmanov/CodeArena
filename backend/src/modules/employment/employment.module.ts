import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { RecruitmentModule } from "../recruitment/recruitment.module.js";
import { EmploymentController } from "./employment.controller.js";
import { EmploymentService } from "./employment.service.js";
import { OffersService } from "./offers.service.js";

/** From the offer to the end of a job. The daily work in between is the module `work`; pay and promotion are later phases of the career simulator. */
@Module({ imports: [CareerIdentityModule, NotificationsModule, RecruitmentModule], controllers: [EmploymentController], providers: [OffersService, EmploymentService] })
export class EmploymentModule {}
