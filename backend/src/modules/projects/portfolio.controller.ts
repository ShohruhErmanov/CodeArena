import { Controller, Get, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Public } from "../../common/auth/decorators.js";
import { rateLimit } from "../../common/http/rate-limit.js";
import { PortfolioQuery } from "./dto/projects.dto.js";
import { PortfolioService } from "./portfolio.service.js";

const READ_LIMIT = rateLimit("PORTFOLIO_RATE_LIMIT", 60);

/** Public portfolios: only PUBLIC, PUBLISHED projects. `name` is the developer's display name. */
@ApiTags("portfolio")
@Public()
@Controller("portfolio")
export class PortfolioController {
  constructor(private readonly portfolio: PortfolioService) {}

  @Get(":name")
  @Throttle(READ_LIMIT)
  @ApiOperation({ summary: "A developer's public profile header (404 unless they have a public project)" })
  profile(@Param("name") name: string) {
    return this.portfolio.profile(name);
  }

  @Get(":name/projects")
  @Throttle(READ_LIMIT)
  @ApiOperation({ summary: "A developer's public, published projects" })
  projects(@Param("name") name: string, @Query() query: PortfolioQuery) {
    return this.portfolio.projects(name, query.page, query.pageSize);
  }

  @Get(":name/projects/:projectId")
  @Throttle(READ_LIMIT)
  @ApiOperation({ summary: "One public, published project" })
  project(@Param("name") name: string, @Param("projectId", new ParseUUIDPipe()) projectId: string) {
    return this.portfolio.project(name, projectId);
  }
}
