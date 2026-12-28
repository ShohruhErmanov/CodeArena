import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { CareerIdentityController } from "./career-identity.controller.js";
import { CareerIdentityService } from "./career-identity.service.js";

@Module({ imports: [NotificationsModule], controllers: [CareerIdentityController], providers: [CareerIdentityService], exports: [CareerIdentityService] })
export class CareerIdentityModule {}
