import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { PayrollModule } from "../payroll/payroll.module.js";
import { RecruitmentModule } from "../recruitment/recruitment.module.js";
import { EmploymentController } from "./employment.controller.js";
import { EmploymentService } from "./employment.service.js";
import { OffersService } from "./offers.service.js";
import { ReviewsService } from "./reviews.service.js";

/** From the offer to the end of a job. The daily work in between is the module `work`, its pay `payroll`. */
@Module({ imports: [CareerIdentityModule, NotificationsModule, PayrollModule, RecruitmentModule], controllers: [EmploymentController], providers: [OffersService, EmploymentService, ReviewsService] })
export class EmploymentModule {}
