import type { ProgramJob } from "../../assessments/runner/code-runner.js";
import type { Check } from "../domain/checks.js";
import { NODE_HARNESS_SOURCE } from "./node-harness.js";

/** Limit for one synchronous run of the learner's code or of one check. */
const SYNC_TIMEOUT_MS = 1_000;

/**
 * The sandbox job of a Node.js (backend) submission. Only the learner's index.js and the
 * cases' snippets go in: expected values stay in the API. The report has the JavaScript
 * harness's shape, so readReport and gradeJavaScript (javascript/js-grader.ts) judge it.
 * No mounts: the harness needs nothing beyond Node itself.
 */
export function nodeProgram(checks: readonly Check[], code: string, owner: string): ProgramJob {
  const cases = checks.flatMap((check) => (check.type === "run" ? check.cases : [])).map(({ before, run }) => ({ ...(before === undefined ? {} : { before }), run }));
  return { harness: NODE_HARNESS_SOURCE, input: { code, cases, timeoutMs: SYNC_TIMEOUT_MS }, owner };
}
