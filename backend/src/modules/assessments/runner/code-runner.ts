import { execFile, spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
import { Inject, Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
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

/** A harness to run in the sandbox instead of the assessment one (e.g. JavaScript practice). */
export interface ProgramJob {
  /** ES module source executed by `node -e` inside the container; reads `input` from stdin as JSON. */
  harness: string;
  input: unknown;
  /** Read-only directories the harness needs (libraries), as host path → container path. */
  mounts?: ReadonlyArray<{ source: string; target: string }>;
  limits?: SandboxLimits;
  owner: string;
}

/** What the sandbox process did. Its stdout is untrusted: the caller parses and validates it. */
export type ProgramOutcome =
  | { kind: "exited"; code: number | null; stdout: string }
  | { kind: "timeout" }
  | { kind: "output-limit" }
  | { kind: "unavailable" }
  | { kind: "busy"; reason: SlotDenial };

export interface SandboxLimits {
  memoryMb: number;
  cpus: number;
}

export abstract class CodeRunner {
  abstract readonly available: boolean;
  abstract run(job: RunJob): Promise<RunOutcome>;
  abstract runProgram(job: ProgramJob): Promise<ProgramOutcome>;
}

/** Exit code of a container killed by SIGKILL: out of memory, or the time limit. */
export const KILLED_EXIT_CODE = 137;
export const MAX_OUTPUT_BYTES = 64 * 1024;
export const WALL_CLOCK_MS = 15_000;
/** Hard limit inside the container, a little above the API's wall clock: it fires only if the API never kills the run. */
export const CONTAINER_LIMIT_SECONDS = WALL_CLOCK_MS / 1000 + 5;
/** After `docker kill`, how long a slot waits for the container to exit before it is freed anyway. */
export const EXIT_GRACE_MS = 10_000;
/** Judge containers older than this can only be leftovers of a crashed API. */
export const ORPHAN_AGE_MS = (CONTAINER_LIMIT_SECONDS + 30) * 1000;
export const CONTAINER_PREFIX = "codearena-judge-";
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

export const DEFAULT_LIMITS: SandboxLimits = { memoryMb: 128, cpus: 0.5 };

/** Isolation flags for every sandbox container. Changing these changes the security boundary. */
const isolationFlags = ({ memoryMb, cpus }: SandboxLimits): string[] => [
  "--network", "none",
  "--read-only",
  "--cap-drop", "ALL",
  "--security-opt", "no-new-privileges",
  "--pids-limit", "64",
  "--memory", `${memoryMb}m`, "--memory-swap", `${memoryMb}m`,
  "--cpus", String(cpus),
  "--ulimit", "nofile=64:64",
  "--user", "node",
];

/**
 * The arguments that make Node run a harness. It travels compressed: a whole command line may have 32,767 characters on
 * Windows, and the Node.js harness alone is about that long. What runs, and where, is the same as with the plain source.
 */
export function harnessArgs(harness: string): string[] {
  const packed = gzipSync(harness, { level: 9 }).toString("base64");
  const start = `const { gunzipSync } = await import("node:zlib");
await import("data:text/javascript;base64," + gunzipSync(Buffer.from("${packed}", "base64")).toString("base64"));`;
  return ["--input-type=module", "-e", start];
}

/**
 * The full `docker run` command line. `--init` puts a minimal init at PID 1, so
 * the in-container `timeout -s KILL` can kill the harness: a process that is
 * itself PID 1 ignores signals from inside its container. The in-container limit
 * ends the run even if the API process dies and never sends `docker kill`.
 */
export function dockerRunArgs(name: string, image: string, program: Pick<ProgramJob, "harness" | "mounts" | "limits"> = { harness: HARNESS_SOURCE }): string[] {
  return [
    "run", "--rm", "-i", "--init", "--pull", "never", "--name", name,
    ...isolationFlags(program.limits ?? DEFAULT_LIMITS),
    ...(program.mounts ?? []).flatMap(({ source, target }) => ["--mount", `type=bind,source=${source},target=${target},readonly`]),
    image,
    "timeout", "-s", "KILL", String(CONTAINER_LIMIT_SECONDS),
    "node", ...harnessArgs(program.harness),
  ];
}

/** Ids of judge containers created more than ORPHAN_AGE_MS before `now`. Input: `docker inspect` lines "<id> <created>". */
export function staleContainerIds(inspectOutput: string, now: number): string[] {
  return inspectOutput
    .split("\n")
    .map((line) => line.trim().split(/\s+/))
    .filter(([id, created]) => Boolean(id) && Boolean(created) && now - Date.parse(created!) > ORPHAN_AGE_MS)
    .map(([id]) => id!);
}

/** A runner that really executes programs. Assessments are one program among others. */
export abstract class SandboxCodeRunner extends CodeRunner {
  readonly available = true;

  async run(job: RunJob): Promise<RunOutcome> {
    const outcome = await this.runProgram({ harness: HARNESS_SOURCE, input: sandboxInput(job), owner: job.owner });
    switch (outcome.kind) {
      case "busy":
      case "timeout":
        return outcome;
      case "output-limit":
        return { kind: "runner-error", message: "Output limit exceeded" };
      case "unavailable":
        return { kind: "runner-error", message: "The code runner is unavailable" };
      case "exited":
        if (outcome.code === KILLED_EXIT_CODE) return { kind: "runner-error", message: "Memory, process or time limit exceeded" };
        return parseRunnerOutput(outcome.stdout, job.inputs.length);
    }
  }
}

/** A started run: its result, and when its container process has really ended. */
interface Execution {
  outcome: Promise<ProgramOutcome>;
  exited: Promise<void>;
}

/**
 * Runs submissions in a throwaway Docker container: no network, read-only root
 * filesystem, all capabilities dropped, no privilege escalation, non-root user,
 * 128 MB memory and half a CPU (unless a program asks for other limits), 64
 * processes, 15 s wall clock enforced by the API and a 20 s hard limit inside
 * the container. At most two containers run at
 * once, at most eight wait, and each user holds one place at most; anything
 * beyond that is refused as "busy" without running. A slot is freed only when
 * its container process has exited, not when a timeout is first noticed. On
 * startup, judge containers left behind by a crashed API are killed. The API
 * process never evaluates submitted code.
 */
@Injectable()
export class DockerCodeRunner extends SandboxCodeRunner implements OnApplicationBootstrap {
  private readonly logger = new Logger("DockerCodeRunner");
  private readonly slots = new RunSlots(MAX_CONCURRENT, MAX_QUEUED, MAX_PER_OWNER);

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    super();
  }

  /** Running and waiting runs, for tests and diagnostics. */
  get stats(): { running: number; queued: number } {
    return this.slots.stats;
  }

  onApplicationBootstrap(): void {
    void this.sweepOrphans().catch((error: unknown) =>
      this.logger.warn(`Orphan sweep skipped: ${error instanceof Error ? error.message : String(error)}`),
    );
  }

  async runProgram(job: ProgramJob): Promise<ProgramOutcome> {
    const admission = this.slots.acquire(job.owner);
    if (typeof admission === "string") return { kind: "busy", reason: admission };
    const release = await admission;
    let execution: Execution;
    try {
      execution = this.execute(job);
    } catch (error) {
      release();
      throw error;
    }
    // The slot stays taken until the container is gone, so a timed-out run
    // cannot overlap the next one beyond the concurrency limit.
    void execution.exited.then(release);
    return execution.outcome;
  }

  /**
   * Kills judge containers older than the in-container limit plus a margin:
   * leftovers of an API that crashed mid-run. Younger ones may belong to a
   * request in flight and are left alone. Returns how many were killed.
   */
  async sweepOrphans(now: number = Date.now()): Promise<number> {
    const ids = (await this.dockerOutput(["ps", "-q", "--filter", `name=${CONTAINER_PREFIX}`])).split(/\s+/).filter(Boolean);
    if (ids.length === 0) return 0;
    const stale = staleContainerIds(await this.dockerOutput(["inspect", "--format", "{{.Id}} {{.Created}}", ...ids]), now);
    for (const id of stale) this.dockerKill(id);
    if (stale.length > 0) this.logger.warn(`Killed ${stale.length} orphaned judge container(s)`);
    return stale.length;
  }

  /** Starts the docker client. Separate so tests can substitute a fake process. */
  protected spawnProcess(args: string[]): ChildProcessWithoutNullStreams {
    return spawn("docker", args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
  }

  /** Fire-and-forget `docker kill`. */
  protected dockerKill(nameOrId: string): void {
    spawn("docker", ["kill", nameOrId], { stdio: "ignore", windowsHide: true }).on("error", () => undefined);
  }

  /** Runs a short docker command and returns its stdout. */
  protected dockerOutput(args: string[]): Promise<string> {
    return new Promise((resolve, reject) =>
      execFile("docker", args, { timeout: 10_000, windowsHide: true }, (error, stdout) => (error ? reject(error) : resolve(stdout))),
    );
  }

  private execute(job: ProgramJob): Execution {
    const name = `${CONTAINER_PREFIX}${randomBytes(6).toString("hex")}`;
    const child = this.spawnProcess(dockerRunArgs(name, this.config.codeRunnerImage, job));

    let markExited!: () => void;
    const exited = new Promise<void>((resolve) => (markExited = resolve));
    let graceTimer: NodeJS.Timeout | undefined;
    // Stop the container. The docker client exits once the container is gone,
    // which frees the slot; if that never happens, free it after a grace period.
    const stop = () => {
      this.dockerKill(name);
      graceTimer ??= setTimeout(() => {
        this.logger.warn("A judge container did not report its exit; freeing its slot");
        child.kill();
        markExited();
      }, EXIT_GRACE_MS);
    };
    const exitedNow = () => {
      clearTimeout(graceTimer);
      markExited();
    };
    child.on("close", exitedNow);

    const outcome = new Promise<ProgramOutcome>((resolve) => {
      let stdout = "";
      let settled = false;
      const finish = (result: ProgramOutcome) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(result);
      };
      const timer = setTimeout(() => {
        stop();
        finish({ kind: "timeout" });
      }, WALL_CLOCK_MS);

      child.stdout.on("data", (chunk: Buffer) => {
        stdout += chunk.toString("utf8");
        if (stdout.length > MAX_OUTPUT_BYTES) {
          stop();
          finish({ kind: "output-limit" });
        }
      });
      child.stderr.on("data", () => {
        // Submission stderr is ignored (it may contain anything); the exit code and stdout decide.
      });
      child.on("error", (error) => {
        this.logger.error(`Could not start the sandbox: ${error.message}`);
        exitedNow();
        finish({ kind: "unavailable" });
      });
      child.on("close", (code) => finish({ kind: "exited", code, stdout }));
      // A container that dies before reading its input must not crash the API with EPIPE.
      child.stdin.on("error", () => undefined);
      child.stdin.end(JSON.stringify(job.input));
    });

    return { outcome, exited };
  }
}

/** Exactly what the harness needs. The owner and anything added to RunJob later stay outside the sandbox. */
export function sandboxInput(job: RunJob): Pick<RunJob, "code" | "functionName" | "inputs" | "timeoutMs"> {
  return { code: job.code, functionName: job.functionName, inputs: job.inputs, timeoutMs: job.timeoutMs };
}

/** Used when CODE_RUNNER=disabled: practical assessments and JavaScript practice report "unavailable" instead of pretending. */
@Injectable()
export class DisabledCodeRunner extends CodeRunner {
  readonly available = false;
  run(): Promise<RunOutcome> {
    return Promise.resolve({ kind: "runner-error", message: "The code runner is disabled on this server" });
  }
  runProgram(): Promise<ProgramOutcome> {
    return Promise.resolve({ kind: "unavailable" });
  }
}
