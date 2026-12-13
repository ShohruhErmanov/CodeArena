import { Body, Controller, Get, HttpCode, Param, ParseEnumPipe, Post, Put, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { RankCode, RankRequirementKind } from "../../generated/prisma/enums.js";
import { CurrentUser, Public, Roles } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { CareerService } from "./career.service.js";
import { UpsertRequirementDto } from "./dto/career.dto.js";

@ApiTags("career")
@Controller()
export class CareerController {
  constructor(private readonly career: CareerService) {}

  @Public()
  @Get("career/ranks")
  @ApiOperation({ summary: "The career ladder with each rank's current requirements" })
  ranks() {
    return this.career.listRanks();
  }

  @Get("developer/career")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Your rank, next-rank checklist (evaluated server-side) and career history" })
  mine(@CurrentUser() user: RequestUser) {
    return this.career.getCareer(user.id);
  }

  @Post("developer/career/promotions")
  @HttpCode(201)
  @Throttle(rateLimit("PROMOTION_RATE_LIMIT", 10))
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Request promotion to the next rank; 422 with the checklist when requirements are unmet" })
  promote(@CurrentUser() user: RequestUser, @Req() req: Request) {
    return this.career.requestPromotion(user.id, req.ip ?? null);
  }

  @Put("admin/career/ranks/:code/requirements/:kind")
  @Roles("ADMIN")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Create or change a rank requirement (ADMIN, SUPER_ADMIN; audited)" })
  upsertRequirement(
    @CurrentUser() user: RequestUser,
    @Param("code", new ParseEnumPipe(RankCode)) code: RankCode,
    @Param("kind", new ParseEnumPipe(RankRequirementKind)) kind: RankRequirementKind,
    @Body() dto: UpsertRequirementDto,
    @Req() req: Request,
  ) {
    return this.career.upsertRequirement(user.id, code, kind, dto, req.ip ?? null);
  }
}
