import { Module } from "@nestjs/common";
import { EconomyModule } from "../economy/economy.module.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";

@Module({ imports: [EconomyModule], controllers: [AuthController], providers: [AuthService] })
export class AuthModule {}
