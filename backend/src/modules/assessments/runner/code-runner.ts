import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../../config/env.js";
import { HARNESS_SOURCE } from "./harness.js";
import { RunSlots, type SlotDenial } from "./run-slots.js";

export interface RunJob {
  code: string;
  functionName: string;
  /** Argument arrays, one per test. Expected outputs are never passed to the runner. */
  inputs: unknown[][];
  /** Per-call CPU timeout inside the sandbox. */
  timeoutMs: number;
  /** Who the run is for (user id): one owner holds at most one place at a time. */
  owner: string;
}

export type RunOutcome =
  | { kind: "ok"; results: Array<{ ok: true; actual: string } | { ok: false; error: string }> }
  | { kind: "compile-error"; message: string }
  | { kind: "timeout" }
  | { kind: "runner-error"; message: string }
  /** Refused before running: the queue is full or this owner already has a run. Nothing executed. */
  | { kind: "busy"; reason: SlotDenial };

export abstract class CodeRunner {
  abstract readonly available: boolean;
  abstract run(job: RunJob): Promise<RunOutcome>;
}

const MAX_OUTPUT_BYTES = 64 * 1024;
const WALL_CLOCK_MS = 15_000;
const MAX_CONCURRENT = 2;
/** Runs allowed to wait for a slot. Beyond this, requests fail fast instead of piling up. */
const MAX_QUEUED = 8;
/** Runs one user may hold at once (running or queued). */
const MAX_PER_OWNER = 1;

/** Parses untrusted runner output into a well-formed outcome, or a runner error. */
export function parseRunnerOutput(stdout: string, expectedCount: number): RunOutcome {
  const line = stdout.trim().split("\n").at(-1) ?? "";
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    return { kind: "runner-error", message: "The runner produced no result" };
  }
  if (typeof parsed !== "object" || parsed === null) return { kind: "runner-error", message: "Malformed runner result" };
  const record = parsed as Record<string, unknown>;
  if (typeof record.compileError === "string") return { kind: "compile-error", message: record.compileError.slice(0, 500) };
  if (!Array.isArray(record.results) || record.results.length !== expectedCount) {
    return { kind: "runner-error", message: "Malformed runner result" };
  }
  const results = record.results.map((entry: unknown) => {
    const r = (entry ?? {}) as Record<string, unknown>;
    if (r.ok === true && typeof r.actual === "string") return { ok: true as const, actual: r.actual.slice(0, 10_000) };
    return { ok: false as const, error: typeof r.error === "string" ? r.error.slice(0, 300) : "Failed" };
  });
  return { kind: "ok", results };
}

/**
 * Runs submissions in a throwaway Docker container: no network, read-only root
 * filesystem, all capabilities dropped, no privilege escalation, non-root user,
 * 128 MB memory, half a CPU, 64 processes, 15 s wall clock. At most two
 * containers run at once, at most eight wait, and each user holds one place at
 * most; anything beyond that is refused as "busy" without running. The API
 * process never evaluates submitted code.
 */
@Injectable()
export class DockerCodeRunner extends CodeRunner {
  readonly available = true;
  private readonly logger = new Logger("DockerCodeRunner");
  private readonly slots = new RunSlots(MAX_CONCURRENT, MAX_QUEUED, MAX_PER_OWNER);

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    super();
  }

  async run(job: RunJob): Promise<RunOutcome> {
    const admission = this.slots.acquire(job.owner);
    if (typeof admission === "string") return { kind: "busy", reason: admission };
    const release = await admission;
    try {
      return await this.execute(job);
    } finally {
      release();
    }
  }

  private execute(job: RunJob): Promise<RunOutcome> {
    const name = `codearena-judge-${randomBytes(6).toString("hex")}`;
    const args = [
      "run", "--rm", "-i", "--pull", "never", "--name", name,
      "--network", "none",
      "--read-only",
      "--cap-drop", "ALL",
      "--security-opt", "no-new-privileges",
      "--pids-limit", "64",
      "--memory", "128m", "--memory-swap", "128m",
      "--cpus", "0.5",
      "--ulimit", "nofile=64:64",
      "--user", "node",
      this.config.codeRunnerImage,
      "node", "--input-type=module", "-e", HARNESS_SOURCE,
    ];
    return new Promise((resolve) => {
      const child = spawn("docker", args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
      let stdout = "";
      let settled = false;
      const finish = (outcome: RunOutcome) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(outcome);
      };
      const timer = setTimeout(() => {
        spawn("docker", ["kill", name], { stdio: "ignore", windowsHide: true });
        child.kill();
        finish({ kind: "timeout" });
      }, WALL_CLOCK_MS);

      child.stdout.on("data", (chunk: Buffer) => {
        stdout += chunk.toString("utf8");
        if (stdout.length > MAX_OUTPUT_BYTES) {
          spawn("docker", ["kill", name], { stdio: "ignore", windowsHide: true });
          finish({ kind: "runner-error", message: "Output limit exceeded" });
        }
      });
      child.stderr.on("data", () => {
        // Submission stderr is ignored (it may contain anything); the exit code and stdout decide.
      });
      child.on("error", (error) => {
        this.logger.error(`Could not start the sandbox: ${error.message}`);
        finish({ kind: "runner-error", message: "The code runner is unavailable" });
      });
      child.on("close", (code) => {
        if (code === 137) return finish({ kind: "runner-error", message: "Memory or process limit exceeded" });
        finish(parseRunnerOutput(stdout, job.inputs.length));
      });
      child.stdin.end(JSON.stringify(sandboxInput(job)));
    });
  }
}

/** Exactly what the harness needs. The owner and anything added to RunJob later stay outside the sandbox. */
export function sandboxInput(job: RunJob): Pick<RunJob, "code" | "functionName" | "inputs" | "timeoutMs"> {
  return { code: job.code, functionName: job.functionName, inputs: job.inputs, timeoutMs: job.timeoutMs };
}

/** Used when CODE_RUNNER=disabled: practical assessments report "unavailable" instead of pretending. */
@Injectable()
export class DisabledCodeRunner extends CodeRunner {
  readonly available = false;
  run(): Promise<RunOutcome> {
    return Promise.resolve({ kind: "runner-error", message: "The code runner is disabled on this server" });
  }
}
