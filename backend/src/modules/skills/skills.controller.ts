import { Body, Controller, Get, Param, ParseEnumPipe, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { SkillLevel } from "../../generated/prisma/enums.js";
import { CurrentUser, Public, Roles } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { Paginated } from "../../common/http/envelope.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { SessionService } from "../../common/auth/session.service.js";
import { progressNoteIn, skillIn } from "../assessments/assessment-i18n.js";
import { SkillsService } from "./skills.service.js";
import { CreateCategoryDto, CreateSkillDto, PageQuery, UpdateCategoryDto, UpdateLevelRequirementDto, UpdateSkillDto } from "./dto/skills.dto.js";

@ApiTags("skills")
@Controller()
export class SkillsController {
  constructor(
    private readonly skills: SkillsService,
    private readonly sessions: SessionService,
  ) {}

  @Public()
  @Get("skills/categories")
  @ApiOperation({ summary: "Active skill categories" })
  categories() {
    return this.skills.categories();
  }

  @Public()
  @Get("skills/tree")
  @ApiOperation({ summary: "Categories → skills → levels; includes your levels and eligibility when signed in" })
  async tree(@Req() req: Request, @RequestLocale() locale: Locale) {
    const user = await this.sessions.resolve(req);
    return (await this.skills.tree(user?.id ?? null)).map((c) => ({ ...c, skills: c.skills.map((s) => skillIn(locale, s)) }));
  }

  @Public()
  @Get("skills/:code")
  @ApiOperation({ summary: "One skill with objectives, prerequisites and levels" })
  async skill(@Param("code") code: string, @Req() req: Request, @RequestLocale() locale: Locale) {
    const user = await this.sessions.resolve(req);
    return skillIn(locale, await this.skills.skill(code, user?.id ?? null));
  }

  @Get("developer/skills")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Your verified skills and verification requests" })
  mine(@CurrentUser() user: RequestUser) {
    return this.skills.mySkills(user.id);
  }

  @Get("developer/skills/history")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Your skill progression history (paginated)" })
  async history(@CurrentUser() user: RequestUser, @Query() query: PageQuery, @RequestLocale() locale: Locale) {
    const { items, meta } = await this.skills.history(user.id, query.page, query.pageSize);
    return new Paginated(items.map((event) => progressNoteIn(locale, event)), meta);
  }

  // ── Administration ──

  @Post("admin/skills/categories")
  @Roles("ADMIN")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Create a skill category (ADMIN; audited)" })
  createCategory(@CurrentUser() user: RequestUser, @Body() dto: CreateCategoryDto, @Req() req: Request) {
    return this.skills.createCategory(user.id, dto, req.ip ?? null);
  }

  @Patch("admin/skills/categories/:code")
  @Roles("ADMIN")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Update or deactivate a skill category (ADMIN; audited)" })
  updateCategory(@CurrentUser() user: RequestUser, @Param("code") code: string, @Body() dto: UpdateCategoryDto, @Req() req: Request) {
    return this.skills.updateCategory(user.id, code, dto, req.ip ?? null);
  }

  @Post("admin/skills")
  @Roles("ADMIN")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Create a skill with its four levels (ADMIN; audited)" })
  createSkill(@CurrentUser() user: RequestUser, @Body() dto: CreateSkillDto, @Req() req: Request) {
    return this.skills.createSkill(user.id, dto, req.ip ?? null);
  }

  @Patch("admin/skills/:code")
  @Roles("ADMIN")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Update or deactivate a skill (ADMIN; audited)" })
  updateSkill(@CurrentUser() user: RequestUser, @Param("code") code: string, @Body() dto: UpdateSkillDto, @Req() req: Request) {
    return this.skills.updateSkill(user.id, code, dto, req.ip ?? null);
  }

  @Patch("admin/skills/:code/levels/:level")
  @Roles("ADMIN")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Change what verifying a level requires (ADMIN; audited)" })
  updateLevel(
    @CurrentUser() user: RequestUser,
    @Param("code") code: string,
    @Param("level", new ParseEnumPipe(SkillLevel)) level: SkillLevel,
    @Body() dto: UpdateLevelRequirementDto,
    @Req() req: Request,
  ) {
    return this.skills.updateLevelRequirement(user.id, code, level, dto, req.ip ?? null);
  }
}
