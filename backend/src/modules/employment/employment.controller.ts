import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { AskDto, OnboardingStepDto, RetroDto } from "./dto/employment.dto.js";
import { EmploymentService } from "./employment.service.js";
import { OffersService } from "./offers.service.js";
import { ReviewsService } from "./reviews.service.js";

const uuid = new ParseUUIDPipe();
const LIMIT = rateLimit("EMPLOYMENT_RATE_LIMIT", 30);

/** Offers and your job. The owner is always the session user; pay, dates and people come from the server. */
@ApiTags("employment")
@ApiCookieAuth("ca_session")
@Controller()
export class EmploymentController {
  constructor(
    private readonly offers: OffersService,
    private readonly employment: EmploymentService,
    private readonly reviews: ReviewsService,
  ) {}

  @Get("applications/:id/offer")
  @ApiOperation({ summary: "The offer of one of your applications. Its time runs from the first look" })
  offer(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @RequestLocale() locale: Locale) {
    return this.offers.one(user.id, id, locale);
  }

  @Post("applications/:id/offer/negotiate")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Ask once for more pay inside the band. The answer follows from your records" })
  negotiate(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: AskDto, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.offers.negotiate(user.id, id, dto.pay, req.ip ?? null, locale);
  }

  @Post("applications/:id/offer/accept")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Accept the offer: your contract begins. One job at a time" })
  accept(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.offers.accept(user.id, id, false, req.ip ?? null, locale);
  }

  @Post("applications/:id/offer/transfer")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Accept the offer and leave your present company with the same step. What you finished there is paid" })
  transfer(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.offers.accept(user.id, id, true, req.ip ?? null, locale);
  }

  @Post("applications/:id/offer/decline")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Decline the offer. It costs nothing" })
  decline(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.offers.decline(user.id, id, req.ip ?? null, locale);
  }

  @Get("employment")
  @ApiOperation({ summary: "Your job with its first working day and your mentor, and the jobs before it" })
  mine(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale) {
    return this.employment.view(user.id, locale);
  }

  @Post("employment/first-day")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Finish the present step of the first working day. Wrong answers are named and can be given again" })
  step(@CurrentUser() user: RequestUser, @Body() dto: OnboardingStepDto, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.employment.completeStep(user.id, dto, req.ip ?? null, locale);
  }

  @Post("employment/resign")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Resign from your job. It costs nothing" })
  resign(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.employment.resign(user.id, req.ip ?? null, locale);
  }

  @Get("employment/review")
  @ApiOperation({ summary: "What the next step up asks for and what your records show, past reviews, and your reputation" })
  review(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale) {
    return this.reviews.view(user.id, locale);
  }

  @Post("employment/review")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Ask your team lead for a review. It decides from your records and can take nothing away" })
  askReview(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.reviews.ask(user.id, req.ip ?? null, locale);
  }

  @Get("employment/retro")
  @ApiOperation({ summary: "The talk about your last closed sprint" })
  retro(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale) {
    return this.reviews.talk(user.id, locale);
  }

  @Post("employment/retro")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Say what went well and what you want to change. Voluntary; the first answer for a sprint stands" })
  answerRetro(@CurrentUser() user: RequestUser, @Body() dto: RetroDto, @RequestLocale() locale: Locale) {
    return this.reviews.answerTalk(user.id, dto, locale);
  }
}
