import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser, Roles } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { ProjectReviewDto, SubmissionQueueQuery } from "./dto/projects.dto.js";
import { ProjectReviewsService } from "./project-reviews.service.js";

const uuid = new ParseUUIDPipe();

/** Mentor verification of projects (MENTOR, ADMIN, SUPER_ADMIN). Your own submissions never appear here. */
@ApiTags("project reviews")
@ApiCookieAuth("ca_session")
@Roles("MENTOR", "ADMIN")
@Controller("mentor/project-submissions")
export class ProjectReviewsController {
  constructor(private readonly reviews: ProjectReviewsService) {}

  @Get()
  @ApiOperation({ summary: "Submission queue, oldest first (default: waiting for review)" })
  queue(@CurrentUser() user: RequestUser, @Query() query: SubmissionQueueQuery) {
    return this.reviews.queue(user, query);
  }

  @Get(":id")
  @ApiOperation({ summary: "A submission's frozen snapshot, the review criteria and the project's earlier decisions" })
  detail(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string) {
    return this.reviews.detail(user, id);
  }

  @Post(":id/review")
  @HttpCode(200)
  @Throttle(rateLimit("PROJECT_REVIEW_RATE_LIMIT", 30))
  @ApiOperation({ summary: "Approve, request changes or reject, with criteria and feedback. Recorded once; grants nothing." })
  review(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: ProjectReviewDto, @Req() req: Request) {
    return this.reviews.decide(user, id, dto, req.ip ?? null);
  }
}
