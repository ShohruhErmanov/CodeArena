import { canonical } from "../../assessments/runner/harness.js";
import type { ProgramJob, ProgramOutcome } from "../../assessments/runner/code-runner.js";
import { effectiveChecks, JS_RUNS_CHECK_ID, type Check, type RunCase } from "../domain/checks.js";
import { codeOnly } from "../domain/js-source.js";
import type { CheckOutcome } from "../domain/validator.js";
import { JS_HARNESS_SOURCE } from "./js-harness.js";
import { jsdomMounts, SANDBOX_LIBRARIES } from "./sandbox-libraries.js";

/** Limit for one synchronous run of the learner's code or of one check. */
const SYNC_TIMEOUT_MS = 1_000;
/** A process that ran out of memory, or was killed at the time limit. */
const LIMIT_EXIT_CODES: ReadonlySet<number | null> = new Set([134, 137, 139]);

export interface JsSolution {
  code: string;
  /** The challenge's own page for DOM challenges; null runs the code without a page. */
  html: string | null;
}

interface RunFailure {
  kind: "syntax" | "runtime" | "timeout" | "pending" | "check";
  message: string;
  line?: number;
}
type CaseResult = { ok: true; actual: string; error?: RunFailure } | ({ ok: false } & RunFailure);
interface Report {
  load: { ok: true } | ({ ok: false } & RunFailure);
  cases: CaseResult[];
}

const casesOf = (checks: readonly Check[]): RunCase[] => checks.flatMap((check) => (check.type === "run" ? check.cases : []));

/** The sandbox job for a submission. Only the snippets go in: expected values stay here. */
export function jsProgram(checks: readonly Check[], solution: JsSolution, owner: string, libraries = SANDBOX_LIBRARIES): ProgramJob {
  const input = {
    code: solution.code,
    html: solution.html,
    cases: casesOf(checks).map(({ before, run }) => ({ ...(before === undefined ? {} : { before }), run })),
    timeoutMs: SYNC_TIMEOUT_MS,
    libraries,
  };
  // jsdom alone needs over 100 MB and noticeable CPU to load; everything else keeps the default limits.
  return { harness: JS_HARNESS_SOURCE, input, owner, ...(solution.html === null ? {} : { mounts: jsdomMounts(), limits: { memoryMb: 256, cpus: 1 } }) };
}

const NO_MESSAGE = "";
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const KINDS: ReadonlySet<unknown> = new Set(["syntax", "runtime", "timeout", "pending", "check"]);

function parseFailure(value: Record<string, unknown>): RunFailure {
  const kind = KINDS.has(value.kind) ? (value.kind as RunFailure["kind"]) : "runtime";
  const message = typeof value.message === "string" ? value.message.slice(0, 300) : NO_MESSAGE;
  return { kind, message, ...(Number.isInteger(value.line) ? { line: value.line as number } : {}) };
}

/** Reads the sandbox's last output line. The text is untrusted: anything unexpected gives null. */
function parseReport(stdout: string): Report | null {
  let raw: unknown;
  try {
    raw = JSON.parse(stdout.trim().split("\n").at(-1) ?? "");
  } catch {
    return null;
  }
  if (!isRecord(raw) || !isRecord(raw.load) || !Array.isArray(raw.cases)) return null;
  const cases = raw.cases.map((item: unknown): CaseResult => {
    if (!isRecord(item)) return { ok: false, kind: "runtime", message: NO_MESSAGE };
    if (item.ok !== true || typeof item.actual !== "string") return { ok: false, ...parseFailure(item) };
    return { ok: true, actual: item.actual, ...(isRecord(item.error) ? { error: parseFailure(item.error) } : {}) };
  });
  return { load: raw.load.ok === true ? { ok: true } : { ok: false, ...parseFailure(raw.load) }, cases };
}

const LIMIT_FAILURE: RunFailure = { kind: "timeout", message: NO_MESSAGE };

/**
 * What a finished sandbox run says, or null when the sandbox itself did not work (the
 * learner is not to blame, so nothing may be recorded). Busy runs are the caller's case.
 */
export function readReport(outcome: Exclude<ProgramOutcome, { kind: "busy" }>): Report | null {
  if (outcome.kind === "unavailable") return null;
  if (outcome.kind === "timeout" || outcome.kind === "output-limit" || LIMIT_EXIT_CODES.has(outcome.code)) return { load: { ok: false, ...LIMIT_FAILURE }, cases: [] };
  const report = parseReport(outcome.stdout);
  if (report) return report;
  return outcome.code === 0 ? { load: { ok: false, ...LIMIT_FAILURE }, cases: [] } : null;
}

const atLine = (failure: RunFailure) => (failure.line === undefined ? "" : ` (line ${failure.line})`);

const LIMIT_REACHED = "Your code did not finish within the time and memory limits. Look for a loop that never ends.";
const NEVER_SETTLED = "The code waits for a promise that never finishes. Check that it is resolved or rejected.";
const BLOCKED = "Not checked: first make the code run without errors.";

/** English explanation of a failure; practice-i18n.ts translates these sentences. */
function explain(failure: RunFailure): string {
  switch (failure.kind) {
    case "syntax":
      return `Your code has a syntax error${atLine(failure)}: ${failure.message}`;
    case "runtime":
      return `Your code stopped with an error${atLine(failure)}: ${failure.message}`;
    case "timeout":
      return LIMIT_REACHED;
    case "pending":
      return NEVER_SETTLED;
    case "check":
      return `The page has no element that matches ${failure.message}`;
  }
}

const shorten = (text: string) => (text.length > 160 ? `${text.slice(0, 157)}...` : text);

function judgeCases(check: Check & { type: "run" }, results: readonly CaseResult[]): string | null {
  for (const [index, test] of check.cases.entries()) {
    const result = results[index];
    // Missing results follow a case that never ended.
    if (!result) return explain(LIMIT_FAILURE);
    if (!result.ok) return explain(result);
    if (result.actual === canonical(test.expect)) continue;
    if (result.error) return explain(result.error);
    // An output line that was never printed: "gave null" would puzzle a beginner.
    if (test.show && /\bline \d+$/i.test(test.show) && ["null", "undefined"].includes(result.actual)) return `${test.show} is missing. It should be ${shorten(canonical(test.expect))}.`;
    return test.show ? `${test.show} should give ${shorten(canonical(test.expect))}, but your code gave ${shorten(result.actual)}.` : check.hint;
  }
  return null;
}

function judgeSource(check: Check & { type: "source" }, code: string): string | null {
  const found = (pattern: string) => new RegExp(pattern).test(code);
  return (check.uses ?? []).every(found) && !(check.avoids ?? []).some(found) ? null : check.hint;
}

/** Judges every requirement of a JavaScript challenge from the sandbox report and the source text. */
export function gradeJavaScript(ownChecks: readonly Check[], code: string, report: Report): CheckOutcome[] {
  const source = codeOnly(code);
  let offset = 0;
  return effectiveChecks(ownChecks).map((check) => {
    let message: string | null;
    if (check.type === "run") {
      const results = report.cases.slice(offset, (offset += check.cases.length));
      message = report.load.ok ? judgeCases(check, results) : BLOCKED;
    } else if (check.type === "source") {
      message = judgeSource(check, source);
    } else if (check.id === JS_RUNS_CHECK_ID) {
      message = report.load.ok ? null : explain(report.load);
    } else {
      message = check.hint;
    }
    return message === null ? { id: check.id, label: check.label, passed: true } : { id: check.id, label: check.label, passed: false, message };
  });
}
