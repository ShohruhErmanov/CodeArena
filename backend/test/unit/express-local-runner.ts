import type { Check } from "../../src/modules/practice/domain/checks.js";
import type { CheckOutcome } from "../../src/modules/practice/domain/validator.js";
import { expressProgram } from "../../src/modules/practice/express/express-grader.js";
import { packageMounts } from "../../src/modules/practice/javascript/sandbox-libraries.js";
import { gradeProgramLocally } from "./node-local-runner.js";

const expressDir = packageMounts("express").find(({ target }) => target.endsWith("/node_modules/express"))!.source;

/** Like gradeNodeLocally, for the Express harness: this repository's own code only, without the container. */
export const gradeExpressLocally = (checks: readonly Check[], code: string): Promise<CheckOutcome[]> =>
  gradeProgramLocally(expressProgram(checks, code, "test", expressDir), checks, code);
