import { Body, Controller, Get, HttpCode, Param, Post, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { PlanDto, PullRequestDto } from "./dto/work.dto.js";
import { WorkService } from "./work.service.js";

const LIMIT = rateLimit("WORK_RATE_LIMIT", 30);

/** Your own work. States, reviews and completions are decided by the server; nothing is sent to GitHub. */
@ApiTags("work")
@ApiCookieAuth("ca_session")
@Controller("work")
export class WorkController {
  constructor(private readonly work: WorkService) {}

  @Get()
  @ApiOperation({ summary: "The board of your job: the open sprint, the tickets of your position and the sprints before" })
  board(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale) {
    return this.work.board(user.id, locale);
  }

  @Post("sprints")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Plan the next sprint. Whatever a ticket waits for has to be done or planned with it" })
  plan(@CurrentUser() user: RequestUser, @Body() dto: PlanDto, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.work.plan(user.id, dto.tickets, req.ip ?? null, locale);
  }

  @Post("sprints/close")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Close the open sprint early. Unfinished tickets go back to the pool with your code" })
  close(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.work.close(user.id, req.ip ?? null, locale);
  }

  @Get("tickets/:code")
  @ApiOperation({ summary: "A ticket with its criteria, your pull requests and their reviews. The files come once it is started" })
  ticket(@CurrentUser() user: RequestUser, @Param("code") code: string, @RequestLocale() locale: Locale) {
    return this.work.ticket(user.id, code, locale);
  }

  @Post("tickets/:code/start")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Begin a ticket of the open sprint, once what it waits for is completed" })
  start(@CurrentUser() user: RequestUser, @Param("code") code: string, @RequestLocale() locale: Locale) {
    return this.work.start(user.id, code, locale);
  }

  @Post("tickets/:code/hint")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Ask the mentor for the next hint. It is recorded and costs nothing" })
  hint(@CurrentUser() user: RequestUser, @Param("code") code: string, @RequestLocale() locale: Locale) {
    return this.work.hint(user.id, code, locale);
  }

  @Post("tickets/:code/pull-requests")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Hand in a simulated pull request. The checks run in the sandbox, then the reviewer and QA answer" })
  submit(@CurrentUser() user: RequestUser, @Param("code") code: string, @Body() dto: PullRequestDto, @RequestLocale() locale: Locale) {
    return this.work.submit(user.id, code, dto, locale);
  }

  @Post("tickets/:code/merge")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Merge the approved pull request: the ticket is completed, once" })
  merge(@CurrentUser() user: RequestUser, @Param("code") code: string, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.work.merge(user.id, code, req.ip ?? null, locale);
  }
}
