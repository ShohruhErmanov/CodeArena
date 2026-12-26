import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser, Public } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { PurchaseVehicleDto, RepaintVehicleDto, VehiclePlaceDto } from "./dto/vehicles.dto.js";
import { VehiclesService } from "./vehicles.service.js";

const uuid = new ParseUUIDPipe();
const WRITE_LIMIT = rateLimit("VEHICLE_RATE_LIMIT", 30);
/** A car on the move reports where it is every few seconds. */
const MOVE_LIMIT = rateLimit("VEHICLE_RATE_LIMIT", 60);

@ApiTags("vehicles")
@ApiCookieAuth("ca_session")
@Controller("vehicles")
export class VehiclesController {
  constructor(private readonly vehicles: VehiclesService) {}

  @Public()
  @Get("catalog")
  @ApiOperation({ summary: "Cars the dealerships sell, with their prices in CA Coins and XP (public)" })
  catalog() {
    return this.vehicles.catalog();
  }

  @Get("mine")
  @ApiOperation({ summary: "Your vehicles and your XP balance" })
  mine(@CurrentUser() user: RequestUser) {
    return this.vehicles.garage(user.id);
  }

  @Post("purchases")
  @HttpCode(201)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Buy a car with CA Coins or XP. One of each model; a repeated request is refused and charges nothing" })
  purchase(@CurrentUser() user: RequestUser, @Body() dto: PurchaseVehicleDto, @Req() req: Request) {
    return this.vehicles.purchase(user.id, dto, req.ip ?? null);
  }

  @Post(":id/spawn")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "GARAGED → ACTIVE at a place in the world, or to another place; your other vehicles stay where they are" })
  spawn(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: VehiclePlaceDto) {
    return this.vehicles.spawn(user.id, id, dto);
  }

  @Put(":id/place")
  @Throttle(MOVE_LIMIT)
  @ApiOperation({ summary: "Where your active vehicle stands now" })
  move(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: VehiclePlaceDto) {
    return this.vehicles.move(user.id, id, dto);
  }

  @Post(":id/park")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "ACTIVE → GARAGED" })
  park(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string) {
    return this.vehicles.park(user.id, id);
  }

  @Post(":id/paint")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Repaint your vehicle at the auto service, where it must stand. Paid in CA Coins" })
  repaint(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: RepaintVehicleDto, @Req() req: Request) {
    return this.vehicles.repaint(user.id, id, dto.color, req.ip ?? null);
  }

  @Post(":id/driver")
  @HttpCode(200)
  @Throttle(MOVE_LIMIT)
  @ApiOperation({ summary: "Asks to get behind the wheel: only the owner, only while the vehicle is in the world" })
  drive(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string) {
    return this.vehicles.authorizeDriving(user.id, id);
  }
}
