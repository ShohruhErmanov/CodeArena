import type { ProgramJob } from "../../assessments/runner/code-runner.js";
import type { Check } from "../domain/checks.js";
import type { CheckOutcome } from "../domain/validator.js";
import { gradeJavaScript, type readReport } from "../javascript/js-grader.js";
import { jsdomMounts, SANDBOX_LIBRARIES } from "../javascript/sandbox-libraries.js";
import { REACT_HARNESS_SOURCE } from "./react-harness.js";
import { reactMounts, SANDBOX_REACT_LIBRARIES, type ReactLibraries } from "./react-libraries.js";
import { scannableJsx } from "./react-source.js";

/** Limit for one uninterrupted piece of the learner's code: a render, an event handler, a timer. */
const SYNC_TIMEOUT_MS = 2_000;

export interface ReactSolution {
  /** App.jsx */
  code: string;
  /** The challenge's own index.html, with the data its API answers. */
  html: string;
}

export interface LibraryPaths {
  jsdom: string;
  react: ReactLibraries;
}

const IN_SANDBOX: LibraryPaths = { jsdom: SANDBOX_LIBRARIES, react: SANDBOX_REACT_LIBRARIES };

/**
 * The sandbox job for a React submission. The code is compiled and run inside the container
 * only. Like the JavaScript job, it carries the test steps but never the expected values.
 */
export function reactProgram(checks: readonly Check[], solution: ReactSolution, owner: string, libraries = IN_SANDBOX): ProgramJob {
  const cases = checks.flatMap((check) => (check.type === "run" ? check.cases : []));
  const input = {
    code: solution.code,
    html: solution.html,
    cases: cases.map(({ before, run }) => ({ ...(before === undefined ? {} : { before }), run })),
    timeoutMs: SYNC_TIMEOUT_MS,
    libraries,
  };
  // The compiler, jsdom and React's development build need more memory than a plain script.
  return { harness: REACT_HARNESS_SOURCE, input, owner, mounts: [...jsdomMounts(), ...reactMounts()], limits: { memoryMb: 384, cpus: 1 } };
}

/** The report has the same shape as a JavaScript one, so it is judged by the same rules. */
export function gradeReact(checks: readonly Check[], code: string, report: NonNullable<ReturnType<typeof readReport>>): CheckOutcome[] {
  return gradeJavaScript(checks, scannableJsx(code), report);
}
