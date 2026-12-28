import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { EconomyModule } from "../economy/economy.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { RecruitmentModule } from "../recruitment/recruitment.module.js";
import { TutorialController } from "./tutorial.controller.js";
import { TutorialService } from "./tutorial.service.js";

@Module({ imports: [CareerIdentityModule, EconomyModule, NotificationsModule, RecruitmentModule], controllers: [TutorialController], providers: [TutorialService] })
export class TutorialModule {}
