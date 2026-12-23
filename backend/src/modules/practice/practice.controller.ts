import { Body, Controller, Get, HttpCode, Param, Post, Put, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { ChallengeCodeParam, ChecklistItemParam, LessonNumberParam, MarkChecklistItemDto, MaterialTrackParam, SubmitSolutionDto } from "./dto/practice.dto.js";
import { PracticeService } from "./practice.service.js";

/** Practice challenges (HTML/CSS, JavaScript, React, Node.js, Express, quizzes) for signed-in developers. Validation rules never leave the server. */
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

  @Get("lessons/:number/content")
  @ApiOperation({ summary: "A lesson's study text (theory, examples, summary) in your language, once the lesson is unlocked" })
  lessonContent(@CurrentUser() user: RequestUser, @Param() params: LessonNumberParam, @RequestLocale() locale: Locale) {
    return this.practice.lessonContent(user, params.number, locale);
  }

  @Get("materials/:track")
  @ApiOperation({ summary: "Course-level study materials of a track: overview, teacher guide and student checklist (with your ticks)" })
  materials(@CurrentUser() user: RequestUser, @Param() params: MaterialTrackParam, @RequestLocale() locale: Locale) {
    // MATERIAL_TRACKS lists the URL names; the database uses the enum name.
    return this.practice.materials(user, params.track.toUpperCase() as "BACKEND" | "EXPRESS", locale);
  }

  @Put("checklist/:item")
  @ApiOperation({ summary: "Tick or clear one item of a student checklist. A personal note: it grants no XP and unlocks nothing." })
  markChecklistItem(@CurrentUser() user: RequestUser, @Param() params: ChecklistItemParam, @Body() dto: MarkChecklistItemDto) {
    return this.practice.markChecklistItem(user, params.item, dto.done);
  }

  @Get("challenges/:code")
  @ApiOperation({ summary: "One unlocked challenge: instructions, starter code, requirement list and your latest submission" })
  challenge(@CurrentUser() user: RequestUser, @Param() params: ChallengeCodeParam, @RequestLocale() locale: Locale) {
    return this.practice.challenge(user, params.code, locale);
  }

  @Post("challenges/:code/submissions")
  @HttpCode(200)
  @Throttle(rateLimit("PRACTICE_RATE_LIMIT", 30))
  @ApiOperation({ summary: "Submit code (HTML/CSS, JavaScript, React, Node.js or Express) or quiz answers. The server grades it; the first passing submission grants the challenge's XP once." })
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
