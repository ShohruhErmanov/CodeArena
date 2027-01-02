import { Module } from "@nestjs/common";
import { CareerIdentityModule } from "../career-identity/career-identity.module.js";
import { EconomyModule } from "../economy/economy.module.js";
import { ItemOwnershipService } from "./item-ownership.service.js";
import { OwnershipController } from "./ownership.controller.js";
import { OwnershipService } from "./ownership.service.js";

/** What a player owns. Modules that sell something new import it and use ItemOwnershipService inside their own transaction. */
@Module({ imports: [CareerIdentityModule, EconomyModule], controllers: [OwnershipController], providers: [OwnershipService, ItemOwnershipService], exports: [ItemOwnershipService] })
export class OwnershipModule {}
