import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { AnswerTaskDto, ReachStopDto, StartShiftDto } from "./dto/jobs.dto.js";
import { JobsService } from "./jobs.service.js";

const uuid = new ParseUUIDPipe();
const LIMIT = rateLimit("JOB_RATE_LIMIT", 40);

@ApiTags("jobs")
@ApiCookieAuth("ca_session")
@Controller("jobs")
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Get()
  @ApiOperation({ summary: "Jobs of the city with their pay, what is left of them today, and your current shift" })
  overview(@CurrentUser() user: RequestUser) {
    return this.jobs.overview(user.id);
  }

  @Post("shifts")
  @HttpCode(201)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Start a shift. One at a time; plan and pay are fixed by the server" })
  start(@CurrentUser() user: RequestUser, @Body() dto: StartShiftDto) {
    return this.jobs.start(user.id, dto.jobCode);
  }

  @Post("shifts/:id/stops")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Reached the next stop of a delivery or a ride. The last one completes the shift and pays once" })
  reachStop(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: ReachStopDto, @Req() req: Request) {
    return this.jobs.reachStop(user.id, id, dto, req.ip ?? null);
  }

  @Post("shifts/:id/answers")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Answer the present task of a desk job. The last one completes the shift and pays once" })
  answer(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: AnswerTaskDto, @Req() req: Request) {
    return this.jobs.answer(user.id, id, dto, req.ip ?? null);
  }

  @Post("shifts/:id/quit")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Leave a shift without pay" })
  quit(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string) {
    return this.jobs.quit(user.id, id);
  }
}
