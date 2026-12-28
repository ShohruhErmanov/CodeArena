import { HttpStatus, Injectable } from "@nestjs/common";
import type { PracticeTrack } from "../../../generated/prisma/client.js";
import { ApiError } from "../../../common/http/api-error.js";
import { CodeRunner } from "../../assessments/runner/code-runner.js";
import { isJavaScript, type Check } from "../domain/checks.js";
import { evaluateSolution, type CheckOutcome } from "../domain/validator.js";
import { expressProgram } from "../express/express-grader.js";
import { gradeJavaScript, jsProgram, readReport } from "../javascript/js-grader.js";
import { nodeProgram } from "../node/node-grader.js";
import { gradeReact, reactProgram } from "../react/react-grader.js";

export interface GradedTask {
  checks: Check[];
  /** The page JavaScript works on; empty: only a console. */
  starterHtml: string;
  /** Decides the harness. */
  track: PracticeTrack | null;
}
export interface CodeSolution { html: string; css: string; js: string }

/** Grades code against hidden checks, for practice and for the tasks of a job application. It stores nothing. */
@Injectable()
export class CodeGrader {
  constructor(private readonly runner: CodeRunner) {}

  /**
   * HTML and CSS are judged by reading them; scripts run in the sandbox. Throws, and so nothing should be recorded, when the
   * sandbox did not run the code: that is not a failed attempt.
   */
  async grade(userId: string, { checks, starterHtml, track }: GradedTask, { html, css, js: code }: CodeSolution): Promise<CheckOutcome[]> {
    if (!isJavaScript(checks)) return evaluateSolution(checks, { html, css });
    const unavailable = () => new ApiError(HttpStatus.SERVICE_UNAVAILABLE, "RUNNER_UNAVAILABLE", "The code runner is unavailable right now");
    if (!this.runner.available) throw unavailable();
    const react = track === "REACT";
    const program = react
      ? reactProgram(checks, { code, html: starterHtml }, userId)
      : track === "BACKEND"
        ? nodeProgram(checks, code, userId)
        : track === "EXPRESS"
          ? expressProgram(checks, code, userId)
          : jsProgram(checks, { code, html: starterHtml === "" ? null : starterHtml }, userId);
    const outcome = await this.runner.runProgram(program);
    if (outcome.kind === "busy") {
      throw new ApiError(
        HttpStatus.SERVICE_UNAVAILABLE,
        "RUNNER_BUSY",
        outcome.reason === "owner-busy" ? "Your previous code submission is still running. Wait for it to finish." : "The code runner is busy. Try again in a minute.",
        { reason: outcome.reason },
      );
    }
    const report = readReport(outcome);
    if (!report) throw unavailable();
    return react ? gradeReact(checks, code, report) : gradeJavaScript(checks, code, report);
  }
}
