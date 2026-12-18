import { Module } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../../config/env.js";
import { CodeRunner, DisabledCodeRunner, DockerCodeRunner } from "./code-runner.js";

/** The one sandbox runner of this process, so assessments and practice share its concurrency limits. */
@Module({
  providers: [
    {
      provide: CodeRunner,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => (config.codeRunner === "docker" ? new DockerCodeRunner(config) : new DisabledCodeRunner()),
    },
  ],
  exports: [CodeRunner],
})
export class RunnerModule {}
