import { spawn } from "node:child_process";
import type { ProgramJob } from "../../src/modules/assessments/runner/code-runner.js";
import type { Check } from "../../src/modules/practice/domain/checks.js";
import type { CheckOutcome } from "../../src/modules/practice/domain/validator.js";
import { gradeJavaScript, readReport } from "../../src/modules/practice/javascript/js-grader.js";
import { nodeProgram } from "../../src/modules/practice/node/node-grader.js";

/**
 * Runs the real Node.js practice harness in a child Node process WITHOUT the container,
 * and grades the result. Only for code written in this repository: the sandbox is the container.
 */
export const gradeNodeLocally = (checks: readonly Check[], code: string): Promise<CheckOutcome[]> => gradeProgramLocally(nodeProgram(checks, code, "test"), checks, code);

export async function gradeProgramLocally(program: ProgramJob, checks: readonly Check[], code: string): Promise<CheckOutcome[]> {
  const child = spawn(process.execPath, ["--input-type=module", "-e", program.harness], { stdio: ["pipe", "pipe", "inherit"], timeout: 15_000, killSignal: "SIGKILL" });
  let stdout = "";
  child.stdout.on("data", (chunk: Buffer) => (stdout += chunk.toString("utf8")));
  child.stdin.end(JSON.stringify(program.input));
  const { code: exitCode, signal } = await new Promise<{ code: number | null; signal: string | null }>((resolve) => child.on("close", (c, s) => resolve({ code: c, signal: s })));
  const report = readReport(signal ? { kind: "timeout" } : { kind: "exited", code: exitCode, stdout });
  if (!report) throw new Error(`The harness failed: exit ${exitCode}, ${stdout.slice(0, 200)}`);
  return gradeJavaScript(checks, code, report);
}
