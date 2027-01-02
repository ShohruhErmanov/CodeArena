import { Controller, Get, Query } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { PurchaseQuery } from "./dto/ownership.dto.js";
import { OwnershipService } from "./ownership.service.js";

/** Reading only: each thing is bought where it is sold. */
@ApiTags("ownership")
@ApiCookieAuth("ca_session")
@Controller("ownership")
export class OwnershipController {
  constructor(private readonly ownership: OwnershipService) {}

  @Get()
  @ApiOperation({ summary: "Everything you own: homes, vehicles, furniture and the rest, each with what you paid" })
  mine(@CurrentUser() user: RequestUser) {
    return this.ownership.things(user.id);
  }

  @Get("purchases")
  @ApiOperation({ summary: "Everything you have paid for, in CA Coins or XP, newest first" })
  purchases(@CurrentUser() user: RequestUser, @Query() query: PurchaseQuery) {
    return this.ownership.purchases(user.id, query);
  }
}
