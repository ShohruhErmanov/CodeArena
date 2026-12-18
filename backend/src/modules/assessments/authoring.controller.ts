import { Body, Controller, Get, Header, Param, ParseIntPipe, Post, Put, Query, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { CurrentUser, Roles } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { AuthoringService } from "./authoring.service.js";
import { AuthoringQuery, DraftDto, RevisionDto, SaveDraftDto } from "./dto/authoring.dto.js";
import { localizeMessage } from "../../common/i18n/api-messages.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";

@ApiTags("assessment authoring")
@ApiCookieAuth("ca_session")
@Controller("admin/assessments")
@Roles("ADMIN")
export class AuthoringController {
  constructor(private readonly service: AuthoringService) {}

  @Get()
  list(@Query() query: AuthoringQuery) {
    return this.service.list(query);
  }

  @Post()
  @Header("Cache-Control", "private, no-store")
  create(@Body() dto: DraftDto, @CurrentUser() user: RequestUser, @Req() req: Request) {
    return this.service.create(dto, { id: user.id, ip: req.ip ?? null });
  }

  @Put(":id")
  @Header("Cache-Control", "private, no-store")
  save(@Param("id", ParseIntPipe) id: number, @Body() dto: SaveDraftDto, @CurrentUser() user: RequestUser, @Req() req: Request) {
    return this.service.save(id, dto, { id: user.id, ip: req.ip ?? null });
  }

  @Get(":id")
  @Header("Cache-Control", "private, no-store")
  detail(@Param("id", ParseIntPipe) id: number) {
    return this.service.detail(id);
  }

  @Get(":id/preview")
  @Header("Cache-Control", "private, no-store")
  preview(@Param("id", ParseIntPipe) id: number) {
    return this.service.preview(id);
  }

  @Get(":id/validate")
  @Header("Cache-Control", "private, no-store")
  async validate(@Param("id", ParseIntPipe) id: number, @RequestLocale() locale: Locale) {
    const result = await this.service.validate(id);
    return { ...result, errors: result.errors.map((error) => localizeMessage(locale, error)) };
  }

  @Get(":id/history")
  @Header("Cache-Control", "private, no-store")
  history(@Param("id", ParseIntPipe) id: number) {
    return this.service.history(id);
  }

  @Post(":id/revise")
  @Header("Cache-Control", "private, no-store")
  revise(@Param("id", ParseIntPipe) id: number, @Body() dto: RevisionDto, @CurrentUser() user: RequestUser, @Req() req: Request) {
    return this.service.revise(id, dto.revision, { id: user.id, ip: req.ip ?? null });
  }

  @Post(":id/publish")
  @Header("Cache-Control", "private, no-store")
  publish(@Param("id", ParseIntPipe) id: number, @Body() dto: RevisionDto, @CurrentUser() user: RequestUser, @Req() req: Request) {
    return this.service.transition(id, dto.revision, "publish", { id: user.id, ip: req.ip ?? null });
  }

  @Post(":id/archive")
  @Header("Cache-Control", "private, no-store")
  archive(@Param("id", ParseIntPipe) id: number, @Body() dto: RevisionDto, @CurrentUser() user: RequestUser, @Req() req: Request) {
    return this.service.transition(id, dto.revision, "archive", { id: user.id, ip: req.ip ?? null });
  }
}
