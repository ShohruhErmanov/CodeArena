import { Module } from "@nestjs/common";
import { RunnerModule } from "../../assessments/runner/runner.module.js";
import { CodeGrader } from "./code-grader.js";

@Module({ imports: [RunnerModule], providers: [CodeGrader], exports: [CodeGrader] })
export class GradingModule {}
