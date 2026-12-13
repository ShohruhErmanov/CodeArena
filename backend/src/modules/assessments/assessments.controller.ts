import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, ParseUUIDPipe, Post, Query, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { PageQuery } from "../skills/dto/skills.dto.js";
import { AssessmentsService } from "./assessments.service.js";
import { SubmitAttemptDto } from "./dto/assessment.dto.js";

@ApiTags("assessments")
@ApiCookieAuth("ca_session")
@Controller()
export class AssessmentsController {
  constructor(private readonly assessments: AssessmentsService) {}

  @Post("assessments/:id/attempts")
  @HttpCode(201)
  @Throttle(rateLimit("ASSESSMENT_RATE_LIMIT", 20))
  @ApiOperation({ summary: "Start (or resume) an attempt; eligibility and the time limit are enforced server-side" })
  start(@CurrentUser() user: RequestUser, @Param("id", ParseIntPipe) id: number) {
    return this.assessments.start(user.id, id);
  }

  @Get("assessment-attempts/:id")
  @ApiOperation({ summary: "One of your attempts: questions while in progress, scored result afterwards" })
  view(@CurrentUser() user: RequestUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.assessments.view(id, user.id);
  }

  @Post("assessment-attempts/:id/submission")
  @HttpCode(200)
  @Throttle(rateLimit("ASSESSMENT_RATE_LIMIT", 20))
  @ApiOperation({ summary: "Submit answers or code; the server scores it. Exactly one submission per attempt." })
  submit(@CurrentUser() user: RequestUser, @Param("id", new ParseUUIDPipe()) id: string, @Body() dto: SubmitAttemptDto, @Req() req: Request) {
    return this.assessments.submit(user.id, id, dto, req.ip ?? null);
  }

  @Get("developer/assessment-attempts")
  @ApiOperation({ summary: "Your attempt history (paginated)" })
  mine(@CurrentUser() user: RequestUser, @Query() query: PageQuery) {
    return this.assessments.listMine(user.id, query.page, query.pageSize);
  }

  @Get("developer/rank-assessments")
  @ApiOperation({ summary: "Rank technical assessments and which one is open for your next rank" })
  rank(@CurrentUser() user: RequestUser) {
    return this.assessments.rankAssessments(user.id);
  }
}
