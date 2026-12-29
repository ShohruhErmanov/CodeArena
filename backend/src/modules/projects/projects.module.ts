import { Module } from "@nestjs/common";
import { PortfolioController } from "./portfolio.controller.js";
import { PortfolioService } from "./portfolio.service.js";
import { ProjectReviewsController } from "./project-reviews.controller.js";
import { ProjectReviewsService } from "./project-reviews.service.js";
import { ProjectsController } from "./projects.controller.js";
import { ProjectsService } from "./projects.service.js";
import { XpModule } from "../xp/xp.module.js";

/**
 * Projects, mentor project verification and public portfolios (Phase 3, Slice 3.1).
 * An approval brings REP (modules/xp) and counts for the rank (career/career-metrics.service.ts); nothing here changes
 * skill levels, XP or ranks.
 */
@Module({
  imports: [XpModule],
  controllers: [ProjectsController, ProjectReviewsController, PortfolioController],
  providers: [ProjectsService, ProjectReviewsService, PortfolioService],
})
export class ProjectsModule {}
