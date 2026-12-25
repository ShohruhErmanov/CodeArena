import { Module } from "@nestjs/common";
import { EconomyController } from "./economy.controller.js";
import { EconomyService } from "./economy.service.js";
import { WalletService } from "./wallet.service.js";

/** CA Coins. Modules that pay or charge the player import it and use WalletService inside their own transaction. */
@Module({ controllers: [EconomyController], providers: [EconomyService, WalletService], exports: [WalletService] })
export class EconomyModule {}
