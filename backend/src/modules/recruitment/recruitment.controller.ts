import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { certificatesIn } from "../assessments/assessment-i18n.js";
import { ApplicationsService } from "./applications.service.js";
import { AnswersDto, LetterDto, NewApplicationDto, ResumeDto, SubmissionDto, TaskPartDto } from "./dto/recruitment.dto.js";
import { ResumeService } from "./resume.service.js";

const uuid = new ParseUUIDPipe();
const LIMIT = rateLimit("RECRUITMENT_RATE_LIMIT", 30);

/** Your CV and your job applications. The owner is always the session user; scores and decisions are made here, never sent in. */
@ApiTags("recruitment")
@ApiCookieAuth("ca_session")
@Controller()
export class RecruitmentController {
  constructor(
    private readonly resumes: ResumeService,
    private readonly applications: ApplicationsService,
  ) {}

  @Get("resume")
  @ApiOperation({ summary: "Your CV: what you wrote, and what your records show" })
  async resume(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale) {
    const resume = await this.resumes.view(user.id);
    return { ...resume, facts: certificatesIn(locale, resume.facts) };
  }

  @Put("resume")
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Save what you write in your CV. Verified skills, certificates and projects cannot be sent" })
  async saveResume(@CurrentUser() user: RequestUser, @Body() dto: ResumeDto, @RequestLocale() locale: Locale) {
    const resume = await this.resumes.save(user.id, dto);
    return { ...resume, facts: certificatesIn(locale, resume.facts) };
  }

  @Get("applications")
  @ApiOperation({ summary: "Your applications, newest first" })
  list(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale) {
    return this.applications.list(user.id, locale);
  }

  @Get("applications/standing/:vacancyCode")
  @ApiOperation({ summary: "Whether you can apply for a vacancy, and what is missing" })
  standing(@CurrentUser() user: RequestUser, @Param("vacancyCode") code: string) {
    return this.applications.standing(user.id, code);
  }

  @Post("applications")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Open a draft for a vacancy, or get the application that is open already" })
  create(@CurrentUser() user: RequestUser, @Body() dto: NewApplicationDto, @RequestLocale() locale: Locale) {
    return this.applications.create(user.id, dto.vacancyCode, locale);
  }

  @Get("applications/:id")
  @ApiOperation({ summary: "One of your applications with its steps and the present task, without any key" })
  one(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @RequestLocale() locale: Locale) {
    return this.applications.one(user.id, id, locale);
  }

  @Put("applications/:id/letter")
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Your letter, while the application is a draft. It is stored, not scored" })
  letter(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: LetterDto, @RequestLocale() locale: Locale) {
    return this.applications.saveLetter(user.id, id, dto.letter, locale);
  }

  @Post("applications/:id/submit")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Send the application with your CV as it is now" })
  submit(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.applications.submit(user.id, id, req.ip ?? null, locale);
  }

  @Post("applications/:id/withdraw")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Withdraw an application that has not ended" })
  withdraw(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.applications.withdraw(user.id, id, req.ip ?? null, locale);
  }

  @Post("applications/:id/stage/start")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Begin the next step of the selection" })
  start(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @RequestLocale() locale: Locale) {
    return this.applications.start(user.id, id, locale);
  }

  @Post("applications/:id/stage/answers")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Answer all questions of the present talk, once" })
  answers(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: AnswersDto, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.applications.answer(user.id, id, dto, req.ip ?? null, locale);
  }

  @Post("applications/:id/stage/submissions")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Hand in code for the present part. The best attempt counts; 503 when the sandbox did not run it" })
  hand(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: SubmissionDto, @RequestLocale() locale: Locale) {
    return this.applications.hand(user.id, id, dto, locale);
  }

  @Post("applications/:id/stage/hint")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Ask the colleague for the hint of the present part (pairing session only)" })
  hint(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: TaskPartDto, @RequestLocale() locale: Locale) {
    return this.applications.hint(user.id, id, dto.part, locale);
  }

  @Post("applications/:id/stage/next")
  @HttpCode(200)
  @Throttle(LIMIT)
  @ApiOperation({ summary: "Finish the present part with your best attempt" })
  next(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: TaskPartDto, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.applications.next(user.id, id, dto.part, req.ip ?? null, locale);
  }
}
