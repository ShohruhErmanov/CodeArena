import { Module } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../../config/env.js";
import { CodeRunner, DisabledCodeRunner, DockerCodeRunner } from "./code-runner.js";
import { LambdaCodeRunner } from "./lambda-runner.js";

function createRunner(config: AppConfig): CodeRunner {
  if (config.codeRunner === "docker") return new DockerCodeRunner(config);
  if (config.judgeFunction) return new LambdaCodeRunner(config.judgeFunction);
  return new DisabledCodeRunner();
}

/** The one sandbox runner of this process, so assessments and practice share its concurrency limits. */
@Module({
  providers: [
    {
      provide: CodeRunner,
      inject: [APP_CONFIG],
      useFactory: createRunner,
    },
  ],
  exports: [CodeRunner],
})
export class RunnerModule {}
