import path from "node:path";
import type { ProgramJob } from "../../assessments/runner/code-runner.js";
import type { Check } from "../domain/checks.js";
import { packageMounts, SANDBOX_LIBRARIES } from "../javascript/sandbox-libraries.js";
import { nodeProgram } from "../node/node-grader.js";
import { EXPRESS_HARNESS_SOURCE } from "./express-harness.js";
import { PROJECT_FILES } from "./project-files.js";

const IN_SANDBOX = path.posix.join(SANDBOX_LIBRARIES, "node_modules", "express");

/**
 * The sandbox job of an Express submission: the Node.js job (code and test snippets, never
 * the expected values) plus the express package this server already has installed, mounted
 * read-only. The report is graded exactly like a Node.js one.
 */
export function expressProgram(checks: readonly Check[], code: string, owner: string, expressDir = IN_SANDBOX): ProgramJob {
  const job = nodeProgram(checks, code, owner);
  return {
    ...job,
    harness: EXPRESS_HARNESS_SOURCE,
    input: { ...(job.input as object), express: expressDir, files: PROJECT_FILES },
    mounts: packageMounts("express"),
    // Loading express from the mount for every case needs more than a plain script does.
    limits: { memoryMb: 256, cpus: 1 },
  };
}
