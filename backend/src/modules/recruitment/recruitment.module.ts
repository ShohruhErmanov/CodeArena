import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { GradingModule } from "../practice/grading/grading.module.js";
import { ApplicationsService } from "./applications.service.js";
import { RecruitmentController } from "./recruitment.controller.js";
import { ResumeService } from "./resume.service.js";

/** From the CV to the decision. The contract that follows an offer belongs to the module `employment`. */
@Module({ imports: [CareerIdentityModule, NotificationsModule, GradingModule], controllers: [RecruitmentController], providers: [ResumeService, ApplicationsService], exports: [ResumeService, ApplicationsService] })
export class RecruitmentModule {}
