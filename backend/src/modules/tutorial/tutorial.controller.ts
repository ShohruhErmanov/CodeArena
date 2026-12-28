import { Body, Controller, Get, HttpCode, Param, Post, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { CompleteStepDto } from "./dto/tutorial.dto.js";
import { TutorialService } from "./tutorial.service.js";

const LIMIT = rateLimit("TUTORIAL_RATE_LIMIT", 60);

@ApiTags("tutorial")
@ApiCookieAuth("ca_session")
@Controller("tutorial")
export class TutorialController {
  constructor(private readonly tutorial: TutorialService) {}

  @Get()
  @ApiOperation({ summary: "The missions, how far you are, and the questions of the career quiz without their answers" })
  overview(@CurrentUser() user: RequestUser) {
    return this.tutorial.overview(user.id);
  }

  @Post("skip")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Skip everything that is open now" })
  skipAll(@CurrentUser() user: RequestUser) {
    return this.tutorial.skipAll(user.id);
  }

  @Post("missions/:code/steps")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "The next step of a mission is done. The last one completes it and pays its reward once" })
  step(@CurrentUser() user: RequestUser, @Param("code") code: string, @Body() dto: CompleteStepDto, @Req() req: Request) {
    return this.tutorial.completeStep(user.id, code, dto, req.ip ?? null);
  }

  @Post("missions/:code/skip")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Skip one mission" })
  skip(@CurrentUser() user: RequestUser, @Param("code") code: string) {
    return this.tutorial.skip(user.id, code);
  }

  @Post("missions/:code/replay")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Play a finished mission again, without a second reward" })
  replay(@CurrentUser() user: RequestUser, @Param("code") code: string) {
    return this.tutorial.replay(user.id, code);
  }
}
