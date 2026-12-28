import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { EconomyModule } from "../economy/economy.module.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";

@Module({ imports: [EconomyModule, CareerIdentityModule], controllers: [AuthController], providers: [AuthService] })
export class AuthModule {}
