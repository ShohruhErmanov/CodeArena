import { spawn } from "node:child_process";
import { harnessArgs } from "../../src/modules/assessments/runner/code-runner.js";
import { gradeJavaScript, jsProgram, readReport, type JsSolution } from "../../src/modules/practice/javascript/js-grader.js";
import type { Check } from "../../src/modules/practice/domain/checks.js";
import type { CheckOutcome } from "../../src/modules/practice/domain/validator.js";
import { librariesRoot } from "../../src/modules/practice/javascript/sandbox-libraries.js";

/**
 * Runs the real harness in a child Node process WITHOUT the container, and grades the
 * result. Only for code written in this repository: the sandbox is the container.
 */
export async function gradeLocally(checks: readonly Check[], solution: JsSolution): Promise<CheckOutcome[]> {
  const program = jsProgram(checks, solution, "test", librariesRoot());
  const child = spawn(process.execPath, harnessArgs(program.harness), { stdio: ["pipe", "pipe", "inherit"], timeout: 15_000, killSignal: "SIGKILL" });
  let stdout = "";
  child.stdout.on("data", (chunk: Buffer) => (stdout += chunk.toString("utf8")));
  child.stdin.end(JSON.stringify(program.input));
  const { code, signal } = await new Promise<{ code: number | null; signal: string | null }>((resolve) => child.on("close", (exitCode, exitSignal) => resolve({ code: exitCode, signal: exitSignal })));
  const report = readReport(signal ? { kind: "timeout" } : { kind: "exited", code, stdout });
  if (!report) throw new Error(`The harness failed: exit ${code}, ${stdout.slice(0, 200)}`);
  return gradeJavaScript(checks, solution.code, report);
}
