import { Body, Controller, Get, HttpCode, Post, Query, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser, Public } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { PurchaseProductDto, TransactionQuery } from "./dto/economy.dto.js";
import { EconomyService } from "./economy.service.js";

const WRITE_LIMIT = rateLimit("ECONOMY_RATE_LIMIT", 30);

/** Nothing here adds coins or sets a balance: rewards come from the modules that check the work. */
@ApiTags("economy")
@ApiCookieAuth("ca_session")
@Controller("economy")
export class EconomyController {
  constructor(private readonly economy: EconomyService) {}

  @Public()
  @Get("catalog")
  @ApiOperation({ summary: "What the city's shops and services sell, with prices in CA Coins (public)" })
  catalog() {
    return this.economy.catalog();
  }

  @Get("wallet")
  @ApiOperation({ summary: "Your balance, totals, latest transactions and what you bought that still works" })
  wallet(@CurrentUser() user: RequestUser) {
    return this.economy.wallet(user.id);
  }

  @Get("transactions")
  @ApiOperation({ summary: "Your transactions, newest first; income or payments only with direction" })
  transactions(@CurrentUser() user: RequestUser, @Query() query: TransactionQuery) {
    return this.economy.transactions(user.id, query);
  }

  @Post("purchases")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Buy a product. The same requestId again is the same purchase and charges nothing" })
  purchase(@CurrentUser() user: RequestUser, @Body() dto: PurchaseProductDto, @Req() req: Request) {
    return this.economy.purchase(user.id, dto, req.ip ?? null);
  }
}
