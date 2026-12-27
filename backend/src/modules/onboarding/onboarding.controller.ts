import { Body, Controller, Get, HttpCode, Post } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { OnboardingEventDto } from "./dto/onboarding.dto.js";
import { OnboardingService } from "./onboarding.service.js";

@ApiTags("onboarding")
@ApiCookieAuth("ca_session")
@Controller("onboarding")
export class OnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Get()
  @ApiOperation({ summary: "How far you are with the introduction to the city; null for accounts older than it" })
  get(@CurrentUser() user: RequestUser) {
    return this.onboarding.get(user.id);
  }

  @Post("events")
  @HttpCode(200)
  @Throttle(rateLimit("ONBOARDING_RATE_LIMIT", 60))
  @ApiOperation({ summary: "Report a step of the introduction. Repeated and late steps change nothing; it grants nothing" })
  record(@CurrentUser() user: RequestUser, @Body() dto: OnboardingEventDto) {
    return this.onboarding.record(user.id, dto);
  }
}
