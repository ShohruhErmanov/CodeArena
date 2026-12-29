import { Body, Controller, Get, HttpCode, Param, Post, Put, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { HousingCodeDto, PlaceFurnitureDto } from "./dto/housing.dto.js";
import { HousingService } from "./housing.service.js";

const WRITE_LIMIT = rateLimit("ECONOMY_RATE_LIMIT", 30);

/** Every answer is the whole of it: homes, furniture and upkeep as they are now. */
@ApiTags("housing")
@ApiCookieAuth("ca_session")
@Controller("housing")
export class HousingController {
  constructor(private readonly housing: HousingService) {}

  @Get()
  @ApiOperation({ summary: "Every home and piece of furniture with its price, which of them are yours, and your upkeep" })
  mine(@CurrentUser() user: RequestUser) {
    return this.housing.view(user.id);
  }

  @Post("homes")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Buy a home and move in. Each can be bought once" })
  buyHome(@CurrentUser() user: RequestUser, @Body() { code }: HousingCodeDto, @Req() req: Request) {
    return this.housing.buyHome(user.id, code, req.ip ?? null);
  }

  @Put("current")
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Move into another home of yours, free of charge" })
  move(@CurrentUser() user: RequestUser, @Body() { code }: HousingCodeDto, @Req() req: Request) {
    return this.housing.moveTo(user.id, code, req.ip ?? null);
  }

  @Post("furniture")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Buy a piece of furniture; it takes its place at once. Each can be bought once" })
  buyFurniture(@CurrentUser() user: RequestUser, @Body() { code }: HousingCodeDto, @Req() req: Request) {
    return this.housing.buyFurniture(user.id, code, req.ip ?? null);
  }

  @Put("furniture/:code")
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Put a thing of yours in its place, or away" })
  place(@CurrentUser() user: RequestUser, @Param("code") code: string, @Body() { inUse }: PlaceFurnitureDto) {
    return this.housing.place(user.id, code, inUse);
  }
}
