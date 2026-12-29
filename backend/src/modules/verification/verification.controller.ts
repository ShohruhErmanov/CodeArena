import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser, Roles } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { reviewIn } from "../assessments/assessment-i18n.js";
import { CreateVerificationDto, ReviewDecisionDto, ReviewQueueQuery } from "./dto/verification.dto.js";
import { VerificationService } from "./verification.service.js";

@ApiTags("skill verification")
@ApiCookieAuth("ca_session")
@Controller()
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  @Post("developer/skill-verifications")
  @HttpCode(201)
  @Throttle(rateLimit("VERIFICATION_RATE_LIMIT", 10))
  @ApiOperation({ summary: "Submit a passed attempt (and evidence when required) for mentor review" })
  request(@CurrentUser() user: RequestUser, @Body() dto: CreateVerificationDto, @Req() req: Request) {
    return this.verification.request(user.id, dto, req.ip ?? null);
  }

  @Post("developer/skill-verifications/:id/withdrawal")
  @HttpCode(200)
  @ApiOperation({ summary: "Withdraw your pending verification request" })
  withdraw(@CurrentUser() user: RequestUser, @Param("id", new ParseUUIDPipe()) id: string, @Req() req: Request) {
    return this.verification.withdraw(user.id, id, req.ip ?? null);
  }

  @Get("mentor/skill-reviews")
  @Roles("MENTOR", "ADMIN")
  @ApiOperation({ summary: "Review queue (MENTOR, ADMIN, SUPER_ADMIN); never includes your own requests" })
  queue(@CurrentUser() user: RequestUser, @Query() query: ReviewQueueQuery) {
    return this.verification.queue(user, query);
  }

  @Get("mentor/skill-reviews/:id")
  @Roles("MENTOR", "ADMIN")
  @ApiOperation({ summary: "Evidence, assessment result and review history of one request" })
  async detail(@CurrentUser() user: RequestUser, @Param("id", new ParseUUIDPipe()) id: string, @RequestLocale() locale: Locale) {
    return reviewIn(locale, await this.verification.detail(user, id));
  }

  @Post("mentor/skill-reviews/:id/decision")
  @HttpCode(200)
  @Roles("MENTOR", "ADMIN")
  @Throttle(rateLimit("REVIEW_RATE_LIMIT", 30))
  @ApiOperation({ summary: "Approve or reject with feedback; approval grants the level atomically" })
  decide(@CurrentUser() user: RequestUser, @Param("id", new ParseUUIDPipe()) id: string, @Body() dto: ReviewDecisionDto, @Req() req: Request) {
    return this.verification.decide(user, id, dto, req.ip ?? null);
  }
}
