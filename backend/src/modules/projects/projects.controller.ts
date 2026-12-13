import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { CurrentUser, Public } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { CreateProjectDto, PageQuery, ProjectListQuery, UpdateProjectDto } from "./dto/projects.dto.js";
import { ProjectsService } from "./projects.service.js";

const uuid = new ParseUUIDPipe();
const WRITE_LIMIT = rateLimit("PROJECT_RATE_LIMIT", 30);

/** Your own projects. The owner is always the session user; other developers' project ids answer 404. */
@ApiTags("projects")
@ApiCookieAuth("ca_session")
@Controller("projects")
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Public()
  @Get("technologies")
  @ApiOperation({ summary: "Technology catalogue to tag projects with (public)" })
  technologies() {
    return this.projects.technologies();
  }

  @Get("summary")
  @ApiOperation({ summary: "Dashboard counts and recent activity for your projects" })
  summary(@CurrentUser() user: RequestUser) {
    return this.projects.summary(user.id);
  }

  @Get()
  @ApiOperation({ summary: "Your projects, newest change first (search by title, filter by status)" })
  list(@CurrentUser() user: RequestUser, @Query() query: ProjectListQuery) {
    return this.projects.list(user.id, query);
  }

  @Post()
  @HttpCode(201)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Create a draft project" })
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateProjectDto, @Req() req: Request) {
    return this.projects.create(user.id, dto, req.ip ?? null);
  }

  @Get(":id")
  @ApiOperation({ summary: "One of your projects with its verification state" })
  get(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string) {
    return this.projects.get(user.id, id);
  }

  @Patch(":id")
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Edit content or visibility. Content edits are refused while a submission waits for review." })
  update(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Body() dto: UpdateProjectDto, @Req() req: Request) {
    return this.projects.update(user.id, id, dto, req.ip ?? null);
  }

  @Post(":id/publish")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "DRAFT → PUBLISHED" })
  publish(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Req() req: Request) {
    return this.projects.publish(user.id, id, req.ip ?? null);
  }

  @Post(":id/archive")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "DRAFT or PUBLISHED → ARCHIVED; a pending submission is withdrawn" })
  archive(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Req() req: Request) {
    return this.projects.archive(user.id, id, req.ip ?? null);
  }

  @Post(":id/restore")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "ARCHIVED → PUBLISHED (if it was published before) or DRAFT" })
  restore(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Req() req: Request) {
    return this.projects.restore(user.id, id, req.ip ?? null);
  }

  @Post(":id/submit")
  @HttpCode(201)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Send the published project, as it is now, for mentor verification" })
  submit(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Req() req: Request) {
    return this.projects.submit(user.id, id, req.ip ?? null);
  }

  @Post(":id/submissions/:submissionId/withdrawal")
  @HttpCode(200)
  @Throttle(WRITE_LIMIT)
  @ApiOperation({ summary: "Withdraw your pending submission" })
  withdraw(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Param("submissionId", uuid) submissionId: string, @Req() req: Request) {
    return this.projects.withdraw(user.id, id, submissionId, req.ip ?? null);
  }

  @Get(":id/submissions")
  @ApiOperation({ summary: "Your submissions of this project: snapshots, decisions and mentor feedback" })
  submissions(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string) {
    return this.projects.submissions(user.id, id);
  }

  @Get(":id/history")
  @ApiOperation({ summary: "Project history (append-only), newest first" })
  history(@CurrentUser() user: RequestUser, @Param("id", uuid) id: string, @Query() query: PageQuery) {
    return this.projects.history(user.id, id, query.page, query.pageSize);
  }
}
