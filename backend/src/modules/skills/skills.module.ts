import { AuthoringController } from "../assessments/authoring.controller.js";
import { AuthoringService } from "../assessments/authoring.service.js";
import { Module } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config/env.js";
import { AssessmentsController } from "../assessments/assessments.controller.js";
import { AssessmentsService } from "../assessments/assessments.service.js";
import { CodeRunner, DisabledCodeRunner, DockerCodeRunner } from "../assessments/runner/code-runner.js";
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
  controllers: [AuthoringController, SkillsController, AssessmentsController, VerificationController],
  providers: [
    AuthoringService,
    SkillsService,
    SkillProgressService,
    AssessmentsService,
    VerificationService,
    {
      provide: CodeRunner,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => (config.codeRunner === "docker" ? new DockerCodeRunner(config) : new DisabledCodeRunner()),
    },
  ],
  exports: [SkillsService],
})
export class SkillsModule {}
