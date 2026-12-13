import { Module } from "@nestjs/common";
import { PortfolioController } from "./portfolio.controller.js";
import { PortfolioService } from "./portfolio.service.js";
import { ProjectReviewsController } from "./project-reviews.controller.js";
import { ProjectReviewsService } from "./project-reviews.service.js";
import { ProjectsController } from "./projects.controller.js";
import { ProjectsService } from "./projects.service.js";

/**
 * Projects, mentor project verification and public portfolios (Phase 3, Slice 3.1).
 * Independent of SkillProgressService and career promotion: nothing here changes
 * skill levels, XP, REP or ranks. Slice 3.2 reads approved submissions from here.
 */
@Module({
  controllers: [ProjectsController, ProjectReviewsController, PortfolioController],
  providers: [ProjectsService, ProjectReviewsService, PortfolioService],
})
export class ProjectsModule {}
