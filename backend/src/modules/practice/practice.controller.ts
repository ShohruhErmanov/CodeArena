import { Body, Controller, Get, HttpCode, Param, Post, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { ChallengeCodeParam, SubmitSolutionDto } from "./dto/practice.dto.js";
import { PracticeService } from "./practice.service.js";

/** HTML/CSS practice challenges for signed-in developers. Validation rules never leave the server. */
@ApiTags("practice")
@ApiCookieAuth("ca_session")
@Controller("practice")
export class PracticeController {
  constructor(private readonly practice: PracticeService) {}

  @Get("lessons")
  @ApiOperation({ summary: "Curriculum lessons with each challenge's state (locked, available, completed) and your progress" })
  catalog(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale) {
    return this.practice.catalog(user, locale);
  }

  @Get("challenges/:code")
  @ApiOperation({ summary: "One unlocked challenge: instructions, starter code, requirement list and your latest submission" })
  challenge(@CurrentUser() user: RequestUser, @Param() params: ChallengeCodeParam, @RequestLocale() locale: Locale) {
    return this.practice.challenge(user, params.code, locale);
  }

  @Post("challenges/:code/submissions")
  @HttpCode(200)
  @Throttle(rateLimit("PRACTICE_RATE_LIMIT", 30))
  @ApiOperation({ summary: "Submit HTML and CSS. The server validates it; the first passing submission grants the challenge's XP once." })
  submit(
    @CurrentUser() user: RequestUser,
    @Param() params: ChallengeCodeParam,
    @Body() dto: SubmitSolutionDto,
    @Req() req: Request,
    @RequestLocale() locale: Locale,
  ) {
    return this.practice.submit(user, params.code, dto, req.ip ?? null, locale);
  }
}
