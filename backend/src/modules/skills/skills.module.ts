import { AuthoringController } from "../assessments/authoring.controller.js";
import { AuthoringService } from "../assessments/authoring.service.js";
import { Module } from "@nestjs/common";
import { AssessmentsController } from "../assessments/assessments.controller.js";
import { AssessmentsService } from "../assessments/assessments.service.js";
import { RunnerModule } from "../assessments/runner/runner.module.js";
import { EconomyModule } from "../economy/economy.module.js";
import { VerificationController } from "../verification/verification.controller.js";
import { VerificationService } from "../verification/verification.service.js";
import { SkillProgressService } from "./skill-progress.service.js";
import { SkillsController } from "./skills.controller.js";
import { SkillsService } from "./skills.service.js";

/**
 * Skills, assessments and verification share one module: they form a single
 * consistency boundary (an assessment result can grant a level; a review grants
 * a level) around SkillProgressService.
 */
@Module({
  imports: [RunnerModule, EconomyModule],
  controllers: [AuthoringController, SkillsController, AssessmentsController, VerificationController],
  providers: [
    AuthoringService,
    SkillsService,
    SkillProgressService,
    AssessmentsService,
    VerificationService,
  ],
  exports: [SkillsService],
})
export class SkillsModule {}
